"""Content-only fingerprints for a committed tree or staged Git snapshot.

The public representation deliberately has no site name, paths or URLs. The
private list of locations stays in memory for actionable local diagnostics.
No execution of JavaScript, checkout, network credentials or remote Git APIs.
"""
import base64
import binascii
import hashlib
import io
import json
import os
from pathlib import Path
import re
import subprocess as sp
import tempfile
import zlib
from collections import Counter, defaultdict
from dataclasses import dataclass, field


@dataclass
class Scan:
    items: dict = field(default_factory=dict)
    refs: dict = field(default_factory=lambda: defaultdict(list))
    visual: dict = field(default_factory=dict)
    skipped: set = field(default_factory=set)

    def public(self):
        return {"version": 1, "items": dict(sorted(self.items.items())),
                "visual": dict(sorted(self.visual.items()))}


def verify(index):
    """Raise ValueError for malformed or unsupported partner data."""
    if (not isinstance(index, dict) or set(index) != {"version", "items", "visual"}
            or type(index["version"]) is not int or index["version"] != 1
            or not isinstance(index["items"], dict) or not isinstance(index["visual"], dict)):
        raise ValueError("無法辨識資源指紋格式")
    for digest, size in index["items"].items():
        if (not isinstance(digest, str) or not re.fullmatch("[0-9a-f]{64}", digest)
                or type(size) is not int or size <= 0):
            raise ValueError("資源指紋或大小不正確")
    for digest, v in index["visual"].items():
        if (digest not in index["items"] or not isinstance(v, list) or len(v) != 4
                or any(type(n) is not int or n < 0 for n in v[:3])
                or not v[0] or not v[1] or not isinstance(v[3], str)
                or len(v[3]) != (66 if v[2] else 22) or not re.fullmatch("[0-9a-f]+", v[3])):
            raise ValueError("影像指紋不正確")
    return True


# Staged/committed Git objects only. In particular, never follow symlinks or
# accidentally count hidden build output and file modifications in the work tree.
def _blobs(root, rev):
    git = ["git", "-C", str(root)]
    if rev == "INDEX":
        args = ["ls-files", "--stage", "-z"]
    elif isinstance(rev, str) and rev and not rev.startswith("-"):
        args = ["ls-tree", "-rz", rev]
    else:
        raise ValueError("請指定 Git 版本或 INDEX")
    files = defaultdict(list)
    for record in sp.check_output(git + args).split(b"\0"):
        if not record:
            continue
        header, name = record.split(b"\t", 1)
        mode, second, third = header.split()
        if rev == "INDEX" and third != b"0":
            raise ValueError("尚有未合併的檔案")
        if mode.startswith(b"100"):
            files[second if rev == "INDEX" else third].append(os.fsdecode(name))
    with sp.Popen(git + ["cat-file", "--batch"], stdin=sp.PIPE, stdout=sp.PIPE) as reader:
        try:
            for oid, names in files.items():
                reader.stdin.write(oid + b"\n")
                reader.stdin.flush()
                meta = reader.stdout.readline().split()
                if len(meta) != 3 or meta[:2] != [oid, b"blob"]:
                    raise ValueError(f"無法讀取 Git 檔案 {oid!r}")
                data = reader.stdout.read(int(meta[2]))
                if len(data) != int(meta[2]) or reader.stdout.read(1) != b"\n":
                    raise ValueError("Git 檔案內容不完整")
                yield names, data
        finally:
            reader.stdin.close()
        if reader.wait():
            raise ValueError("Git 物件讀取失敗")


def _asset(path):
    low = path.lower()
    parts = low.split("/")
    return not (low == "arcade-assets.json" or low.startswith("arcade/publishing/")
                or any(s in {".github", ".githooks", "test", "tests", "__tests__", "qa"} for s in parts)
                or parts[-1] in {"cname", ".nojekyll", ".gitignore", ".gitattributes", ".gitmodules"}
                or low.endswith((".md", ".markdown", ".rst", ".sha256", ".py", ".sh", ".ps1")))


