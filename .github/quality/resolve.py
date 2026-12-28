"""Classify quoted literals separately from network requests.

runtime-targets maps (document, literal) to *required* destinations. Each
destination enters the normal two-round graph, including reverse checks.
Never let a metadata key exempt an independent HTML link or fetch.
"""

import base64
import json
import re
from pathlib import Path
from functools import lru_cache


@lru_cache(maxsize=1)
def routes():
    return json.loads(Path(__file__).with_name("runtime-targets.json").read_text())


def embedded(text):
    keys = set()
    for match in re.finditer(
        r"(?:window|globalThis)\.(?:__EMBEDDED_GLB__|ROOFTOP_GLB|ROOFTOP_ART)\s*=\s*(?=\{)",
        text,
    ):
        doc, _ = json.JSONDecoder().raw_decode(text, match.end())
        for name, payload in doc.items():
            if isinstance(payload, str) and (
                payload.startswith(("Z2xURg", "data:image/", "data:model/"))
            ):
                if name.endswith(".glb"):
                    buf = base64.b64decode(payload.split(",")[-1], validate=True)
                    if buf[:4] != b"glTF" or int.from_bytes(buf[8:12], "little") != len(
                        buf
                    ):
                        raise ValueError("Invalid inline GLB: " + name)
                keys.add(name)
    return keys


