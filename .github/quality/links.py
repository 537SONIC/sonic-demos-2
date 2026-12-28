"""Public site graph. Publish only digests, never source paths, queries or QR contents."""

from resolve import embedded, is_expression, metadata, routes
import hashlib, html, posixpath, re
from urllib.parse import unquote, urljoin, urlsplit, quote

HOSTS = ["537sonic.cc", "demo.537sonic.cc", "demo2.537sonic.cc", "demo3.537sonic.cc"]
INDEX = "site-quality-v1.sha256"


def key(value):
    return hashlib.sha256(value.encode()).hexdigest()


def canonical(host, path):
    path = posixpath.normpath("/" + unquote(path).lstrip("/"))
    if path.endswith("/index.html"):
        path = path[:-11] or "/"
    return host + path


ABS = re.compile(
    r"""https?://(?:www\.|demo[23]?\.)?537sonic\.cc(?::443)?(?:/[^\s"'<>`\\{}()?#]*)?(?=[\s"'<>`\\{}()?#]|$)""",
    re.I,
)
LOCAL = re.compile(
    r"""(?:(?<![\w-])(?:href|src|poster|action|data-src|data-href|contentUrl)\s*=\s*|\b(?:fetch|import|new\s+(?:Audio|Worker|URL))\s*\(\s*|\bfrom\s+|\b(?:src|href)\s*[:=]\s*)["'`]([^<>"'`\r\n]{1,1024})["'`]|\burl\(\s*["']?([^\s)"']{1,1024})["']?\s*\)""",
    re.I,
)
ASSET = re.compile(
    r"""["'`]((?:\.{0,2}/|[\w-])[\w.%/@+~-]{0,350}\.(?:mp[34]|m4[av]|webm|pdf|html?|json|js|mjs|css|png|webp|jpe?g|svg|gif|zip|wasm|woff2?|glb|gltf|bin|wav|pptx?|xlsx?|docx?))(?:[?#][^"'`\s]{0,256})?["'`]""",
    re.I,
)