# Match long inline data URIs and literal payloads, including loadParts()
# archives. The left boundary prevents quadratic backtracking on long input.
_INLINE = re.compile(rb"(?<![A-Za-z0-9+/_-])(?:H4sI[A-Za-z0-9+/_-]+|[A-Za-z0-9+/_-]{683,})={0,2}")
_TEXT = (".js", ".mjs", ".html", ".htm", ".json", ".css", ".svg", ".ts", ".jsx",
         ".gltf", ".xml", ".txt", ".webmanifest", ".tsx", ".cjs")
_LIMIT = 32 * 1024 * 1024


def _payloads(data, text, depth=0):
    if depth >= 3:
        return
    if data[:2] == b"\x1f\x8b":
        try:
            stream = zlib.decompressobj(31)
            raw = stream.decompress(data, _LIMIT)
        except zlib.error:
            return
        if stream.eof and len(raw) >= 512 and len(raw) < 128 * len(data):
            yield raw
            yield from _payloads(raw, b"\x00" not in raw[:512], depth + 1)
    elif text:
        for match in _INLINE.finditer(data):
            literal = match[0]
            if len(literal) % 4 == 1:
                continue
            try:
                raw = base64.b64decode(literal + b"=" * (-len(literal) % 4),
                                       altchars=b"-_", validate=True)
            except binascii.Error:
                continue
            if len(raw) >= 512:
                yield raw
            if raw[:2] == b"\x1f\x8b":
                yield from _payloads(raw, False, depth + 1)