def metadata(path, match, keys):
    """Only for the weak extension heuristic. Explicit refs are scanned separately."""
    text = match.string
    value = match[1]
    left = text[max(0, match.start() - 100) : match.start()]
    right = text[match.end() : match.end() + 120]
    if path.startswith("share/faculty-filesystem-explorer-") and (
        re.search(
            r'"(?:filename|label|path|summary|example|output|name)"\s*:\s*\[?\s*$', left
        )
        or value.startswith(
            ("SONIC-repo/", "Textbook/", "06_web/", "00_admin/", "07_tests/")
        )
        or (
            '"preview":' in text[max(0, match.start() - 700) : match.start()]
            and "import " in left
        )
    ):
        return True
    if path.endswith("film-contract.js") and (
        '"badge":' in right or "spec.ts" in left + right or "\\nimport " in left
    ):
        return True
    if path.endswith("run_manifest.json") and '"output":' in left[-16:]:
        return True
    if path == "share/downloads/downloads.json" and re.search(
        r'"displayName"\s*:\s*$', left
    ):
        return True
    if path.endswith("course_map.html") and (
        '"audio_path":' in left[-20:]
        or ('"file":' in left[-14:] and '"page":' in right)
    ):
        return True
    if re.search(
        r'(?:__modules\[|page\.screenshot\(\{ path:\s*|"(?:_file|upstreamFile)"\s*:\s*)$',
        left,
    ):
        return True
    if (
        path.endswith("exceljs.min.js")
        and left.endswith("e(")
        and value in {"bn.js", "hash.js", "jszip.js"}
    ):
        return True
    if value in ("Three.js", "D3.js", "Node.js", "glfx.js") and not left.endswith(
        ("import(", "load(", "require(")
    ):
        return True
    if (
        path.endswith("classvote/teacher.html")
        and value in ("pdf.min.js", "pdf.worker.min.js")
        and left.rstrip().endswith("+")
    ):
        return True
    if path.startswith("share/cathaybk-supervisor-") and value.startswith(
        "katex@0.16.18/dist/fonts/"
    ):
        return True
    if path.endswith("quarto.js") and (
        left.endswith("currentPagePath + ") or left.endswith("offsetRelativeUrl(")
    ):
        return True
    if (
        path.startswith("air-shot-")
        and value == "十二月報表_最終版_真的最終.xlsx"
        and "r,s,c," in left
    ):
        return True
    if value == "Soldier.glb" and "runner: { source:" in left and "clip:" in right:
        return True
    if value == "./sw.js" and "/games/G01/assets/" in path and 'has("nosw")' in left:
        return True
    if (
        "taiwan-rider-" in path
        and value.startswith("./bus-20261214/")
        and "const standalone = true;" in text
        and ("if(!demo)" in text and "const demo=standalone ||" in text)
    ):
        return True
    if (
        path.endswith("film/spec.js")
        and re.search(r"\bsrc:\s*$", left)
        and (value.startswith("資料：") or "引自" in value or "Dunning (1999)" in value)
    ):
        return True
    if path.startswith("share/faculty-filesystem-explorer-v2-"):
        if "/examples/" in path and (
            'class="source-panel"' in text or 'class="source-line"' in text
        ):
            # Only the extension heuristic. Real attributes and fetch are independent.
            return True
        if path.endswith("board-data.sanitized.js") and left.endswith("from "):
            return True
        if value in (
            "admin.html",
            "src/admin.js",
            "src/data.js",
            "src/sorting.js",
            "src/board.js",
            "faculty-filesystem-map-data.json",
        ) and (match[0].startswith(chr(96)) or "JSON.stringify" in left):
            return True
        if re.search(r'"(?:original_filename|filename|label)"\s*:\s*$', left):
            return True
    if path.endswith("quarto.js") and "ferredRelativePath + " in left:
        return True
    if (
        path.endswith("run_manifest.json")
        and re.search(r'"path"\s*:\s*$', left)
        and value.startswith("outputs/")
    ):
        return True
    if path.endswith("exceljs.min.js") and (
        re.match(r":\d+\}", right)
        or (
            value in ("bn.js", "hash.js", "lib/elliptic.js")
            and (
                left.endswith("main:") or re.match(r":\d+", right) or left.endswith("(")
            )
        )
    ):
        return True
    if path.endswith("/vendor/walzer/dist-lib/index.js") and left.endswith(
        "const MAP_FILE = "
    ):
        return True
    if path.endswith("ref-palettes.json") and '"source":' in left[-14:]:
        return True
    if path.startswith("share/cathaybk-supervisor-") and (
        value.startswith(("katex@0.16.18/dist/", "webfontloader@1.6.28/"))
        or (
            value.endswith(".zip")
            and "/releases/download/" in text
            and "/" + value + '"' in text
        )
    ):
        return True
    if (
        path.endswith("film/spec.js")
        and "literature-library" in path
        and value.endswith(".pdf")
        and ("rows:" in left or "k: " in right or "icon:" in left)
    ):
        return True
    if (
        path.endswith("course_map.html")
        and '"file":' in left[-14:]
        and '"note":' in right
        and '"url":' in right
    ):
        return True
    if any(
        x in left
        for x in [
            "downloadFile(",
            "downloadText(editor.dataset.fileName || ",
            "downloadProject(filename = ",
            "sanitize_table(",
            "fileRow(",
            "await page.goto(",
            "schema_file: ",
            "sources_lock: ",
        ]
    ) or re.match(r',\s*["\x27]application/json', right):
        return True
    if value.endswith((".pptx", ".xlsx")) and (
        '"source":' in left[-14:] or "PowerPoint 內建" in left
    ):
        return True
    if "data-source=" in left[-13:] and "<style " in left:
        return True
    if re.search(r'"(?:downloadKey|poolFile)"', left) and (
        '"filename":' in left or value == "data/public_inspiration_pool.json"
    ):
        return True
    if "Module:" in left and "__modules" in text:
        return True
    if (
        value == "_EN.html"
        and "replace(/_ZH" in left
        or value in ("_進度檔.json", "_progress.json")
        and "tz(" in left
    ):
        return True
    if match[0].startswith(chr(96)) and (
        re.search(
            r"例如|範本|設定檔|技能|參考檔|上傳|產出|命名|驗收|搭配|打包|作業報告|storyboard|acceptance-criteria|lecture-content",
            left,
        )
        or "codex-case-workshop" in path
        and value == "index.html"
    ):
        return True
    if value == "my-skill.zip" and "'doc', {title:" in left:
        return True
    if (
        "yzu-popup-book-" in path
        and value in ("OrbitControls.js", "RoomEnvironment.js", "three.module.min.js")
        and "Three.js" in left
    ):
        return True
    if value == "tool.html" and "整合" in left:
        return True
    if path.endswith("pixi.min.js") and value == "image.png" and "filename" in left:
        return True
    if (
        path.endswith("exceljs.min.js")
        and value in ("bn.js", "hash.js")
        and right.startswith(':"^')
    ):
        return True
    if path.endswith("course-manifest-v09.json") and re.search(
        r'"artifacts"\s*:\s*\[[^\]]*$',
        text[max(0, match.start() - 1600) : match.start()],
    ):
        return True
    if value == "index.html" and "faculty-filesystem" in path and "主要檔案" in left:
        return True
    if value == "test.html" and (
        '"下面這三個' in left or "Sprite-stacking" in left or 'class="path"' in left
    ):
        return True
    if re.search(r"\balt=$", left) or (
        '"name":' in left[-12:] and re.match(r',\s*"(?:mime|text|bytes)"\s*:', right)
    ):
        return True
    if re.search(r',\s*["\x27`](?:image/png|application/json)', right):
        return True
    if path.endswith("classvote/teacher.html") and left.endswith("loadScript(CDN + "):
        return True
    if (
        path.endswith("run_manifest.json")
        and '"path":' in left[-12:]
        and value.startswith("src/")
    ):
        return True
    if (
        path.endswith("skill/manifest.html")
        and '"path":' in left[-12:]
        and '"bytes":' in right
    ):
        return True
    if (
        path.endswith("film-contract.js")
        or "beyond-cute-dragon-" in path
        or "glass-terrapin" in path
    ):
        if value in ("film-contract.js", "levels.js", "contract.js") and (
            "HANDOFF.md" in left or "SpecimenState" in left
        ):
            return True
    if "wizard_blueprint" in left and '"filename":' in left[-14:] and '"mime"' in right:
        return True
    if match[0].startswith(chr(96)) and (
        left.endswith(("完成 ", 'class="in">', " - ")) or "合成資料" in right
    ):
        return True
    if "HYROX" in value and "參考檔" in right:
        return True
    if (
        value == "rapier_wasm3d_bg.wasm"
        and left.endswith("new URL(")
        and right.startswith(',"<deleted>"')
        and has_inline_wasm(text)
    ):
        return True
    if (
        path.endswith("/_external/tiiny.host/ad-script.js")
        and value in ("ad.png", "ad-gpt.png")
        and "https://tiiny.host/assets/img/${t}" in text
    ):
        return True
    if (
        path.endswith("knowledge-extraction-master-prompt.txt")
        and left.endswith("- ")
        and match[0].startswith(chr(96))
    ):
        return True
    if (
        value == "ai-decision-harness-skill-v1.0.0.zip"
        and "安裝本 Skill" in left
        and "Plugins" in right
    ):
        return True
    if right.startswith(",JSON.stringify(") and "onClick:" in left:
        return True
    # Optional Basis worker defaults are unused by the WebP-only clay viewer.
    if (
        path.startswith("share/terracotta-face-pinch-lab-")
        and path.endswith("/vendor/pixi.min.js")
        and value in ("basis/basis_transcoder.js", "basis/basis_transcoder.wasm")
        and left.endswith(("jsUrl:", "wasmUrl:"))
    ):
        return True
    if (
        left.endswith("{children:")
        and right.startswith("})")
        and value == "quote_export.json"
    ):
        return True
    if (
        path.endswith("knowledge-extraction-master-prompt.txt")
        and value == "markitdown-main.zip"
        and match[0].startswith(chr(96))
        and "呼叫並遵循" in left
    ):
        return True
    if (
        path.startswith("yzu-3d-v7-")
        and value.endswith(".glb")
        and '"file":' in left[-10:]
    ):
        ident = re.search(r'"id":"([\w-]+)"', text[match.end() : match.end() + 512])
        if ident and ('id="packed-' + ident[1] + '">H4sI') in text:
            return True
    if (
        path.startswith("fiona-annie-")
        and '"file":' in left[-10:]
        and '"dataUri":"data:image/' in right
    ):
        return True
    if path.endswith("exceljs.min.js") and re.match(r":\d+[,}]", right):
        return True
    if path.startswith("cathay-branch-map-") and re.match(
        r':(?:\d+[,}]|\{"sha256":)', right
    ):
        return True
    if (
        "walzer/dist-lib/" in path
        and value.endswith("_sf2_file.js")
        and right.lstrip().startswith(":")
    ):
        return True
    if (
        value.endswith(".wav")
        and '"file":' in left[-12:]
        and re.match(r',\s*"url":\s*"https://', right)
    ):
        return True
    if value == "./rapier_wasm3d_bg.js" and right.startswith(":{__proto__:null"):
        return True
    if value == "Taoyuan_Tower.glb" and "new Blob(" in left:
        return True
    if (
        value == "./src/data/assets-manifest.json"
        and "globalThis.__EMBEDDED_MANIFEST__ = {" in text
        and "if (globalThis.__EMBEDDED_MANIFEST__)" in text
    ):
        return True
    if "judgment-class-world-" in path and left.endswith("<script data-source="):
        return True
    if value in keys and re.search(r'\bfile"?\s*:\s*$', left):
        return True
    if path == "works/works-index.json" and not re.search(
        r'"(?:url|href|src|download|image)"\s*:\s*$', left
    ):
        return True
    if ("judgment-" in path or "fengchia-" in path) and re.search(
        r'"(?:series"\s*:|keywords"\s*:\s*\[)\s*$', left
    ):
        return True
    if (
        path.endswith("source-manifest.json")
        and re.search(r'\bfile"?\s*:\s*$', left)
        and '"sha256"' in right
    ):
        return True
    if path.endswith("run_manifest.json") and re.search(
        r'"(?:candidate_path|expected_output)"\s*:\s*$', left
    ):
        return True
    if path.startswith("thinkers100-") and (
        "atlas:{version:1,image:" in left
        or (
            value in {"thinkers100-inputs.json", "thinkers100-playtest.webm"}
            and "type:" in left
            and left.endswith("}),")
        )
    ):
        return True
    if re.search(r"(?m)^\s*\* [^\n]*$", left) and text.rfind(
        "/*", 0, match.start()
    ) > text.rfind("*/", 0, match.start()):
        return True
    if path.endswith("animal-poses-3d.json") and '"file":' in left[-10:]:
        return True
    if (
        path.startswith("yzu-plein-air-")
        and value == "shared-textures.bin"
        and "model+'.json'" in left
    ):
        return True
    if value in keys and re.match(r"\s*:", right):
        return True
    if re.match(r"""\s*:\s*["'](?:https?://|data:|\(\)\s*=>)""", right) or re.match(
        r"\s*:\s*\(\)\s*=>", right
    ):
        return True
    if re.search(
        r"""(?:\bdownload(?:JSON)?\s*\(|\bdownload\s*=|\.save\(|\.fillText\(|printSource\s*=)\s*$""",
        left,
        re.I,
    ):
        return True
    if re.search(
        r"""["']?(?:upstreamName|assetName|zipname|zipfull|sourceFile|repoPath|relPath|generated_by|storagePath|processing_path|data-name|data-file-name|data-template-file-name)["']?\s*[:=]\s*$""",
        left,
    ):
        return True
    if re.search(r"""["']image["']\s*:\s*$""", left) and '"imagePath"' in right:
        return True
    if re.search(r"""["']name["']\s*:\s*$""", left) and re.search(
        r'"(?:url|href|assetUrl)"\s*:', right
    ):
        return True
    if re.search(r"""(?:\*\s*|//\s*)[^\n]{0,65}$""", left) and (
        "three.core" in path
        or "GLTFLoader" in path
        or "animations/animation.js" in value
        or "server.com/" in left
    ):
        return True
    if re.search(r"""(?:from\s+|import\s*\()$""", left) and value.startswith("three/"):
        return True  # bare module, not a URL
    if path.endswith(".d.ts") and re.search(r"\b(?:from\s+|import\()$", left):
        return True
    if path.endswith("exceljs.min.js") and re.search(r"\be\($", left):
        return True
    if path.endswith("/package.json") and re.search(r'"main"\s*:\s*$', left):
        return True
    if (
        path == "share/beyond-cute-dragon-20261122/play/player-engine.js"
        and "if (isLocalHost) audioCandidates.push(" in left[-42:]
    ):
        return True
    if path.startswith("thinkers100-") and (
        value.startswith(("frames/", "assets/generated/source/", "scripts/"))
        or re.fullmatch(r"assets/stages/S\d+/(?:floor|mid|far)\.png", value)
    ):
        return True
    if path.endswith(
        "branch-ai-agent-course-v09-full-pack.manifest.json"
    ) and re.search(r'"path"\s*:\s*$', left):
        return True  # relative to the verified ZIP, not to its manifest
    if path.endswith("works/works-index.json") and re.search(
        r'"(?:series|canonicalId|displayName|id|title|slug)"\s*:\s*$', left
    ):
        return True
    if path.endswith("shared/taiwan-rider-v1.js") and re.match(r",\s*[012]\]", right):
        return True  # expanded with the actual origin in runtime.py
    if (
        "/broadcast/stories/14/" in path
        and value.startswith("voice/")
        and "const audios=[]" in text
    ):
        return True  # a single synchronized track
    if (
        path.endswith("game.js")
        and path.startswith("thinkers100-")
        and re.fullmatch(
            r"assets/(characters/\w+/(atlas|portrait)|stages/\w+/stage)\.png", value
        )
    ):
        return True
    if path == "share/sonicast/data.js" and re.search(r"VIDEO\d*\s*\+\s*$", left):
        return True
    if value.startswith(("-", "_")) and left.rstrip().endswith("+"):
        return True
    return False


