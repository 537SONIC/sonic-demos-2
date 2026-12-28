from pathlib import Path
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import patch
from links import HOSTS, key, refs
from check import faults, check
from scan import graph


class Quality(unittest.TestCase):
    def test_metadata_and_real_requests(self):
        text = 'const data={"upstreamName":"remote.wav"}; fetch("gone.json");<a href="remote.wav">x</a>'
        self.assertEqual(
            set(refs(HOSTS[0], "a.html", text)),
            {HOSTS[0] + "/gone.json", HOSTS[0] + "/remote.wav"},
        )
        self.assertEqual(
            set(
                refs(
                    HOSTS[0],
                    "works/works-index.json",
                    '{"repoPath":"old.pdf","url":"gone.zip"}',
                )
            ),
            {HOSTS[0] + "/works/gone.zip"},
        )
        with self.assertRaises(ValueError):
            list(
                refs(
                    HOSTS[0],
                    "a.html",
                    'globalThis.__EMBEDDED_GLB__ = {"a.glb":"Z2xURg=="}',
                )
            )

    def test_runtime_destination_must_exist(self):
        dest = HOSTS[2] + "/real.png"
        with patch("links.routes", return_value={"a.html": {"alias.png": [dest]}}):
            found = set(refs(HOSTS[0], "a.html", 'const icon="alias.png"'))
            self.assertEqual(found, {dest})
            self.assertTrue(
                list(
                    faults(
                        HOSTS[0],
                        set(),
                        {dest: ["a.html"]},
                        {HOSTS[0]: {"files": []}},
                        set(),
                    )
                )
            )
            self.assertEqual(
                set(refs(HOSTS[0], "a.html", '<img src="alias.png">')),
                {HOSTS[0] + "/alias.png", dest},
            )

    def test_blog_slug_boundaries(self):
        root = "https://537sonic.cc/share/blog/articles/"
        js = "{url:'" + root + "post/',n:'8/9'}"
        self.assertEqual(
            set(refs(HOSTS[0], "lesson.html", js)),
            {HOSTS[0] + "/share/blog/articles/post"},
        )
        for slug in ("Inside-the-Competitor's-Mindset", "1).-x", "x-()-y"):
            self.assertEqual(
                set(refs(HOSTS[0], "sitemap.xml", "<loc>" + root + slug + "/</loc>")),
                {HOSTS[0] + "/share/blog/articles/" + slug},
            )

    def test_runtime_guards(self):
        from runtime import expand

        host = HOSTS[0]
        folder = "share/fengchia-judgment-class-world-20261205/"
        self.assertEqual(
            set(expand(host, folder + "index.html", "")),
            {
                host + "/" + folder + "data/" + k + ".json"
                for k in ("wizard_blueprint", "public_inspiration_pool")
            },
        )
        for html in ('<a href="admin.html">file</a>', 'fetch("admin.html")'):
            found = set(
                refs(
                    host,
                    "share/faculty-filesystem-explorer-v2-20260913/examples/board-agents.html",
                    '<div class="source-line">`admin.html`</div>' + html,
                )
            )
            self.assertTrue(any(x.endswith("/admin.html") for x in found))
        broken = 'new URL("rapier_wasm3d_bg.wasm","<deleted>")'
        self.assertIn(
            host + "/rapier_wasm3d_bg.wasm", set(refs(host, "game.js", broken))
        )
        self.assertIn(
            host + "/missing.zip", set(refs(host, "a.html", '<a href="missing.zip">'))
        )
        self.assertIn(
            host + "/share/blog/articles/1).-x",
            set(
                refs(
                    host,
                    "sitemap.xml",
                    "<loc>https://537sonic.cc/share/blog/articles/1).-x/</loc>",
                )
            ),
        )

    def test_catalog_fallback_data(self):
        import json

        base = (
            Path(__file__).resolve().parents[2]
            / "share/fengchia-judgment-class-world-20261205"
        )
        if HOSTS[0] != Path(__file__).with_name("host").read_text().strip():
            return

        def read_object(name, key):
            text = (
                (base / name)
                .read_text(encoding="utf8")
                .split("window." + key + " = ", 1)[1]
            )
            return json.JSONDecoder().raw_decode(text)[0]

        world = read_object("index.html", "__JUDGMENT_WORLD_DATA__")
        self.assertEqual(
            world["works_catalog"],
            read_object("works-catalog.html", "__WORKS_CATALOG__"),
        )
        for name in ("wizard_blueprint", "public_inspiration_pool"):
            self.assertEqual(
                world[name],
                json.loads(
                    (base / "data" / (name + ".json")).read_text(encoding="utf8")
                ),
            )

    def test_references(self):
        for x in [
            '<img src="../old.pdf?dl=1">',
            "url(/old.pdf)",
            "https://537sonic.cc/old.pdf#1",
            'fetch("/old.pdf")',
        ]:
            self.assertIn(HOSTS[0] + "/old.pdf", set(refs(HOSTS[0], "dir/a.html", x)))

    def test_reviewed_noise_does_not_mask_links(self):
        text = """<button data-action="open"></button>
                  <img src="gone.png"><form action="absent">
                  URL.createObjectURL(blob); import T from 'three';
                  <a href="file.zip">Download</a>"""
        self.assertEqual(
            set(refs(HOSTS[0], "index.html", text)),
            {HOSTS[0] + "/" + x for x in ("gone.png", "absent", "file.zip")},
        )
        self.assertEqual(
            set(
                refs(HOSTS[0], "handout.pdf", "（https://537sonic.cc/works/）。", False)
            ),
            {HOSTS[0] + "/works"},
        )
        self.assertIn(
            HOSTS[0] + "/old.pdf",
            set(
                refs(
                    HOSTS[0],
                    "share/downloads/downloads.json",
                    '{"assetName":"example.pdf","href":"/old.pdf"}',
                )
            ),
        )

    def test_player_uses_main_site(self):
        from runtime import expand

        self.assertEqual(
            list(
                expand(
                    HOSTS[3],
                    "thinkers100-20261228/game.js",
                    'atlas_path:"assets/characters/T001/atlas.png"',
                )
            ),
            [HOSTS[0] + "/share/thinkers100/play/assets/characters/T001/atlas.png"],
        )

    def test_reverse(self):
        digest = key("537sonic.cc/old.pdf")
        peers = {
            HOSTS[0]: {"files": [digest]},
            HOSTS[1]: {"files": [], "links": [digest]},
        }
        self.assertTrue(list(faults(HOSTS[0], set(), {}, peers, set())))
        peers[HOSTS[1]]["links"] = []
        self.assertFalse(list(faults(HOSTS[0], set(), {}, peers, set())))

    def test_document_and_qr(self):
        import fitz, zxingcpp
        from PIL import Image

        with TemporaryDirectory() as td:
            root = Path(td)
            (root / "index.html").write_text('<a href="handout.pdf">PDF</a>')
            doc = fitz.open()
            pg = doc.new_page()
            pg.insert_text((50, 70), "https://537sonic.cc/x.pdf")
            pg.insert_link(
                dict(
                    kind=fitz.LINK_URI,
                    from_=fitz.Rect(30, 30, 60, 60),
                    uri="https://demo2.537sonic.cc/z.pdf",
                    **{"from": fitz.Rect(30, 30, 60, 60)},
                )
            )
            doc.save(root / "handout.pdf")
            bar = zxingcpp.create_barcode(
                "https://demo3.537sonic.cc/y.pdf", zxingcpp.BarcodeFormat.QRCode
            )
            img = zxingcpp.write_barcode_to_image(bar, scale=5)
            Image.frombytes("L", tuple(reversed(img.shape)), bytes(img)).save(
                root / "qr.png"
            )
            c, paths, links, errors = graph(HOSTS[0], root)
            self.assertEqual(errors, [])
            self.assertTrue(
                {
                    "537sonic.cc/x.pdf",
                    "demo3.537sonic.cc/y.pdf",
                    "demo2.537sonic.cc/z.pdf",
                }
                <= links.keys(),
                links,
            )

    def test_never_publish_on_either_failure(self):
        with TemporaryDirectory() as td:
            p = Path(td)
            (p / "host").write_text(HOSTS[1])
            (p / "previous-unresolved").write_text("")
            good = ({}, set(), {}, [])
            bad = ({}, set(), {"537sonic.cc/deleted.pdf": {"a.html"}}, [])
            with (
                patch("check.HERE", p),
                patch("check.inventories", return_value={HOSTS[1]: {"files": []}}),
            ):
                for rounds in [[bad, good], [good, bad]]:
                    with patch("check.graph", side_effect=rounds) as fn:
                        with self.assertRaises(SystemExit):
                            check(p, p)
                        self.assertEqual(fn.call_count, 2)
                        self.assertFalse((p / "site-quality-v1.sha256").exists())


if __name__ == "__main__":
    unittest.main()
