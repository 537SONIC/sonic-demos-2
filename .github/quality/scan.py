"""Extract the public reference graph, including Office, PDF and QR targets.
Dependencies: pymupdf, Pillow, zxing-cpp. Read-only, no external requests.
"""

import os, base64, collections, concurrent.futures, io, json, re, sys, zipfile
from pathlib import Path
import fitz, zxingcpp
from PIL import Image

fitz.TOOLS.mupdf_display_errors(False)
from runtime import expand
from links import refs, HOSTS, INDEX, canonical, key


def log_to_stderr():
    os.dup2(2, 1)


def scan(task):
    host, root, path = task
    rel = path.relative_to(root).as_posix()
    c = collections.Counter()
    hits = set()
    errors = []

    def check(s, loc):
        local = not (
            "!" in loc
            or rel.startswith("release/")
            or loc != rel
            or rel.endswith(".md")
        )
        if local:
            hits.update(expand(host, rel, s))
        hits.update(refs(host, rel, s, local))
        if (
            host == HOSTS[0]
            and rel.startswith("works/casewalk-")
            and rel.endswith("/film.js")
        ):
            for prefix in re.findall(r"(https://[^\s\x60]+/audio/)\$\{ep.id\}\.mp3", s):
                for episode in range(1, 10 if "altana" in rel else 9):
                    hits.update(refs(host, rel, prefix + "e%02d.mp3" % episode))
        if rel == "share/ikea-3d-voice-tour-20261117/tour.js":
            for prefix in re.findall(r"'(https://[^']+/audio/tour-)'", s):
                for lang in ("en", "vi", "zh"):
                    hits.update(refs(host, rel, prefix + lang + ".mp3"))

    def qr(im, loc):
        c["images"] += 1
        for x in zxingcpp.read_barcodes(im, formats=zxingcpp.BarcodeFormat.QRCode):
            c["qr"] += 1
            check(x.text, loc)

    def visit(data, loc, ext, depth=0):
        try:
            if ext in (".zip", ".docx", ".xlsx", ".pptx", ".epub"):
                c["containers"] += 1
                with zipfile.ZipFile(io.BytesIO(data)) as z:
                    if depth > 4 or sum(x.file_size for x in z.infolist()) > 500000000:
                        raise ValueError("archive limits")
                    for x in z.infolist():
                        if not x.is_dir():
                            visit(
                                z.read(x),
                                loc + "!" + x.filename,
                                Path(x.filename).suffix.lower(),
                                depth + 1,
                            )
            elif ext in (".pdf", ".svg"):
                c[ext] += 1
                with fitz.open(stream=data, filetype=ext[1:]) as doc:
                    for pg in doc:
                        name = loc + "#" + str(pg.number + 1)
                        c["pages"] += 1
                        # PDF layout can split a printed URL inside "share" and after a hyphen.
                        body = pg.get_text().replace(
                            "537sonic.cc/sha\nre/", "537sonic.cc/share/"
                        )
                        body = body.replace(
                            "/cathaybk-supervisor-\nai-20261124/",
                            "/cathaybk-supervisor-ai-20261124/",
                        )
                        check(body, name)
                        for link in pg.get_links():
                            check(link.get("uri", ""), name)
                            c["annotations"] += 1
                        zoom = min(3, 2200 / max(1, pg.rect.width, pg.rect.height))
                        pix = pg.get_pixmap(
                            matrix=fitz.Matrix(zoom, zoom), colorspace=fitz.csGRAY
                        )
                        qr(
                            Image.frombytes("L", (pix.width, pix.height), pix.samples),
                            name,
                        )
            elif ext in (".png", ".jpg", ".jpeg", ".gif", ".webp", ".avif", ".bmp"):
                with Image.open(io.BytesIO(data)) as im:
                    qr(im.convert("RGBA").convert("L"), loc)
            elif ext in (
                ".js",
                ".mjs",
                ".html",
                ".htm",
                ".css",
                ".txt",
                ".md",
                ".json",
                ".xml",
                ".rels",
                ".csv",
                ".ts",
                ".webmanifest",
                ".vtt",
                ".srt",
            ):
                c["text"] += 1
                s = data.decode("utf-8", "replace")
                check(s, loc)
                for n, m in enumerate(
                    re.finditer(
                        r"data:image/(png|jpeg|webp|gif);base64,([a-zA-Z0-9+/=]+)", s
                    )
                ):
                    visit(
                        base64.b64decode(m[2] + "==="), loc + "@" + str(n), "." + m[1]
                    )
        except Exception as e:
            errors.append([loc, str(e)[:90]])

    if path.suffix.lower() not in (
        ".mp4",
        ".mp3",
        ".wav",
        ".bin",
        ".glb",
        ".woff",
        ".woff2",
        ".gz",
        ".webm",
    ):
        visit(path.read_bytes(), rel, path.suffix.lower())
    return rel, c, hits, errors


def graph(host, site, extra=None):
    paths = [
        p
        for p in site.rglob("*")
        if p.is_file()
        and p.name != INDEX
        and ".git" not in p.parts
        and ".github" not in p.parts
    ]
    if not paths or not (site / "index.html").is_file():
        raise ValueError("Missing site root")
    targets = {key(canonical(host, p.relative_to(site).as_posix())) for p in paths}
    if extra:
        paths.extend(p for p in extra.rglob("*") if p.is_file())
    c = collections.Counter(files=len(paths))
    edges = {}
    errors = []
    tasks = ((host, site if p.is_relative_to(site) else extra.parent, p) for p in paths)
    with concurrent.futures.ProcessPoolExecutor(3, initializer=log_to_stderr) as pool:
        for rel, counts, hits, errs in pool.map(scan, tasks, chunksize=3):
            c.update(counts)
            errors.extend(errs)
            for dest in hits:
                edges.setdefault(dest, set()).add(rel)
    return c, targets, edges, errors


if __name__ == "__main__":
    h = HOSTS[int(sys.argv[1])]
    c, t, e, errs = graph(
        h,
        Path(sys.argv[2]).resolve(),
        Path(sys.argv[3]).resolve() if len(sys.argv) > 3 else None,
    )
    print(
        json.dumps(
            [c, sorted(t), {k: sorted(v) for k, v in e.items()}, errs],
            ensure_ascii=False,
        )
    )