def is_expression(path, m):
    value = m[1] or m[2]
    left = m.string[max(0, m.start() - 60) : m.start()]
    right = m.string[m.end() : m.end() + 24]
    token = m[0]
    if (
        value.startswith(("t,e,", "this.tiles,"))
        and token.startswith("url(")
        and left.endswith(".")
    ):
        return True
    if value == "image" and right.startswith("===") and token.startswith("href:"):
        return True
    if value == "+IMG[s.bg]+" and token.startswith("url("):
        return True
    if (
        path.endswith("film-contract.js")
        and token.startswith("from ")
        and "\\n" in left
    ):
        return True
    if (
        path.startswith("share/faculty-filesystem-explorer-")
        and token.startswith("from ")
        and path.endswith("examples/board-data.html")
        and ('class="source-line"' in m.string)
    ):
        return True
    if (
        path.startswith("share/faculty-filesystem-explorer-")
        and token.startswith("from ")
        and (
            '"preview":' in m.string[max(0, m.start() - 700) : m.start()]
            or path.endswith("board-data.sanitized.js")
        )
    ):
        return True
    if token.startswith("src:") and (
        (
            "zh:" not in left
            and "place:" in right
            and path.startswith("air-shot-")
            and re.fullmatch(r"\w+_\w+", value)
        )
        or (
            path.endswith("film/spec.js")
            and (
                value.startswith("資料：")
                or "引自" in value
                or "Dunning (1999)" in value
            )
        )
        or (", t:" in right and "tag:" in left)
    ):
        return True
    if (
        value == "./models/"
        and path.startswith("yzu-3d-v7-")
        and 'id="packed-' in m.string
        and 'atob(Ve("packed-"' in m.string
        and right.startswith("+s.file")
    ):
        return True
    if (
        token.startswith("url(")
        and left.endswith("}")
        and value in ("t,e,n", "t,e,r")
        and right.startswith("{const ")
    ):
        return True
    if token.startswith("src:") and (
        "tag:" in left
        and "who:" in left
        and ", s:" in right
        or (
            path.startswith("air-shot-")
            and re.fullmatch(r"[\w]+_[\w]+", value)
            and right.startswith(",size:[")
        )
    ):
        return True
    if (
        path.startswith("share/faculty-filesystem-explorer-v2-")
        and path.endswith("examples/html-builder.html")
        and value == "../css/textbook.css"
        and left.endswith('&lt;link rel="stylesheet" ')
    ):
        return True
    if value == "img/" and "replaceAll(" in left:
        return True
    if (
        token.startswith("url(")
        and value == "e"
        and right.startswith("{let ")
        and "marked-" in path
    ):
        return True
    if (
        token.startswith("src =")
        and "const " in left
        and "請以【南港】" in value
        and "crane-flight-log" in path
    ):
        return True
    if (
        value == "rapier_wasm3d_bg.wasm"
        and token.startswith("new URL(")
        and right.startswith(',"<deleted>"')
        and has_inline_wasm(m.string)
    ):
        return True
    if value == "e" and token == "url(e)" and left.endswith("this.tokenizer."):
        return True
    if token.startswith("URL(") and re.search(r"\bnew\s*$", left):
        return True  # JS constructor, not CSS. Literal new URL("...") is handled separately.
    if (
        token.startswith("URL(")
        and not re.search(r"[/#]|\.(?:pdf|png|webp|gif|jpg|svg|woff2?)$", value, re.I)
        and (path.endswith((".js", ".mjs")) or left.endswith(("new ", ".")))
    ):
        return True
    if token.startswith("from ") and (
        path.endswith(".d.ts") or value.startswith("three/")
    ):
        return True
    if token.lower().startswith("action") and (
        left.endswith((".", ",")) or value in ("function", "...")
    ):
        return True
    if token.startswith("data-src") and "<select " in left:
        return True
    if token.startswith("src:") and re.fullmatch(r"[\w-]+", value):
        if (
            (
                "zh:" in left
                and right.startswith((",origin:", ",size:"))
                and path.startswith(("air-shot-", "excuse-me-"))
            )
            or ("bpm:" in left and right.startswith(",bars:"))
            or ("fam:" in left and right.startswith(",prop:"))
        ):
            return True
    if (
        path.endswith("map-mutator-nav.js")
        and token.startswith("src =")
        and "startZone" in left
        and value in ("corridor_4f", "start_desk")
    ):
        return True
    if token.startswith("src:") and (
        value == "rice"
        and "tuft:{" in left
        or re.fullmatch(r"[A-Z]{2,4}-\d+", value)
        and "bedtime-23" in path
        or value in ("Source", "出處", "圖上標示")
        or "中譯" in value
    ):
        return True
    if token.startswith(("href", "src", "poster")) and (
        value == "$2"
        or left.endswith("[")
        or (re.match(r"\s*\+", right) and not re.search(r"\.[a-zA-Z0-9]{2,5}$", value))
    ):
        return True
    if token.startswith("new URL(") and (
        right.lstrip().startswith("+")
        or value in {"storage/v1", "auth/v1", "rest/v1", "realtime/v1", "functions/v1"}
    ):
        return True
    if (
        value == "./src/data/assets-manifest.json"
        and "globalThis.__EMBEDDED_MANIFEST__ = {" in m.string
        and "if (globalThis.__EMBEDDED_MANIFEST__)" in m.string
    ):
        return True
    return False


def has_inline_wasm(text):
    # Rapier's bundler passes embedded bytes instead of its deleted module URL.
    start = text.find("AGFzbQE")
    if start < 0:
        return False
    end = text.find(text[start - 1], start)
    if end <= start:
        return False
    return base64.b64decode(text[start:end], validate=True).startswith(
        b"\0asm\x01\0\0\0"
    )
