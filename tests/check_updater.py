"""Compile and exercise the Trofy updater service & payload on local Linux loopback HTTP."""
import ssl
import hashlib
import http.server
import json
import os
import shutil
import socket
import socketserver
import struct
import subprocess
import sys
import tempfile
import threading
import time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "output/updater-tests"
OUT.mkdir(parents=True, exist_ok=True)


def pick_compilers():
    llvm = Path("/usr/lib/llvm18/bin")
    if (llvm / "clang++").exists() and (llvm / "clang").exists():
        # Verify clang++ works on this host STL; fall back to g++/gcc if libstdc++ is newer.
        probe = subprocess.run([str(llvm / "clang++"), "-std=c++20", "-x", "c++", "-", "-fsyntax-only"],
                               input="#include <vector>\n#include <filesystem>\n", text=True, capture_output=True)
        if probe.returncode == 0:
            return str(llvm / "clang++"), str(llvm / "clang")
    return shutil.which("g++"), shutil.which("gcc")


def make_synthetic_exfat(marker: bytes, size: int = 1024 * 1024 + 8192) -> bytes:
    buf = bytearray(size)
    buf[0:11] = b"\xEB\x76\x90EXFAT   "
    ppsa = "PPSA09111".encode("utf-16-le")
    eboot = "eboot.bin".encode("utf-16-le")
    buf[4096:4096 + len(ppsa)] = ppsa
    buf[4200:4200 + len(eboot)] = eboot
    buf[8192:8192 + len(marker)] = marker
    return bytes(buf)


def send_updater_cmd(binary: Path, root: Path, magic: bytes, lang_tag: int = 0x544C0001, extra_env=None, wait_proc: bool = True):
    with socket.socket() as server:
        server.bind(("127.0.0.1", 0))
        server.listen(1)
        with socket.create_connection(server.getsockname()) as client:
            accepted, _ = server.accept()
            env = dict(os.environ)
            if extra_env:
                env.update(extra_env)
            with accepted:
                proc = subprocess.Popen(
                    [str(binary)],
                    stdin=accepted,
                    stdout=accepted,
                    stderr=subprocess.PIPE,
                    env=env,
                )
            client.settimeout(8)
            ready = b""
            while len(ready) < 4:
                chunk = client.recv(4 - len(ready))
                if not chunk:
                    raise AssertionError("Updater payload did not announce TFU0")
                ready += chunk
            assert ready == b"TFU0", ready
            frame = struct.pack("<4sIQII", magic, 1, 987654, 0, lang_tag)
            client.sendall(frame)
            reply = bytearray()
            while True:
                chunk = client.recv(32768)
                if not chunk:
                    break
                reply.extend(chunk)
            if wait_proc:
                proc.wait(timeout=15)
                assert proc.returncode == 0, f"Payload exit {proc.returncode}: {proc.stderr.read().decode()}"
            assert len(reply) >= 24
            rmagic, rprof, rnonce, rsize, rres = struct.unpack("<4sIQII", reply[:24])
            assert (rmagic, rprof, rnonce, rres) == (b"TFR2", 1, 987654, 0)
            assert rsize == len(reply) - 24
            parsed = json.loads(reply[24:].decode("utf-8"))
            return parsed if wait_proc else (parsed, proc)


class LoopbackHandler(http.server.BaseHTTPRequestHandler):
    routes = {}
    throttle_bytes_per_chunk = 0

    def log_message(self, format, *args):
        pass

    def do_GET(self):
        item = self.routes.get(self.path)
        if item is None:
            self.send_response(404)
            self.end_headers()
            return
        if isinstance(item, tuple) and item[0] == "redirect":
            self.send_response(302)
            self.send_header("Location", item[1])
            self.end_headers()
            return
        if isinstance(item, tuple) and item[0] == "chunked":
            data = item[1]
            self.protocol_version = "HTTP/1.1"
            self.send_response(200)
            self.send_header("Transfer-Encoding", "chunked")
            self.send_header("Connection", "close")
            self.end_headers()
            step = max(1, min(17, len(data)))
            for i in range(0, len(data), step):
                part = data[i:i + step]
                self.wfile.write(f"{len(part):x}\r\n".encode("ascii") + part + b"\r\n")
            self.wfile.write(b"0\r\n\r\n")
            self.wfile.flush()
            return
        data = item
        self.send_response(200)
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        if self.throttle_bytes_per_chunk > 0:
            off = 0
            while off < len(data):
                chunk = data[off:off + self.throttle_bytes_per_chunk]
                try:
                    self.wfile.write(chunk)
                    self.wfile.flush()
                except OSError:
                    return
                off += len(chunk)
                time.sleep(0.03)
        else:
            try:
                self.wfile.write(data)
            except OSError:
                return


