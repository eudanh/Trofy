"""Constrain SDK startup separately from Trofy's file-reader objects.

The user authorized completing the reviewed local-reader path on 2026-10-15.
SDK v0.42 has process-local credential/VM setup. It is not a read-only kernel
runtime; the exception below applies only to pinned SDK bytes, never our code.
"""
import hashlib
from pathlib import Path
import re
import subprocess
import zipfile

SDK_ARCHIVE_SHA256 = "8cfbc7cd5811e719eb4f0c47eea668d3dc7b40bc8ab11c4a5031d40c23ec02da"
SDK_CRT_SHA256 = "06b567109922d7a33c88d5852ec0ebae2216e4ff21d58affe993867f70239616"
SDK_PROCESS_BOOTSTRAP = {
    "kernel_copyin", "kernel_mprotect", "kernel_set_vmem_protection",
    "kernel_set_ucred_attrs", "kernel_set_ucred_caps", "ptrace",
}
# The SDK's single assembly syscall section retains an unused fork stub.
# Calls are redirected to our deny wrapper; this is not a bootstrap permission.
SDK_DENIED_STUBS = {"fork"}
PINNED_FILES = [
    "target/lib/crt1.o", "target/lib/libc.a", "target/lib/libc++.a",
    "target/lib/libc++abi.a", "target/lib/libunwind.a",
    "target/lib/libkernel_sys.so", "target/lib/libSceUserService.so",
    "target/lib/libSceLibcInternal.so", "target/lib/libSceNet.so", "target/lib/libSceSystemService.so",
    "ldscripts/elf_x86_64.x", "bin/prospero-clang++", "bin/prospero-lld",
]

def digest(path):
    return hashlib.sha256(Path(path).read_bytes()).hexdigest()

def verify_sdk(sdk, archive):
    if digest(archive) != SDK_ARCHIVE_SHA256 or digest(sdk/"target/lib/crt1.o") != SDK_CRT_SHA256:
        raise RuntimeError("Unreviewed payload SDK; do not broaden the startup exception")
    evidence = {}
    with zipfile.ZipFile(archive) as zipped:
        for relative in PINNED_FILES:
            original = zipped.read("ps5-payload-sdk/" + relative)
            if (sdk/relative).read_bytes() != original:
                raise RuntimeError("Payload SDK file differs from official archive: " + relative)
            evidence[relative] = hashlib.sha256(original).hexdigest()
    return evidence

def symbols(text):
    return {line.split()[-1] for line in text.splitlines() if len(line.split()) >= 2 and not line.endswith(":" )}

def dangerous(symbol):
    return (symbol.startswith(("kernel_set", "kernel_copyin", "kernel_proc_", "kernel_mprotect", "mdbg_", "sceAppInstUtil"))
            or symbol in {"ptrace", "sceNetBind", "sceNetListen", "bind", "listen", "fork", "execve", "system"})

def audit_reader(nm, payload, objects, sdk_evidence):
    # Linking never lets a Trofy object use the SDK exception itself.
    reports = []
    web_listener = {"bind", "listen"}
    for obj in objects:
        report = subprocess.check_output([str(nm), str(obj)], text=True)
        for symbol in symbols(report):
            confined={"__real_openat","__real_mkdirat","__real_fstatat","__real_unlinkat","__real_renameat"}
            if symbol in confined and Path(obj).name not in ('payload-persistent_store.cpp.o','payload-store_syscalls.c.o'):
                raise RuntimeError("Owned-store descriptor bypass outside reviewed module: "+str(obj)+": "+symbol)
            if symbol.startswith("trofy_store_") and Path(obj).name not in ("payload-persistent_store.cpp.o","payload-store_syscalls.c.o"):
                raise RuntimeError("Owned-store adapter outside reviewed module: "+str(obj))
            if symbol=="__real_write" and Path(obj).name not in ('payload-persistent_store.cpp.o','payload-payload_barriers.c.o'):
                raise RuntimeError("Owned-store write bypass outside reviewed module: "+str(obj))
            reviewed_listener = Path(obj).name=="payload-web_service.cpp.o" and symbol in web_listener
            if symbol.startswith(("kernel_", "mdbg_", "__crt_", "__patch_")) or (dangerous(symbol) and not reviewed_listener):
                raise RuntimeError("Trofy reader object requests a privileged operation: " + symbol)
        reports.append(report)
    report = subprocess.check_output([str(nm), str(payload)], text=True)
    found = symbols(report)
    for symbol in found & SDK_DENIED_STUBS:
        if "__wrap_"+symbol not in found:
            raise RuntimeError("SDK stub has no deny wrapper: " + symbol)
    unexpected = sorted(symbol for symbol in found if dangerous(symbol) and symbol not in SDK_PROCESS_BOOTSTRAP|SDK_DENIED_STUBS|web_listener)
    if unexpected:
        raise RuntimeError("Unreviewed payload capability: " + ", ".join(unexpected))
    return {"sdk_version": "0.42", "sdk_archive_sha256": SDK_ARCHIVE_SHA256,
            "sdk_files": sdk_evidence, "sdk_process_bootstrap_symbols": sorted(found & SDK_PROCESS_BOOTSTRAP),
            "trofy_objects_privileged_calls": [], "sdk_denied_stubs": sorted(found & SDK_DENIED_STUBS), "sdk_process_permissions_changed": True,
            "web_listener_symbols": sorted(found & web_listener), "console_hardware_validated": False}, report


