"""Offline tests with temporary repositories and generated, non-production media."""
import base64
import gzip
import hashlib
import io
import json
from pathlib import Path
import shutil
import subprocess
import tempfile
import unittest

from asset_index import scan, check, verify


class AssetIndexTests(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name)
        self.git("init", "-q")
        self.write("original.glb", b"glTF" + bytes(range(256)) * 4)
        self.git("commit", "-qm", "original")
        self.base = self.read("HEAD")

    def git(self, *args, **kwargs):
        return subprocess.check_output(["git", "-c", "user.name=Test", "-c",
                                        "user.email=test@example.invalid",
                                        "-C", str(self.root), *args], **kwargs)

    def write(self, file, data):
        path = self.root / file
        path.parent.mkdir(exist_ok=True, parents=True)
        path.write_bytes(data)
        self.git("add", "--", file)

    def read(self, rev="INDEX", visual=False):
        return scan(self.root, rev, visual=visual)

    def test_staged_snapshot_only_and_privacy(self):
        self.write("arcade-assets.json", b"no self-reference")
        self.write("arcade/publishing/catalog.json", b"not content")
        self.write("game/AGENTS.md", b"not content")
        self.write("HANDOFF.md", b"not content")
        self.write(".github/sample.yml", b"not content")
        self.write("game/tests/stub.js", b"not content")
        (self.root / "original.glb").write_bytes(b"unstaged")
        (self.root / "new.png").write_bytes(b"untracked")
        index = self.read().public()
        self.assertEqual(index, self.base.public())
        self.assertNotIn("original", json.dumps(index))
        self.assertTrue(verify(index))
        (digest,) = index["items"]
        index["items"][digest] = "bad"
        self.assertRaises(ValueError, verify, index)
        self.assertRaises(ValueError, check, self.base, None, {"demo": {}})

    def test_old_duplicates_and_rename(self):
        self.write("copy.bin", (self.root / "original.glb").read_bytes())
        duplicated = self.read()
        self.assertEqual(len(check(duplicated, self.base, {})[0]), 1)
        self.git("mv", "copy.bin", "renamed.glb")
        self.assertEqual(check(self.read(), duplicated, {"demo": self.base.public()}), ([], []))
        self.write("again.dat", (self.root / "original.glb").read_bytes())
        self.assertTrue(check(self.read(), duplicated, {})[0])

    def test_new_cross_site_and_local_batch(self):
        self.write("new/vendor/alias.js", b"packed " * 200)
        listing = self.read()
        errors, warnings = check(listing, self.base, {"demo3": listing.public()})
        self.assertEqual(len(errors), 1)
        self.assertIn("demo3", errors[0])
        self.assertIn("alias.js", errors[0])
        self.assertFalse(warnings)
        self.write("elsewhere/other.bin", b"packed " * 200)
        self.assertTrue(check(self.read(), self.base, {})[0])

    def test_inline_and_gzip(self):
        data = (self.root / "original.glb").read_bytes()
        packed = base64.b64encode(gzip.compress(data))
        self.write("game.js", b'loadParts("cart",{"slot":"' + packed + b'"})')
        self.write("preview.html", b'data:model/gltf-binary;base64,' + base64.b64encode(data))
        result = self.read()
        digest = hashlib.sha256(data).hexdigest()
        self.assertEqual(len(result.refs[digest]), 3)
        self.assertIn(digest, check(result, self.base, {})[0][0])

    def test_unmerged_refused(self):
        oid = self.git("rev-parse", "HEAD:original.glb").strip()
        self.git("update-index", "--index-info", input=b"100644 " + oid + b" 1\tunmerged.bin\n")
        self.assertRaises(ValueError, self.read)

    def test_bitmap_resize_is_warning_only(self):
        from PIL import Image
        for width in (100, 200):
            image = Image.new("RGB", (width, width), "#202030")
            image.paste("#ff8040", (0, 0, width // 2, width // 2))
            stream = io.BytesIO()
            image.save(stream, "PNG")
            self.write(str(width) + ".png", stream.getvalue())
        result = self.read(visual=True)
        self.assertTrue(verify(result.public()))
        errors, warnings = check(result, self.base, {})
        self.assertFalse(errors)
        self.assertIn("200×200", warnings[0])
        self.assertIn("100×100", warnings[0])

    @unittest.skipUnless(shutil.which("ffmpeg") and shutil.which("ffprobe"), "ffmpeg missing")
    def test_video_resize_is_warning_only(self):
        for width in (128, 256):
            file = str(width) + ".mp4"
            subprocess.run(["ffmpeg", "-v", "error", "-f", "lavfi", "-i",
                            f"color=c=red:s={width}x{width}:d=1", "-an", "-c:v", "mpeg4",
                            str(self.root / file)], check=True)
            self.git("add", file)
        result = self.read(visual=True)
        self.assertTrue(verify(result.public()))
        errors, warnings = check(result, self.base, {})
        self.assertFalse(errors)
        self.assertIn("256×256", warnings[0])
        self.assertIn("128×128", warnings[0])


if __name__ == "__main__":
    unittest.main()