class ReusableServer(socketserver.ThreadingMixIn, http.server.HTTPServer):
    daemon_threads = True


def build_host_binaries():
    subprocess.run([sys.executable, str(ROOT / "scripts/prepare-reader.py")], check=True)
    subprocess.run([sys.executable, str(ROOT / "scripts/prepare-updater.py")], check=True)
    cxx, cc = pick_compilers()
    assert cxx and cc, "Missing C/C++ compiler"
    reader = ROOT / "vendor/trofy-reader"
    mbed = ROOT / "vendor/trofy-mbedtls"

    mbed_dir = OUT / "mbedtls"
    mbed_dir.mkdir(exist_ok=True)
    mbed_srcs = sorted((mbed / "library").glob("*.c"))
    mbed_objs = [mbed_dir / ("mbedtls-" + s.name + ".o") for s in mbed_srcs]
    stamp_val = hashlib.sha256(
        (ROOT / "scripts/updater-dependencies.json").read_bytes()
        + (ROOT / "native/trofy_mbedtls_config.h").read_bytes()
    ).hexdigest() + f":{cc}"
    stamp_file = mbed_dir / "stamp.txt"
    if not (stamp_file.is_file() and stamp_file.read_text() == stamp_val and all(o.is_file() for o in mbed_objs)):
        def comp_mbed(pair):
            s, o = pair
            res = subprocess.run([
                cc, "-std=c11", "-O2", "-ffunction-sections", "-fdata-sections",
                '-DMBEDTLS_USER_CONFIG_FILE="trofy_mbedtls_config.h"',
                "-I", str(ROOT / "native"), "-I", str(mbed / "include"), "-I", str(mbed / "library"),
                "-c", str(s), "-o", str(o),
            ], capture_output=True, text=True)
            return s.name, res.returncode, res.stderr
        with ThreadPoolExecutor(max_workers=8) as ex:
            for name, rc, err in ex.map(comp_mbed, zip(mbed_srcs, mbed_objs)):
                if rc != 0:
                    raise RuntimeError(f"Host mbedtls compile failed ({name}):\n{err}")
        stamp_file.write_text(stamp_val)

    pem_lines = []
    keep = False
    for line in (ROOT / "vendor/trofy-updater/cacert.pem").read_text(encoding="utf-8").splitlines():
        if line == "-----BEGIN CERTIFICATE-----":
            keep = True
        if keep:
            pem_lines.append(line)
        if line == "-----END CERTIFICATE-----":
            keep = False
    pem_bytes = ("\n".join(pem_lines) + "\n").encode("ascii")
    cacert_c = OUT / "updater-cacert.c"
    cacert_c.write_text(
        "const unsigned char trofy_updater_ca_pem[]={" + ",".join(map(str, pem_bytes)) + ",0};\n"
        f"const unsigned long trofy_updater_ca_pem_size={len(pem_bytes) + 1};\n"
    )
    cacert_obj = OUT / "updater-cacert.o"
    subprocess.run([cc, "-std=c11", "-O2", "-c", str(cacert_c), "-o", str(cacert_obj)], check=True)

    sha_obj = OUT / "sha256.o"
    http_obj = OUT / "update_http.o"
    user_obj = OUT / "payload_user.o"
    subprocess.run([cc, "-std=c11", "-O2", "-Wall", "-Wextra", "-Werror", "-c", str(reader / "sha256.c"), "-o", str(sha_obj)], check=True)
    subprocess.run([
        cc, "-std=c11", "-O2", "-Wall", "-Wextra", "-Werror",
        "-DTROFY_UPDATER_TEST=1", '-DMBEDTLS_USER_CONFIG_FILE="trofy_mbedtls_config.h"',
        "-I", str(ROOT / "native"), "-I", str(mbed / "include"),
        "-c", str(ROOT / "native/update_http.c"), "-o", str(http_obj),
    ], check=True)
    subprocess.run([cxx, "-std=c++20", "-O2", "-Wall", "-Wextra", "-Werror", "-c", str(ROOT / "tests/payload_user.cpp"), "-o", str(user_obj)], check=True)

    unit_bin = OUT / "updater-unit-host"
    subprocess.run([
        cxx, "-std=c++20", "-O2", "-Wall", "-Wextra", "-Werror", "-Wl,--gc-sections",
        "-DTROFY_UPDATER_TEST=1", "-DJSON_NOEXCEPTION=1", '-DTROFY_APP_VERSION="0.3.45"',
        "-I", str(reader), "-I", str(ROOT / "native"),
        str(ROOT / "native/update_service.cpp"), str(ROOT / "tests/update_service_test.cpp"),
        str(http_obj), str(cacert_obj), *(str(o) for o in mbed_objs), str(sha_obj), "-o", str(unit_bin),
    ], check=True)

    # Compile a tiny root-override wrapper around update_payload.cpp for isolated tempdir testing
    harness_cpp = OUT / "payload_harness.cpp"
    harness_cpp.write_text(
        '#include <cstdlib>\n'
        '#include "update_service.hpp"\n'
        'extern const char* trofy_update_test_root;\n'
        'namespace { struct InitRoot { InitRoot() { trofy_update_test_root = std::getenv("TROFY_TEST_DATA_ROOT"); } } _init_root; }\n'
    )
    payload_bin = OUT / "updater-payload-host"
    subprocess.run([
        cxx, "-std=c++20", "-O2", "-Wall", "-Wextra", "-Werror", "-fno-exceptions", "-fno-rtti", "-Wl,--gc-sections",
        "-DTROFY_UPDATER_TEST=1", "-DJSON_NOEXCEPTION=1", '-DTROFY_APP_VERSION="0.3.45"',
        "-I", str(reader), "-I", str(ROOT / "native"),
        str(ROOT / "native/update_payload.cpp"), str(ROOT / "native/update_service.cpp"),
        str(harness_cpp), str(http_obj), str(cacert_obj), *(str(o) for o in mbed_objs), str(user_obj), str(sha_obj),
        "-o", str(payload_bin),
    ], check=True)
    return unit_bin, payload_bin