def refs(host, path, text, local=True):
    if path.startswith("share/faculty-filesystem-explorer-") and "/examples/" in path:
        # Ignore escaped listings while retaining real tags in the page.
        text = re.sub(
            r"<pre><code>(.*?)</code></pre>",
            lambda m: m[0] if "<" in m[1] else "",
            text,
            flags=re.S,
        )
    if path.endswith("/examples/html-builder.html") and "faculty-filesystem" in path:
        text = text.replace(
            "&lt;script defer src=&quot;../js/textbook-reader-v2.js&quot;&gt;", ""
        )
        text = text.replace(
            "&lt;link rel=&quot;stylesheet&quot; href=&quot;../css/textbook.css&quot;&gt;",
            "",
        )
    text = html.unescape(
        text.replace(r"\/", "/").replace(r"\u002F", "/").replace(r"\u002f", "/")
    )
    yield from RELEASE.findall(text)
    base = "https://" + host + "/" + quote(path)
    if local and path.endswith(".html"):
        tag = re.search(r"""<base\s+href=["']([^"']+)["']""", text[:8192], re.I)
        if tag and path == "yzu-plein-air-20261225/index.html":
            base = urljoin(base, tag[1])
            text = text[: tag.start()] + text[tag.end() :]
    candidates = set()
    required = routes().get(path, {}) if local else {}
    strong = set()
    keys = (
        embedded(text)
        if local and ("__EMBEDDED_GLB__" in text or "ROOFTOP_" in text)
        else set()
    )
    for match in ABS.finditer(text):
        value = match[0]
        # A slash ends the slug. Never join a closing JS quote to the next field.
        if "/share/blog/articles/" in value and not value.endswith("/"):
            slug = re.compile(r"""(?:[\w.%~+()@-]|(?<=\w)'(?=\w))+/""").match(
                text, match.end(), match.end() + 1024
            )
            if slug and text[match.end()] in "()'":
                value += slug[0]
        if "/examples/source-registry.html" in path:
            value = value.split(",")[0]
        if value.endswith("$") and text[match.end() : match.end() + 1] == "{":
            continue  # a template prefix
        # Closing punctuation and Markdown labels in handouts.
        if not text[max(0, match.start() - 1) : match.start()] in ('"', "'", "`"):
            value = re.split(r"[）；，。】”“]|\]\s*$", value, 1)[0]
        candidates.add(value)
    if local:
        # Preserve apostrophes inside double-quoted HTML URLs.
        for m in re.finditer(r'(?<![\w-])(?:href|src)="([^"<>\n]+)"', text, re.I):
            if re.search(r"\w'\w", m[1]) and not any(
                x in m[1] for x in (" ", "+", "{", "}")
            ):
                candidates.add(m[1])
        for match in LOCAL.finditer(text):
            value = match[1] or match[2]
            if is_expression(path, match):
                continue
            if (
                value in required
                and path.endswith("/stories/8/film.js")
                and "replaceAll(" in text[match.start() - 32 : match.start()]
            ):
                candidates.add(value)
                continue
            if (
                value in required
                and path.endswith("engine/ui.js")
                and value.startswith("./watch.html?ep=")
            ):
                candidates.add(value)
                continue
            if (
                value in required
                and not (
                    match[0].startswith("new URL(")
                    and (
                        path.endswith(("/atlas.js", "/session.js"))
                        or "taiwan-rider-" in path
                        or path.endswith("/engine/kit.js")
                        or "globalThis.__FILES__ ="
                        in text[max(0, match.start() - 50) : match.start()]
                    )
                )
                and (
                    not path.endswith((".js", ".mjs"))
                    or value.startswith(("/", "http"))
                )
            ):
                if not (
                    path.endswith(".html")
                    and match[0].startswith("new URL(")
                    and "taiwan-rider-" in path
                ):
                    strong.add(value)
            if (
                match[0].endswith("'")
                and '="' in match[0]
                and any(x.startswith(value + "'") for x in candidates)
            ):
                continue
            if match[0].lower().startswith("from ") and not value.startswith(
                (".", "/", "http")
            ):
                continue  # prose or bare module specifier, not a relative file
            if match[0].lower().startswith("url(") and value.lower().startswith("%23"):
                continue  # fragment in a percent-encoded SVG
            candidates.add(value)
        # Sample pack filenames use the external base declared by Walzer.
        # Keep checking actual URL attributes, calls and absolute references.
        pack = (
            "/vendor/walzer/dist-lib/" in path
            and text.startswith("// src/score/packs/")
            and 'var base = "https://raw.githubusercontent.com/' in text[:500]
        )
        for match in ASSET.finditer(text):
            if metadata(path, match, keys):
                continue
            if pack and match[1].lower().endswith((".wav", ".js")):
                continue
            if path == "share/downloads/downloads.json" and re.search(
                r'"assetName"\s*:\s*$', text[max(0, match.start() - 48) : match.start()]
            ):
                continue  # checked against the full Release URL, size and SHA-256
            if path == "works/works-index.json" and re.search(
                r'"repoPath"\s*:\s*$', text[max(0, match.start() - 48) : match.start()]
            ):
                continue  # repository name; public URL is a separate field
            # Members of a ZIP are verified against the downloaded archive.
            if (
                path == "share/branch-ai-agent-course/course-manifest-v09.json"
                and re.search(
                    r'"archiveMember"\s*:\s*$',
                    text[max(0, match.start() - 48) : match.start()],
                )
            ):
                continue
            if path == "yzu-plein-air-20261225/index.html" and match[1] in {
                "-textures.bin",
                "-terrain.bin",
                "-center.bin",
                "shared-textures.bin",
            }:
                continue  # expanded for both models in runtime.py
            literal = match[0][1:-1]
            candidates.add(literal if literal in required else match[1])
    for item in candidates:
        if item in required:
            for target in required[item]:
                if target.partition("/")[0] not in HOSTS:
                    raise ValueError("Invalid runtime target in " + path)
                yield target
            if item not in strong:
                continue
        if (
            not item
            or item.startswith(
                ("#", "?", "data:", "javascript:", "blob:", "mailto:", "tel:")
            )
            or any(c in item for c in ["${", "{", "}", "\\", "*"])
        ):
            continue
        try:
            u = urlsplit(urljoin(base, item.strip()))
        except ValueError:
            continue
        h = u.hostname
        if h == "www.537sonic.cc":
            h = HOSTS[0]
        if h in HOSTS and u.scheme in ("http", "https"):
            yield canonical(h, u.path)


RELEASE = re.compile(
    r"""https://github\.com/537SONIC/SONIC-downloads/releases/download/[\w.-]+/[\w%+.-]+\.[a-zA-Z0-9]{2,10}(?=["'<>\s?#)`]|$)"""
)
