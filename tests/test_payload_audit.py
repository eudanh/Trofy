"""Capability regressions: permit only the separately reviewed SDK bootstrap."""
import importlib.util
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

spec = importlib.util.spec_from_file_location("payload_audit", Path(__file__).resolve().parents[1]/"scripts/payload_audit.py")
audit = importlib.util.module_from_spec(spec); spec.loader.exec_module(audit)

class AuditTests(unittest.TestCase):
    def test_reader_cannot_use_sdk_exception(self):
        with patch.object(audit.subprocess, "check_output", return_value=" U kernel_set_ucred_caps\n"):
            with self.assertRaisesRegex(RuntimeError, "reader object"):
                audit.audit_reader("nm", "reader.elf", ["collector.o"], {})

    def test_sdk_exception_does_not_allow_global_or_other_process_changes(self):
        for symbol in ("kernel_set_qaflags", "kernel_set_proc_rootdir", "kernel_proc_copyin", "execve", "system"):
            with self.subTest(symbol=symbol), patch.object(audit.subprocess, "check_output", side_effect=[" U pread\n", "0001 T "+symbol+"\n"]):
                with self.assertRaisesRegex(RuntimeError, "Unreviewed payload"):
                    audit.audit_reader("nm", "reader.elf", ["collector.o"], {})
        for symbol in ("bind", "listen"):
            with self.subTest(object_symbol=symbol), patch.object(audit.subprocess, "check_output", return_value=" U "+symbol+"\n"):
                with self.assertRaisesRegex(RuntimeError, "reader object"):
                    audit.audit_reader("nm", "reader.elf", ["collector.o"], {})

    def test_known_sdk_bootstrap_is_reported_explicitly(self):
        with patch.object(audit.subprocess, "check_output", side_effect=[" U __real_open\n", "0001 T kernel_set_ucred_caps\n0002 T ptrace\n"]):
            report, _ = audit.audit_reader("nm", "reader.elf", ["collector.o"], {"crt1.o":"test hash"})
            self.assertTrue(report["sdk_process_permissions_changed"])
            self.assertEqual(report["trofy_objects_privileged_calls"], [])
            self.assertFalse(report["console_hardware_validated"])

    def test_unknown_sdk_is_refused_before_opening_archive(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory); (root/"sdk.zip").write_bytes(b"unreviewed")
            with self.assertRaisesRegex(RuntimeError,"Unreviewed payload SDK"):
                audit.verify_sdk(root, root/"sdk.zip")

    def test_retained_sdk_fork_stub_must_have_a_deny_wrapper(self):
        with patch.object(audit.subprocess,"check_output",return_value="0001 T fork\n"):
            with self.assertRaisesRegex(RuntimeError,"no deny wrapper"):
                audit.audit_reader("nm","reader.elf",[],{})
        with patch.object(audit.subprocess,"check_output",return_value="0001 T fork\n0002 T __wrap_fork\n"):
            report,_=audit.audit_reader("nm","reader.elf",[],{})
            self.assertEqual(report["sdk_denied_stubs"],["fork"])

    def test_updater_isolates_network_and_filesystem_barriers(self):
        with patch.object(audit.subprocess, "check_output", return_value=" U sceNetResolverStartNtoa\n"):
            with self.assertRaisesRegex(RuntimeError, "Network symbols escaped"):
                audit.audit_updater("nm", "updater.elf", ["updater-update_service.cpp.o"], {})
        with patch.object(audit.subprocess, "check_output", return_value=" U sceSslInit\n"):
            with self.assertRaisesRegex(RuntimeError, "Forbidden Sony HTTP/SSL"):
                audit.audit_updater("nm", "updater.elf", ["updater-update_http.c.o"], {})
        with patch.object(audit.subprocess, "check_output", return_value=" U trofy_store_openat\n"):
            with self.assertRaisesRegex(RuntimeError, "Filesystem barrier leaked"):
                audit.audit_updater("nm", "updater.elf", ["updater-update_http.c.o"], {})
        with patch.object(audit.subprocess, "check_output", side_effect=[" U sceNetResolverStartNtoa\n", " U trofy_store_openat\n", "0001 T kernel_set_ucred_caps\n0002 T fork\n0003 T __wrap_fork\n"]):
            report, _ = audit.audit_updater("nm", "updater.elf", ["updater-update_http.c.o", "updater-update_service.cpp.o"], {"crt1.o": "ok"})
            self.assertTrue(report["https_only_github_hosts"])
            self.assertEqual(report["tls_stack"], "mbedtls-3.6.4+cacert")

if __name__ == "__main__": unittest.main()