def main():
    unit_bin, payload_bin = build_host_binaries()
    subprocess.run([str(unit_bin)], check=True)

    server = ReusableServer(("127.0.0.1", 0), LoopbackHandler)
    port = server.server_address[1]
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    base_url = f"http://127.0.0.1:{port}"

    try:
        # 1. Folder & ambiguous detection refuses download safely
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            hb = root / "homebrew"
            (hb / "PPSA09111").mkdir(parents=True)
            env = {"TROFY_TEST_DATA_ROOT": str(root), "TROFY_TEST_UPDATE_URL": f"{base_url}/manifest.json"}
            st = send_updater_cmd(payload_bin, root, b"TFU1", extra_env=env)
            assert st["installKind"] == "folder" and st["writable"] is False
            ack = send_updater_cmd(payload_bin, root, b"TFU3", extra_env=env)
            assert ack["started"] is False and ack["error"] == "UPDATE:UNSUPPORTED_INSTALL"

            # Ambiguous (both folder and exfat)
            (hb / "Trofy.exfat").write_bytes(make_synthetic_exfat(b"OLD_BUILD"))
            st2 = send_updater_cmd(payload_bin, root, b"TFU1", extra_env=env)
            assert st2["installKind"] == "ambiguous" and st2["targetCount"] == 2

            # Missing manifest (404) transitions check state explicitly to "error"
            chk404 = send_updater_cmd(payload_bin, root, b"TFU2", extra_env={
                "TROFY_TEST_DATA_ROOT": str(root),
                "TROFY_TEST_UPDATE_URL": f"{base_url}/missing-manifest.json",
            })
            assert chk404["state"] == "error" and chk404["error"].startswith("NET:"), chk404

        # 2. Bad SHA-256 refuses promotion and removes .part without touching Trofy.exfat
        new_img = make_synthetic_exfat(b"NEW_0_3_46_BUILD")
        new_sha = hashlib.sha256(new_img).hexdigest()
        bad_manifest = json.dumps({
            "version": "0.3.46",
            "assets": {"exfat": {"name": "Trofy.exfat", "url": f"{base_url}/exfat-bad", "size": len(new_img), "sha256": new_sha}},
            "notes": {"pt-BR": ["Correção real"]},
        }).encode()
        LoopbackHandler.routes = {
            "/manifest-bad.json": bad_manifest,
            "/exfat-bad": make_synthetic_exfat(b"CORRUPTED_BYTES"),
        }
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            hb = root / "homebrew"
            hb.mkdir(parents=True)
            orig = make_synthetic_exfat(b"ORIGINAL_0_3_45")
            (hb / "Trofy.exfat").write_bytes(orig)
            env = {"TROFY_TEST_DATA_ROOT": str(root), "TROFY_TEST_UPDATE_URL": f"{base_url}/manifest-bad.json"}
            chk = send_updater_cmd(payload_bin, root, b"TFU2", extra_env=env)
            assert chk["available"] is True and chk["latestVersion"] == "0.3.46"
            dl = send_updater_cmd(payload_bin, root, b"TFU3", extra_env=env)
            assert dl["started"] is True
            for _ in range(40):
                st = send_updater_cmd(payload_bin, root, b"TFU1", extra_env=env)
                if st["state"] == "error":
                    break
                time.sleep(0.05)
            assert st["state"] == "error" and st["error"] == "UPDATE:SHA256_MISMATCH"
            assert not (hb / ".trofy-update.part").exists()
            assert not (hb / ".trofy-update.ready").exists()
            assert (hb / "Trofy.exfat").read_bytes() == orig

        # 3. Cancel stops throttled download cleanly
        LoopbackHandler.throttle_bytes_per_chunk = 32768
        LoopbackHandler.routes = {
            "/manifest-slow.json": json.dumps({
                "version": "0.3.46",
                "assets": {"exfat": {"name": "Trofy.exfat", "url": f"{base_url}/slow.exfat", "size": len(new_img), "sha256": new_sha}},
            }).encode(),
            "/slow.exfat": new_img,
        }
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            hb = root / "homebrew"
            hb.mkdir(parents=True)
            (hb / "Trofy.exfat").write_bytes(make_synthetic_exfat(b"KEEP"))
            env = {"TROFY_TEST_DATA_ROOT": str(root), "TROFY_TEST_UPDATE_URL": f"{base_url}/manifest-slow.json"}
            send_updater_cmd(payload_bin, root, b"TFU2", extra_env=env)
            dl_ack, dl_proc = send_updater_cmd(payload_bin, root, b"TFU3", extra_env=env, wait_proc=False)
            assert dl_ack["started"] is True
            time.sleep(0.08)
            assert send_updater_cmd(payload_bin, root, b"TFU4", extra_env=env)["canceling"] is True
            dl_proc.wait(timeout=15)
            assert dl_proc.returncode == 0
            st = send_updater_cmd(payload_bin, root, b"TFU1", extra_env=env)
            assert st["state"] == "error" and st["error"] == "UPDATE:CANCELED", st
            assert not (hb / ".trofy-update.part").exists()

        # 4. Happy-path redirect check -> download -> stage -> apply atomic replace
        LoopbackHandler.throttle_bytes_per_chunk = 0
        LoopbackHandler.routes = {
            "/latest": ("redirect", f"{base_url}/manifest-ok.json"),
            "/manifest-ok.json": json.dumps({
                "version": "0.3.46",
                "assets": {"exfat": {"name": "Trofy.exfat", "url": f"{base_url}/release-dl", "size": len(new_img), "sha256": new_sha}},
                "notes": {"pt-BR": ["Atualização sob demanda validada"]},
            }).encode(),
            "/release-dl": ("redirect", f"{base_url}/final/Trofy.exfat"),
            "/final/Trofy.exfat": new_img,
        }
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            hb = root / "homebrew"
            hb.mkdir(parents=True)
            (hb / "Trofy.exfat").write_bytes(make_synthetic_exfat(b"ORIGINAL_0_3_45"))
            env = {"TROFY_TEST_DATA_ROOT": str(root), "TROFY_TEST_UPDATE_URL": f"{base_url}/latest"}
            chk = send_updater_cmd(payload_bin, root, b"TFU2", extra_env=env)
            assert chk["available"] is True and chk["latestVersion"] == "0.3.46"
            assert chk["notes"] == ["Atualização sob demanda validada"]
            dl_ack, dl_proc = send_updater_cmd(payload_bin, root, b"TFU3", extra_env=env, wait_proc=False)
            assert dl_ack["started"] is True
            dl_proc.wait(timeout=15)
            assert dl_proc.returncode == 0
            st = send_updater_cmd(payload_bin, root, b"TFU1", extra_env=env)
            assert st["state"] == "ready" and st["stagedVersion"] == "0.3.46", st
            assert (hb / ".trofy-update.ready").is_file()

            app_ack, app_proc = send_updater_cmd(payload_bin, root, b"TFU5", extra_env=env, wait_proc=False)
            assert app_ack["applying"] is True
            app_proc.wait(timeout=15)
            assert app_proc.returncode == 0
            st = send_updater_cmd(payload_bin, root, b"TFU1", extra_env=env)
            assert st["state"] == "applied" and st["available"] is False, st
            assert (hb / "Trofy.exfat").read_bytes() == new_img
            assert not (hb / ".trofy-update.ready").exists()
            assert not (hb / ".trofy-update.bak").exists()
    finally:
        server.shutdown()

    # 5. Real TLS 1.2/1.3 HTTPS loopback suite exercising Mbed TLS CA, SAN, date, chunked, redirect, and download
    with tempfile.TemporaryDirectory() as tls_tmp:
        tdir = Path(tls_tmp)
        ca_key = tdir / "ca.key"
        ca_crt = tdir / "ca.crt"
        subprocess.run([
            "openssl", "req", "-x509", "-newkey", "ec", "-pkeyopt", "ec_paramgen_curve:prime256v1",
            "-nodes", "-days", "2", "-subj", "/CN=TrofyTestCA",
            "-keyout", str(ca_key), "-out", str(ca_crt),
        ], check=True, capture_output=True)

        def make_leaf(name: str, san: str, extra=()):
            k = tdir / f"{name}.key"
            csr = tdir / f"{name}.csr"
            crt = tdir / f"{name}.crt"
            ext = tdir / f"{name}.ext"
            ext.write_text(f"subjectAltName={san}\nbasicConstraints=CA:FALSE\nkeyUsage=digitalSignature,keyEncipherment\nextendedKeyUsage=serverAuth\n")
            subprocess.run(["openssl", "req", "-new", "-newkey", "ec", "-pkeyopt", "ec_paramgen_curve:prime256v1", "-nodes", "-subj", "/CN=localhost", "-keyout", str(k), "-out", str(csr)], check=True, capture_output=True)
            subprocess.run(["openssl", "x509", "-req", "-in", str(csr), "-CA", str(ca_crt), "-CAkey", str(ca_key), "-CAcreateserial", "-out", str(crt), "-extfile", str(ext), *extra], check=True, capture_output=True)
            return crt, k

        good_crt, good_key = make_leaf("good", "DNS:localhost,IP:127.0.0.1", ["-days", "2"])
        host_crt, host_key = make_leaf("wronghost", "DNS:evil.example", ["-days", "2"])
        exp_crt, exp_key = make_leaf("expired", "DNS:localhost,IP:127.0.0.1", ["-not_before", "20200101000000Z", "-not_after", "20200102000000Z"])

        def start_tls_server(crt, key):
            srv = ReusableServer(("127.0.0.1", 0), LoopbackHandler)
            ctx = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
            ctx.load_cert_chain(certfile=str(crt), keyfile=str(key))
            srv.socket = ctx.wrap_socket(srv.socket, server_side=True)
            th = threading.Thread(target=srv.serve_forever, daemon=True)
            th.start()
            return srv, srv.server_address[1]

        LoopbackHandler.throttle_bytes_per_chunk = 0
        tls_img = make_synthetic_exfat(b"TLS_VERIFIED_0_3_46")
        tls_sha = hashlib.sha256(tls_img).hexdigest()
        srv_ok, port_ok = start_tls_server(good_crt, good_key)
        try:
            tls_base = f"https://localhost:{port_ok}"
            LoopbackHandler.routes = {
                "/latest-tls": ("redirect", f"{tls_base}/manifest-chunked.json"),
                "/manifest-chunked.json": ("chunked", json.dumps({
                    "version": "0.3.46",
                    "assets": {"exfat": {"name": "Trofy.exfat", "url": f"{tls_base}/dl-tls", "size": len(tls_img), "sha256": tls_sha}},
                    "notes": {"en": ["TLS verified download"]},
                }).encode()),
                "/dl-tls": ("redirect", f"{tls_base}/final-tls.exfat"),
                "/final-tls.exfat": tls_img,
            }
            # 5a. Valid TLS CA + chunked manifest + redirect + streamed exFAT + ready state
            root = tdir / "data_ok"
            (root / "homebrew").mkdir(parents=True)
            (root / "homebrew/Trofy.exfat").write_bytes(make_synthetic_exfat(b"ORIG"))
            env_tls = {"TROFY_TEST_DATA_ROOT": str(root), "TROFY_TEST_UPDATE_URL": f"{tls_base}/latest-tls", "TROFY_TEST_CA_FILE": str(ca_crt)}
            chk = send_updater_cmd(payload_bin, root, b"TFU2", extra_env=env_tls)
            assert chk["available"] is True and chk["latestVersion"] == "0.3.46" and chk["notes"] == ["TLS verified download"], chk
            dl_ack, dl_proc = send_updater_cmd(payload_bin, root, b"TFU3", extra_env=env_tls, wait_proc=False)
            assert dl_ack["started"] is True
            dl_proc.wait(timeout=15)
            assert dl_proc.returncode == 0
            st = send_updater_cmd(payload_bin, root, b"TFU1", extra_env=env_tls)
            assert st["state"] == "ready" and st["stagedVersion"] == "0.3.46", st

            # 5b. Embedded Mozilla CA bundle only (no test CA override) must reject ephemeral test CA with NET:TLS_CA
            root_ca = tdir / "data_ca"
            (root_ca / "homebrew").mkdir(parents=True)
            chk_ca = send_updater_cmd(payload_bin, root_ca, b"TFU2", extra_env={"TROFY_TEST_DATA_ROOT": str(root_ca), "TROFY_TEST_UPDATE_URL": f"{tls_base}/manifest-chunked.json"})
            assert chk_ca["state"] == "error" and chk_ca["error"] == "NET:TLS_CA", chk_ca
        finally:
            srv_ok.shutdown()

        # 5c. Wrong hostname SAN rejected with NET:TLS_HOST
        srv_host, port_host = start_tls_server(host_crt, host_key)
        try:
            root_h = tdir / "data_host"
            (root_h / "homebrew").mkdir(parents=True)
            chk_h = send_updater_cmd(payload_bin, root_h, b"TFU2", extra_env={"TROFY_TEST_DATA_ROOT": str(root_h), "TROFY_TEST_UPDATE_URL": f"https://localhost:{port_host}/x", "TROFY_TEST_CA_FILE": str(ca_crt)})
            assert chk_h["state"] == "error" and chk_h["error"] == "NET:TLS_HOST", chk_h
        finally:
            srv_host.shutdown()

        # 5d. Expired cert rejected with NET:TLS_DATE
        srv_exp, port_exp = start_tls_server(exp_crt, exp_key)
        try:
            root_e = tdir / "data_exp"
            (root_e / "homebrew").mkdir(parents=True)
            chk_e = send_updater_cmd(payload_bin, root_e, b"TFU2", extra_env={"TROFY_TEST_DATA_ROOT": str(root_e), "TROFY_TEST_UPDATE_URL": f"https://localhost:{port_exp}/x", "TROFY_TEST_CA_FILE": str(ca_crt)})
            assert chk_e["state"] == "error" and chk_e["error"] == "NET:TLS_DATE", chk_e
        finally:
            srv_exp.shutdown()

    print("PASS: updater payload end-to-end HTTP + Mbed TLS HTTPS (CA/host/date/chunked/redirect/cancel/replace)")


if __name__ == "__main__":
    main()
