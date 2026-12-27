import json
import unittest
import preflight as p


class ReleaseTests(unittest.TestCase):
    def setUp(self):
        self.paths = {"play":{"kind":"game"},"play/v1":{"kind":"archive"}}
        self.tree = {"play/index.html":"abc", "play/v1/main.js":"def"}
        self.rec = dict(version="v4",reason="可操控",works="既有作品",source="play/",
                        tests="已核對同局接手與切換",category="game",arcade="listed",
                        tv="unchanged",deck="listed",ready=True,takeover=True,cover=True,
                        demo=True,versions=True,digest=p.digest(self.tree,"play"),policy="1")
    def issues(self):
        return p.review("play",self.rec,self.tree,self.paths,"1")
    def test_only_most_specific_target(self):
        old = dict(self.tree, **{"play/v1/main.js":"other"})
        self.assertEqual(set(p.changes(self.tree, old, self.paths)), {"play/v1"})
    def test_missing_new_game(self):
        self.assertIn("game/index.html",p.changes({"game/index.html":"x"},{},{}))
        self.paths.clear()
        self.assertTrue(self.issues())
    def test_docs_do_not_require_game_rewrite(self):
        self.assertFalse(p.changes({**self.tree,"play/AGENTS.md":"abc"},self.tree,self.paths))
    def test_takeover_and_version_evidence(self):
        self.assertFalse(self.issues())
        for k in ("versions","demo","takeover","tests","deck","source","cover","reason","policy"):
            with self.subTest(k=k):
                value=self.rec.pop(k)
                self.assertTrue(self.issues())
                self.rec[k]=value
    def test_no_reusing_an_old_report(self):
        self.tree["play/index.html"]="modified"
        self.assertTrue(self.issues())
    def test_restricted(self):
        self.paths["play"]["restricted"]=True
        self.assertTrue(self.issues())
        self.rec.update(category="classroom",tv="excluded",deck="excluded",arcade="excluded")
        self.assertFalse(self.issues())
    def test_private_link(self):
        self.rec["source"]="https://"+"drive."+"google.com/file/d/example"
        self.assertTrue(self.issues())
    def test_mismatched_index(self):
        with self.assertRaises(ValueError):
            p.check_index(p.asset_index.Scan(),{"version":1,"items":{"a"*64:1},"visual":{}})
    def test_pointer(self):
        r=[dict(path="play",slug="play",kind="game")]
        self.assertTrue(p.validate_routes(r,self.tree,lambda _:None))
        self.assertFalse(p.validate_routes(r,self.tree,lambda _:(p.PUBLIC+" play").encode()))
