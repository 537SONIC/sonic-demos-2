"""Render the reviewed public Markdown. Never read private project files."""
import argparse
from pathlib import Path
import hashlib
import html
import json
import re

ROOT = Path(__file__).resolve().parents[2]
CFG = ROOT / ".github/arcade"


def render(raw):
    sections = []
    for line in raw.decode().splitlines():
        if not line:
            continue
        t = html.escape(line)
        if t.startswith("# "):
            sections.append("<h1>" + t[2:] + "</h1>")
        elif t.startswith("## "):
            if "<ul>" in sections:
                sections.append("</ul></section>")
            sections.extend(["<section><h2>" + t[3:] + "</h2>", "<ul>"])
        elif t.startswith("- "):
            sections.append("<li>" + t[2:] + "</li>")
        else:
            sections.append("<p>" + re.sub(r"\*\*(.+?)\*\*",r"<strong>\1</strong>",t) + "</p>")
    return ("""<!doctype html>
<html lang="zh-Hant"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>上架與改版規範 · 537 PLAY</title>
<style>
*{box-sizing:border-box}body{margin:auto;max-width:54rem;padding:0 5% 4rem;background:#faf8f1;color:#202839;font:1.05rem/1.85 system-ui,sans-serif;overflow-wrap:anywhere}
nav{display:flex;justify-content:space-between;align-items:center;padding:1.4rem 0;border-bottom:4px solid #ef622d}
a{color:#95330b;text-underline-offset:.3em}nav b{font:bold italic 1.35rem system-ui}
h1{font-size:clamp(1.6rem,5vw,2.5rem);line-height:1.3;margin:2.4rem 0 .65rem}h1+p{margin:0 0 1.5rem;color:#50596b;font-size:.95rem}
section{padding:1.25rem clamp(1rem,3vw,2rem);background:white;margin-top:1.4rem;border-radius:1rem;border:1px solid #e3dfd4}
h2{font-size:1.3rem;line-height:1.5;margin:0;color:#212c46}ul{padding-left:1.3rem;margin-bottom:.35rem}li{margin:.7rem 0}li::marker{color:#d4501e}
</style>
<nav><a href="../"><b>537 PLAY</b></a><a href="policy.md">讀取 Markdown</a></nav>
<main>
""" + "\n".join(sections) + "\n</ul></section></main></html>\n").encode()


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("approved", type=Path, help="reviewed public policy.md only")
    ap.add_argument("sha256")
    args = ap.parse_args()
    text = args.approved.read_bytes()
    sha = hashlib.sha256(text).hexdigest()
    match = re.search(r"^公開版 (\d+\.\d+\.\d+) ·", text.decode(), re.M)
    if sha != args.sha256 or not match or re.search(r"https?://|file:|@|github_pat_|[A-Z]:\\", text.decode(),re.I):
        raise SystemExit("請核對已審閱的公開版內容與指定摘要")
    path = CFG / "projects.json"
    cfg = json.loads(path.read_bytes())
    cfg.update(policy=match[1],policy_sha256=sha)
    (CFG / "POLICY.md").write_bytes(text)
    path.write_bytes((json.dumps(cfg,ensure_ascii=False,indent=2)+"\n").encode())
    if cfg["site"] == "main":
        dest = ROOT / "arcade/publishing"
        dest.mkdir(exist_ok=True)
        (dest / "policy.md").write_bytes(text)
        (dest / "index.html").write_bytes(render(text))


if __name__ == "__main__":
    main()