def _fingerprint(rgb):
    # 9x8 RGB average cell colors. Compare adjacent luminances horizontally
    # and retain mean color to distinguish flat backgrounds.
    y = [sum(rgb[i:i+3]) for i in range(0, len(rgb), 3)]
    bits = 0
    for n in range(72):
        if n % 9:
            bits = (bits << 1) | int(y[n] > y[n-1] + 6)
    mean = bytes(sum(rgb[c::3]) // 72 for c in range(3))
    return f"{bits:016x}" + mean.hex()


def _image(data):
    from PIL import Image
    # Restrict plugins to raster decoders. Never pass arbitrary files to
    # document renderers, external delegates or script interpreters.
    with Image.open(io.BytesIO(data), formats=("PNG", "JPEG", "WEBP", "GIF", "BMP")) as im:
        w, h = im.size
        if w * h > 32_000_000:
            return None
        if im.mode in ("P", "1"):
            im = im.convert("RGBA").convert("RGB")
        thumb = im.resize((9, 8), Image.Resampling.BOX).convert("RGB")
        return [w, h, 0, _fingerprint(thumb.tobytes())]


def _run(args):
    return sp.check_output(args, stdin=sp.DEVNULL, stderr=sp.DEVNULL, timeout=12)


def _video(data, fmt):
    # Only explicit single-file container demuxers, no playlists or fetching
    # URLs. MOV references are disabled even for local files. Ignore metadata.
    with tempfile.TemporaryDirectory() as tmp:
        path = Path(tmp) / "video.bin"
        path.write_bytes(data)
        params = ["-v", "error", "-protocol_whitelist", "file", "-f", fmt]
        if fmt == "mov":
            params += ["-enable_drefs", "0", "-use_absolute_path", "0"]
        src = ["-i", str(path)]
        info = json.loads(_run(["ffprobe", *params, "-select_streams", "v:0",
                                "-show_entries", "stream=width,height:format=duration",
                                "-of", "json", *src]))
        if not info.get("streams"):
            return None
        w, h = (info["streams"][0][key] for key in ("width", "height"))
        seconds = float(info["format"]["duration"])
        if not (0 < seconds <= 86400 and 0 < w * h <= 32_000_000):
            return None
        hashes = []
        for fraction in (.2, .5, .8):
            frame = _run(["ffmpeg", "-nostdin", *params, "-threads", "1",
                          "-ss", f"{seconds*fraction:.6f}", *src, "-map", "0:v:0",
                          "-frames:v", "1", "-filter_threads", "1", "-vf",
                          "scale=9:8:flags=area,format=rgb24", "-f", "rawvideo", "pipe:1"])
            if len(frame) != 216:
                return None
            hashes.append(_fingerprint(frame))
        return [w, h, max(1, round(seconds * 1000)), "".join(hashes)]


def _visual(data, names, result, digest):
    try:
        if data.startswith((b"\xff\xd8\xff", b"\x89PNG", b"GIF8", b"BM")) or data[8:12] == b"WEBP":
            info = _image(data)
        elif data[4:8] == b"ftyp" and data[8:12] not in (b"M4A ", b"M4B ", b"avif", b"heic"):
            info = _video(data, "mov")
        elif data.startswith(b"\x1aE\xdf\xa3") and not names[0].lower().endswith(".weba"):
            info = _video(data, "matroska")
        else:
            return
    except (OSError, sp.SubprocessError, ValueError, ImportError, KeyError, SyntaxError, IndexError):
        info = None
    if info:
        result.visual[digest] = info
    elif not names[0].lower().endswith((".m4a", ".webm", ".weba")):
        result.skipped.add(digest)


def scan(root=".", rev="HEAD", *, visual=True, known=None):
    """Read tracked contents. Retain all occurrences but publish each hash once."""
    result = Scan()

    def add(names, data):
        digest = hashlib.sha256(data).hexdigest()
        if digest not in result.items:
            result.items[digest] = len(data)
            if visual and known and digest in known:
                result.visual[digest] = known[digest]
            elif visual:
                _visual(data, names, result, digest)
        result.refs[digest].extend(names)

    for names, data in _blobs(root, rev):
        names = sorted(name for name in names if _asset(name))
        if not names or not data:
            continue
        add(names, data)
        text = any(p.lower().endswith(_TEXT) for p in names)
        for i, payload in enumerate(_payloads(data, text), 1):
            add([f"{p}#inline-{i}" for p in names], payload)
    return result


def _similar(left, right):
    w, h, duration, a = left
    x, y, other, b = right
    if bool(duration) != bool(other) or abs(duration - other) > max(800, duration * .01):
        return False
    if abs(w*y - x*h) > max(w*y, x*h) * .03:
        return False
    for i in range(0, len(a), 22):
        if (int(a[i:i+16], 16) ^ int(b[i:i+16], 16)).bit_count() > 8:
            return False
        if any(abs(int(a[j:j+2], 16) - int(b[j:j+2], 16)) > 18
               for j in range(i+16, i+22, 2)):
            return False
    return True


def check(current, baseline, peers):
    """Only increases in copy count are actionable. A rename costs zero bytes."""
    baseline = baseline or Scan()
    for index in peers.values():
        verify(index)
    errors, warnings = [], []
    for key, names in current.refs.items():
        before = baseline.refs.get(key, [])
        if len(names) <= len(before):
            continue
        added = Counter(names) - Counter(before)
        name = next(iter(added))
        label = json.dumps(name, ensure_ascii=False)
        matches = [site for site, index in peers.items() if key in index["items"]]
        if len(names) > 1:
            local = next(iter((Counter(names) - Counter([name])).elements()))
            matches.append("本庫 " + json.dumps(local, ensure_ascii=False))
        if matches:
            errors.append(f"{label} 新增重複資源，{current.items[key]} bytes，SHA-256 {key}，"
                          + "、".join(matches) + " 已有相同內容，請共用既有檔案。")
            continue
        if key in current.skipped:
            warnings.append(f"{label} 無法建立視覺指紋，內容已比對，解析度版本需人工覆核。")
        if key not in current.visual:
            continue
        v = current.visual[key]
        for src, records in [("本庫", current.visual)] + [(s, i["visual"]) for s, i in peers.items()]:
            match = next((d for d, u in records.items() if key != d and _similar(v, u)), None)
            if match:
                u = records[match]
                source = (json.dumps(current.refs[match][0], ensure_ascii=False)
                          if records is current.visual else src + " " + match)
                warnings.append(f"{label} ({v[0]}×{v[1]}) 與 {source} ({u[0]}×{u[1]})"
                                " 畫面相近，請核對解析度、用途、語言和版本。")
                break
    return errors, warnings
