import base64
import os
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch, Mock
import runner

class RunnerTests(unittest.TestCase):
    def setUp(self):
        self.job={"role":"review","repo":"slq520168-creator/aigzt","branch":"main","paths":["package.json"],"prompt":"检查构建脚本"}
        self.commit="a"*40
    def data(self,secret=False,private=False):
        part=b'{"scripts":{"build":"vite build"}}' if not secret else b'password="very-secret-password"'
        return [{"full_name":"slq520168-creator/aigzt","private":private},{"sha":self.commit},{"type":"file","path":"package.json","size":len(part),"encoding":"base64","content":base64.b64encode(part).decode()}]
    def test_invalid_request(self):
        for value in ["../foo","https://evil.example/x","x/..","x/y/z"]:
            with self.assertRaises(runner.RunnerError): runner.safe_repo(value)
        for path in [".env","../foo.js","src/secrets.js","src/.hidden.js","a.pem"]:
            with self.assertRaises(runner.RunnerError): runner.safe_path(path)
        with self.assertRaises(runner.RunnerError): runner.validate_job({**self.job,"role":"execute"})
        with self.assertRaises(runner.RunnerError): runner.validate_job({**self.job,"paths":[{}]})
    def test_private_refused_before_code(self):
        with tempfile.TemporaryDirectory() as d,patch.object(runner,"git_json",side_effect=self.data(private=True)) as get:
            with self.assertRaises(runner.RunnerError): runner.collect(self.job,Path(d))
            self.assertEqual(get.call_count,1)
    def test_secret_refused(self):
        with tempfile.TemporaryDirectory() as d,patch.object(runner,"git_json",side_effect=self.data(secret=True)):
            with self.assertRaises(runner.RunnerError): runner.collect(self.job,Path(d))
            self.assertFalse((Path(d)/"package.json").exists())
    def test_real_file_pinned(self):
        with tempfile.TemporaryDirectory() as d,patch.object(runner,"git_json",side_effect=self.data()) as get:
            repo,head,prompt,files=runner.collect(self.job,Path(d));self.assertEqual(head,self.commit)
            self.assertEqual(files,["package.json"]);self.assertIn("?ref="+head,get.call_args.args[0]);self.assertIn("build",(Path(d)/"package.json").read_text())
    def test_public_analysis_not_shell(self):
        with patch.object(runner,"git_json",side_effect=self.data()),patch.object(runner,"key_from_home",return_value="AQ."+"x"*50),patch.object(runner.subprocess,"run",return_value=Mock(returncode=0,stdout="构建脚本：build\nTokens: 10 sent, 5 received")) as sub,patch.dict(os.environ,{"GITHUB_TOKEN":"private-test"}):
            self.assertIn("真实读取：package.json",runner.analyze(self.job))
            self.assertIn("--dry-run",sub.call_args.args[0]);self.assertIn("--read",sub.call_args.args[0]);self.assertNotIn("GITHUB_TOKEN",sub.call_args.kwargs["env"]);self.assertNotIn("shell",sub.call_args.kwargs)
    def test_recovery_resends_without_rerunning(self):
        task="01234567-aaaa-bbbb-cccc-0123456789ab";ticket="01234567-aaaa-bbbb-cccc-0123456789ab."+"b"*64
        with tempfile.TemporaryDirectory() as d,patch.object(Path,"home",return_value=Path(d)),patch.object(runner,"endpoint",side_effect=[{"claimed":True,"job":self.job},runner.RunnerError("断网"),{"ok":True}]) as api,patch.object(runner,"analyze",return_value="真实结果") as model:
            with self.assertRaises(runner.RunnerError): runner.run_once(task,ticket)
            self.assertEqual(runner.run_once(task,ticket)["result"],"真实结果");self.assertEqual(model.call_count,1);self.assertEqual(api.call_count,3)
    def test_edit_actual_difference_only(self):
        calls=[]
        def fake_run(command,cwd,env,**opts):
            calls.append(command)
            (cwd/"package.json").write_text('{"scripts":{"build":"vite build","test":"node --test"}}')
            return Mock(returncode=0,stdout="Tokens: 10 sent, 5 received",stderr="")
        with patch.object(runner,"git_json",side_effect=self.data()),patch.object(runner,"key_from_home",return_value="AQ."+"x"*50),patch.object(runner.subprocess,"run",side_effect=fake_run):
            value=runner.edit_public({**self.job,"role":"edit"})
            self.assertEqual(value["head"],self.commit)
            self.assertEqual(value["edits"][0]["path"],"package.json")
            self.assertIn("node --test",value["edits"][0]["replacement"])
            self.assertIn("--no-suggest-shell-commands",calls[0]);self.assertNotIn("--chat-mode",calls[0]);self.assertIn("--no-dry-run",calls[0])
            self.assertIn("JSON 校验通过",value["result"])
    def test_edit_without_paths_refused(self):
        with self.assertRaises(runner.RunnerError): runner.validate_job({**self.job,"role":"edit","paths":[]})
    def test_reports_actual_analysis_stages(self):
        stages=[]
        with patch.object(runner,"git_json",side_effect=self.data()),patch.object(runner,"key_from_home",return_value="AQ."+"x"*50),patch.object(runner.subprocess,"run",return_value=Mock(returncode=0,stdout="构建脚本：build\nTokens: 10 sent, 5 received")):
            runner.analyze(self.job,progress=stages.append)
        self.assertEqual(stages,["verify_repo","read_files","model"])
    def test_review_slice_only_and_scope_preserved(self):
        import hashlib
        raw=b"first\nsecond\nthird\nfourth\n"
        sha=hashlib.sha1(b"blob "+str(len(raw)).encode()+b"\0"+raw).hexdigest()
        job={**self.job,"paths":["src/big.js:2-3"]}
        data=[{"full_name":self.job["repo"],"private":False},{"sha":self.commit},{"tree":[{"path":"src/big.js","type":"blob","mode":"100644","size":len(raw),"sha":sha}]}]
        with tempfile.TemporaryDirectory() as d,patch.object(runner,"git_json",side_effect=data),patch.object(runner,"get",return_value=raw):
            repo,head,prompt,files=runner.collect(job,Path(d))
            self.assertEqual((Path(d)/"src/big.js").read_bytes(),b"second\nthird\n")
            self.assertIn("src/big.js:2-3",prompt)
            self.assertEqual(files,["src/big.js"])
        with self.assertRaises(runner.RunnerError): runner.validate_job({**job,"role":"edit"})
        with self.assertRaises(runner.RunnerError): runner.validate_job({**job,"paths":["src/.env:1-2"]})
    def test_autodiscovery_relevant_nested_file(self):
        import base64
        job={**self.job,"paths":[],"prompt":"检查 standalone/codespaces/runner.py"}
        raw=b"print('ok')\n"
        data=[{"full_name":self.job["repo"],"private":False},{"sha":self.commit},{"tree":[{"path":"standalone/codespaces/runner.py","type":"blob","mode":"100644","size":len(raw)}]},{"type":"file","path":"standalone/codespaces/runner.py","size":len(raw),"encoding":"base64","content":base64.b64encode(raw).decode()}]
        with tempfile.TemporaryDirectory() as d,patch.object(runner,"git_json",side_effect=data) as read:
            _,_,_,files=runner.collect(job,Path(d))
            self.assertEqual(files,["standalone/codespaces/runner.py"])
            self.assertIn("?recursive=1",read.call_args_list[2].args[0])
if __name__=="__main__": unittest.main()
