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
    if (
        value == "data/works_catalog.json"
        and "global.__JUDGMENT_WORLD_DATA__" in text
        and '"works_catalog":' in text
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
    if (
        value == "data/works_catalog.json"
        and "global.__JUDGMENT_WORLD_DATA__" in m.string
        and '"works_catalog":' in m.string
    ):
        return True
    return False