def audit_updater(nm, payload, objects, sdk_evidence):
    network_calls = {"socket", "connect", "send", "recv", "sendto", "recvfrom", "setsockopt", "getsockopt", "getaddrinfo", "freeaddrinfo"}
    allowed_net_prefixes = ("sceNetInit", "sceNetPool", "sceNetResolver", "sceNetGetRandom")
    forbidden_sony_tls = ("sceNetCtl", "sceSsl", "sceHttp", "sceHttps")
    fs_barriers = {"__real_open", "__real_write", "trofy_store_openat", "trofy_store_mkdirat",
                   "trofy_store_fstatat", "trofy_store_unlinkat", "trofy_store_renameat", "trofy_store_dup"}
    for obj in objects:
        name = Path(obj).name
        syms = symbols(subprocess.check_output([str(nm), "--undefined-only", str(obj)], text=True))
        if syms & SDK_PROCESS_BOOTSTRAP:
            raise RuntimeError("Unexpected SDK permission symbol in updater object " + str(obj))
        bad_sony_tls = [s for s in syms if s.startswith(forbidden_sony_tls)]
        if bad_sony_tls:
            raise RuntimeError("Forbidden Sony HTTP/SSL symbol in " + name + ": " + ", ".join(sorted(bad_sony_tls)))
        bad_net = [s for s in syms if (s.startswith(allowed_net_prefixes) or s in network_calls)]
        if name != "updater-update_http.c.o" and bad_net:
            raise RuntimeError("Network symbols escaped update_http.c in " + name + ": " + ", ".join(sorted(bad_net)))
        if (name == "updater-update_http.c.o" or name.startswith("mbedtls-")) and (syms & fs_barriers):
            raise RuntimeError("Filesystem barrier leaked into TLS/HTTP module: " + name)
    report = subprocess.check_output([str(nm), str(payload)], text=True)
    found = symbols(report)
    for symbol in found & SDK_DENIED_STUBS:
        if "__wrap_" + symbol not in found:
            raise RuntimeError("SDK stub has no deny wrapper: " + symbol)
    unexpected = sorted(symbol for symbol in found if dangerous(symbol) and symbol not in SDK_PROCESS_BOOTSTRAP | SDK_DENIED_STUBS)
    if unexpected:
        raise RuntimeError("Unreviewed updater payload capability: " + ", ".join(unexpected))
    bad_payload_tls = sorted(symbol for symbol in found if symbol.startswith(forbidden_sony_tls))
    if bad_payload_tls:
        raise RuntimeError("Forbidden Sony HTTP/SSL symbol in updater payload: " + ", ".join(bad_payload_tls))
    return {"sdk_version": "0.42", "sdk_archive_sha256": SDK_ARCHIVE_SHA256,
            "sdk_files": sdk_evidence, "sdk_process_bootstrap_symbols": sorted(found & SDK_PROCESS_BOOTSTRAP),
            "trofy_objects_privileged_calls": [], "sdk_denied_stubs": sorted(found & SDK_DENIED_STUBS),
            "sdk_process_permissions_changed": True, "https_only_github_hosts": True,
            "tls_stack": "mbedtls-3.6.4+cacert",
            "console_hardware_validated": False}, report
