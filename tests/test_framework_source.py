from pathlib import Path
import hashlib,io,json,sys,tarfile,tempfile,unittest
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'scripts'))
from framework_source import prepare_framework
class FrameworkSourceTest(unittest.TestCase):
    def check_archive(self,name='LICENSE'):
        root=Path(self.folder.name);(root/'scripts').mkdir();(root/'third_party').mkdir()
        archive=root/'third_party/source.tar.gz'
        with tarfile.open(archive,'w:gz') as out:
            entry=tarfile.TarInfo(name);entry.size=6;out.addfile(entry,io.BytesIO(b'GPL v3'))
        lock={'source_archive':'third_party/source.tar.gz','archive_sha256':hashlib.sha256(archive.read_bytes()).hexdigest(),'revision':'synthetic'}
        (root/'scripts/framework-lock.json').write_text(json.dumps(lock))
        return root,root/'vendor/ps5-react'
    def setUp(self):
        project=Path(__file__).resolve().parents[1]
        (project/'output').mkdir(exist_ok=True)
        self.folder=tempfile.TemporaryDirectory(prefix='framework-source-test-',dir=project/'output')
        assert Path(self.folder.name).resolve().is_relative_to((project/'output').resolve())
    def tearDown(self):self.folder.cleanup()
    def test_extract_and_reject_changed_framework(self):
        root,target=self.check_archive();prepare_framework(root,target)
        self.assertEqual((target/'LICENSE').read_bytes(),b'GPL v3')
        (target/'LICENSE').write_bytes(b'changed')
        with self.assertRaises(RuntimeError):prepare_framework(root,target)
    def test_reject_traversal(self):
        root,target=self.check_archive('../outside')
        with self.assertRaises(RuntimeError):prepare_framework(root,target)
        self.assertFalse((root/'outside').exists())
    def test_reject_archive_hash_change(self):
        root,target=self.check_archive();(root/'third_party/source.tar.gz').write_bytes(b'changed')
        with self.assertRaises(RuntimeError):prepare_framework(root,target)
if __name__=='__main__':unittest.main()
