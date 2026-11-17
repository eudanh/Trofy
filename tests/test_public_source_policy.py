import importlib.util,unittest
from pathlib import Path
spec=importlib.util.spec_from_file_location('public_policy',Path(__file__).resolve().parents[1]/'scripts/audit-public-source.py')
policy=importlib.util.module_from_spec(spec);spec.loader.exec_module(policy)

class PublicSourcePolicy(unittest.TestCase):
    def test_rejects_credentials_without_echoing_their_value(self):
        for sample in ('ghp_'+'a'*36,'github_pat_'+'b'*40,'sk-proj-'+'c'*30,'-----BEGIN '+'OPENSSH PRIVATE KEY-----'):
            self.assertIn('credential-like content',policy.violations_for('src/example.ts',sample.encode()))
    def test_rejects_private_artifacts_and_machine_paths(self):
        for name in ('output/token.json','ArquivosPS5/file.dat','.env.local','.git-credentials','private.key','.codex/auth.json'):
            self.assertIn('private artifact',policy.violations_for(name))
        path='C:'+chr(92)+'Users'+chr(92)+'PrivatePerson'+chr(92)+'Downloads'
        self.assertIn('personal local path',policy.violations_for('src/example.ts',path.encode()))
    def test_keeps_synthetic_paths_and_ordinary_source(self):
        sample='C:'+chr(92)+'Users'+chr(92)+'ExampleUser'+chr(92)+'fixture'
        self.assertEqual(policy.violations_for('tests/example.ts',sample.encode()),[])
        self.assertEqual(policy.violations_for('NOTICE',b'Copyright 2026 eudanh'),[])

if __name__=='__main__':unittest.main()
