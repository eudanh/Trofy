import hashlib,json,subprocess,sys,tempfile,unittest
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'scripts'))
from build_inputs import prepare_build_inputs

class BuildInputsTest(unittest.TestCase):
    def setUp(self):
        base=Path(__file__).resolve().parents[1]/'output';base.mkdir(exist_ok=True)
        self.temp=tempfile.TemporaryDirectory(dir=base)
        self.root=Path(self.temp.name);self.framework=self.root/'vendor/framework'
        self.repo=self.root/'fixture';self.repo.mkdir()
        def git(*args):return subprocess.check_output(['git','-C',str(self.repo),*args],stderr=subprocess.DEVNULL,text=True).strip()
        git('init','--initial-branch=main')
        (self.repo/'LICENSE').write_text('Synthetic test source')
        git('add','LICENSE');git('-c','user.name=Example','-c','user.email=example@example.invalid','-c','commit.gpgsign=false','commit','-m','fixture')
        self.revision=git('rev-parse','HEAD')
        cache=self.root/'output/build-inputs';cache.mkdir(parents=True)
        self.bundle=cache/'fixture.bundle';git('bundle','create',str(self.bundle),'HEAD')
        self.lock={'repository':'example/unused','release_tag':'fixture','assets':{'platform':{'filename':'fixture.bundle','sha256':hashlib.sha256(self.bundle.read_bytes()).hexdigest(),'revision':self.revision,'upstream':'https://example.invalid/unavailable.git'},'opengl':{'filename':'unused.tar.gz','sha256':'0'*64}}}
        (self.root/'scripts').mkdir()
        (self.framework/'.deps/ps5-opengl-sdk-1.0.0/sdk').mkdir(parents=True)
        self.save()
    def save(self):
        (self.root/'scripts/build-inputs-lock.json').write_text(json.dumps(self.lock))
    def tearDown(self):self.temp.cleanup()
    def test_restores_original_revision_without_remote_access(self):
        prepare_build_inputs(self.root,self.framework)
        platform=self.framework/'.deps/platform'
        self.assertEqual((platform/'LICENSE').read_text(),'Synthetic test source')
        prepare_build_inputs(self.root,self.framework)
    def test_rejects_tampered_bundle_before_cloning(self):
        self.bundle.write_bytes(self.bundle.read_bytes()+b'tampered')
        with self.assertRaisesRegex(RuntimeError,'checksum mismatch'):prepare_build_inputs(self.root,self.framework)
        self.assertFalse((self.framework/'.deps/platform').exists())
    def test_rejects_wrong_pinned_revision(self):
        self.lock['assets']['platform']['revision']='0'*40;self.save()
        with self.assertRaisesRegex(RuntimeError,'platform revision'):prepare_build_inputs(self.root,self.framework)

if __name__=='__main__':unittest.main()
