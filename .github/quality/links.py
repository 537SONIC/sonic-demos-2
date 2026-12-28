"""Public site graph. Publish only digests, never source paths, queries or QR contents."""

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
    r"""(?:\b(?:href|src|poster|action|data-src|data-href|contentUrl)\s*=\s*|\b(?:fetch|import|new\s+(?:Audio|Worker|URL))\s*\(\s*|\bfrom\s+|\b(?:src|href)\s*[:=]\s*)["'`]([^<>"'`\r\n]{1,1024})["'`]|url\(\s*["']?([^\s)"']{1,1024})["']?\s*\)""",
    re.I,
)
ASSET = re.compile(
    r"""["'`]((?:\.{0,2}/|[\w-])[\w.%/@+~-]{0,350}\.(?:mp[34]|m4[av]|webm|pdf|html?|json|js|mjs|css|png|webp|jpe?g|svg|gif|zip|wasm|woff2?|glb|gltf|bin|wav|pptx?|xlsx?|docx?))(?:[?#][^"'`\s]{0,256})?["'`]""",
    re.I,
)


def refs(host, path, text, local=True):
    text = html.unescape(
        text.replace(r"\/", "/").replace(r"\u002F", "/").replace(r"\u002f", "/")
    )
    yield from RELEASE.findall(text)
    base = "https://" + host + "/" + quote(path)
    candidates = {a[0] for a in ABS.finditer(text)}
    if local:
        candidates.update(a[1] or a[2] for a in LOCAL.finditer(text))
        candidates.update(ASSET.findall(text))
    for item in candidates:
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
