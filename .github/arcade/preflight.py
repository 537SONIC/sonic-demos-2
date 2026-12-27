"""Check staged changes or a commit against the actual previous revision."""
import argparse
import hashlib
import json
import os
from pathlib import Path, PurePosixPath
import re
import subprocess
import sys
import time
import urllib.request
from collections import defaultdict

import asset_index

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
CFG = ".github/arcade/"
INDEX = "arcade-assets.json"
PUBLIC = "https://537sonic.cc/arcade/publishing/"
SITES = {key: "https://" + (key + "." if key != "main" else "") + "537sonic.cc/"
         for key in ("main", "demo", "demo2", "demo3")}
CATEGORIES = {"game", "program", "classroom", "material", "platform"}
TYPES = {"game", "adapter", "entry", "asset", "archive", "collection"}
CODE = {".html", ".htm", ".mjs", ".js", ".jsx", ".tsx", ".ts", ".wasm", ".json"}
MEDIA = {".webm", ".m4v", ".mp4", ".mov", ".m3u8"}
PRIVATE = re.compile(r"(?:drive|docs)\.google\.com/|[A-Z]:[\\/]Users[\\/]|github_pat_|gh[pousr]_[A-Za-z0-9]{32}", re.I)


def git(*args):
    return subprocess.check_output(["git", "-C", str(ROOT), *args])


def commit(value):
    if not re.fullmatch(r"[a-f0-9]{40}|HEAD(?:\^)?|origin/main", value):
        raise ValueError("不正確的基準版本")
    return git("rev-parse", "--verify", value + "^{commit}").decode().strip()


def snapshot(rev):
    raw = git("ls-files", "--stage", "-z") if rev == "INDEX" else git("ls-tree", "-rz", rev)
    objects = {}
    for record in raw.split(b"\0"):
        if not record:
            continue
        head, path = record.split(b"\t", 1)
        mode, a, b = head.split()
        if rev == "INDEX" and b != b"0":
            raise ValueError("請先解決 Git 合併衝突")
        if mode.startswith(b"100"):
            objects[path.decode()] = (a if rev == "INDEX" else b).decode()
    return objects


def reader(tree):
    return lambda p: git("cat-file", "blob", tree[p]) if p in tree else None


def digest(tree, prefix):
    h = hashlib.sha256()
    for name, oid in sorted(tree.items()):
        if not within(name, prefix) or ignored(name):
            continue
        h.update((name + "\0" + oid + "\n").encode())
    return h.hexdigest()


def within(path, area):
    return path == area or path.startswith(area + "/")


def ignored(p):
    return (p.startswith((".github/", ".githooks/", "arcade/publishing/", "qa/", "tests/"))
            or p == INDEX or p.lower().endswith((".md", ".rst")))


def get_json(get, name):
    content = get(name)
    if content is None:
        raise ValueError("缺少 " + name)
    return json.loads(content)


def get_remote(url):
    # URLs are selected by this program, never supplied by a release record.
    for attempt in range(3):
        try:
            req = urllib.request.Request(url, headers={"Cache-Control": "no-cache"})
            with urllib.request.urlopen(req, timeout=25) as r:
                if r.url.split("?")[0] != url.split("?")[0]:
                    raise ValueError("來源發生轉址")
                data = r.read(16 * 1024 * 1024 + 1)
                if not data or len(data) > 16 * 1024 * 1024:
                    raise ValueError("清單大小異常")
                return data
        except OSError:
            if attempt == 2:
                raise ValueError("無法確認 " + url + "，請稍後重試")
            time.sleep(2 ** attempt)


def validate_routes(routes, tree, get):
    errors = []
    paths = set()
    for item in routes:
        p = item["path"]
        if (not p or str(PurePosixPath(p)) != p or p.startswith(("/", "."))
                or ".." in p.split("/") or p in paths or item["kind"] not in TYPES):
            errors.append("登錄路徑或類型不正確 " + p)
        paths.add(p)
        single = p in tree
        if not single and not any(within(f, p) and not ignored(f) for f in tree):
            errors.append("原始目錄或檔案已消失 " + p)
        name = "AGENTS.md" if single else p + "/AGENTS.md"
        data = (get(name) or b"").decode()
        if PUBLIC not in data or (single and p not in data) or item["slug"] not in data:
            errors.append("缺少原作的有效指向文件 " + name + " / " + p)
        if PRIVATE.search(data) and not single:
            errors.append("指向文件含私人連結或憑證 " + name)
    return errors


def changes(tree, old, routes):
    affected = defaultdict(list)
    for name in set(tree) | set(old):
        if ignored(name) or old.get(name) == tree.get(name):
            continue
        suffix = PurePosixPath(name).suffix.lower()
        matched = max((p for p in routes if within(name, p)), key=len, default=None)
        if matched:
            if suffix in CODE | MEDIA or name == matched:
                affected[matched].append(name)
        elif name in tree and (suffix in MEDIA or
                (name not in old and suffix in {".html", ".htm", ".wasm"}
                 and not name.startswith("share/blog/"))):
            # A new standalone page must get a placement decision, even when
            # it will only be used as teaching material.
            affected[name].append(name)
    return affected


def review(area, rec, tree, routes, version):
    if not isinstance(rec, dict):
        return ["缺本次上架判定 " + area]
    errors = []
    category = rec.get("category")
    route = routes.get(area)
    for k in ("version", "reason", "works", "tests", "source"):
        if not isinstance(rec.get(k), str) or rec[k].strip().lower() in ("", "todo", "tbd", "待補", "待確認", "..."):
            errors.append("未填 " + k)
    if category not in CATEGORIES:
        errors.append("收錄分類無效")
    if rec.get("policy") != version or rec.get("digest") != digest(tree, area):
        errors.append("規範版號或原作摘要已變更，請重新驗收")
    if category == "game" and not route:
        errors.append("新遊戲請先加入 projects.json 並建立 AGENTS.md")
    if route and route.get("restricted") and category not in ("classroom", "material"):
        errors.append("課堂項目不可轉入公開清單")
    if route and route["kind"] in ("game", "adapter") and category not in ("game", "classroom"):
        errors.append("遊戲原作需完成遊戲驗收")
    if category in ("classroom", "material") and any(rec.get(k) != "excluded" for k in ("arcade", "tv", "deck")):
        errors.append("非公開項目須排除於公開平台")
    for field in ("arcade", "deck", "tv"):
        if rec.get(field) not in ("listed", "unchanged", "excluded"):
            errors.append("尚未決定 " + field)
    if category == "game":
        if rec.get("arcade") == "excluded":
            errors.append("未記錄遊戲入口")
        if not all(rec.get(k) is True for k in ("ready", "demo", "takeover", "versions", "cover")):
            errors.append("缺就緒、DEMO、接手、版本或封面驗收")
    if category == "program":
        if rec.get("tv") == "excluded" or not all(rec.get(k) is True for k in ("duration", "resume", "cover")):
            errors.append("缺節目排程、片長、續播或封面驗收")
    if PRIVATE.search(json.dumps(rec, ensure_ascii=False)):
        errors.append("不得放入私人連結或憑證")
    return [area + "｜" + e for e in errors]


def validate(tree, old, get, before, config):
    errors = []
    route_list = config["projects"]
    routes = {r["path"]: r for r in route_list}
    version = config["policy"]
    site = config["site"]
    guide = get(CFG + "POLICY.md") or b""
    if hashlib.sha256(guide).hexdigest() != config["policy_sha256"] or version not in guide.decode():
        errors.append("上架規範與版本不一致")
    if PRIVATE.search(guide.decode()) or PUBLIC not in (get("AGENTS.md") or b"").decode():
        errors.append("請檢查根目錄指向與公開規範")
    if site == "main":
        if guide != get("arcade/publishing/policy.md"):
            errors.append("主站公開規範與開發版不同")
        import publish_policy
        if publish_policy.render(guide) != get("arcade/publishing/index.html"):
            errors.append("網頁與公開規範不同，請重新產生網頁")
        import catalog_check
        errors.extend(catalog_check.validate(get, before, set(tree), {r["slug"] for r in route_list if r.get("restricted")}))
    else:
        if (get("CNAME") or b"").decode().strip() != SITES[site].split("/")[2] or ".nojekyll" not in tree:
            errors.append("請保留 CNAME 與 .nojekyll")
    errors.extend(validate_routes(route_list, tree, get))
    previous = before(CFG + "projects.json")
    for prev in (json.loads(previous)["projects"] if previous else []):
        now = routes.get(prev["path"])
        if not now or now["slug"] != prev["slug"] or prev.get("restricted") and not now.get("restricted"):
            errors.append("請保留舊版位置及課堂限制 " + prev["path"])
    reviews = get_json(get, CFG + "releases.json")
    for area in sorted(changes(tree, old, routes)):
        errors.extend(review(area, reviews.get(area), tree, routes, version))
    return errors


def resolve_base(user_base, staged):
    if user_base:
        return commit(user_base)
    if staged:
        return commit("HEAD")
    event_path = os.environ.get("GITHUB_EVENT_PATH")
    if event_path:
        event = json.loads(Path(event_path).read_text())
        v = event.get("before") or event.get("pull_request", {}).get("base", {}).get("sha")
        if v and v != "0" * 40:
            return commit(v)
        if os.environ.get("GITHUB_EVENT_NAME") == "push" and os.environ.get("GITHUB_REF") != "refs/heads/main":
            return commit("origin/main")
    return commit("HEAD^")


def check_index(current, published):
    asset_index.verify(published)
    if current.items != published["items"]:
        raise ValueError("資源指紋清單過期。請重新執行 --prepare 並加入 arcade-assets.json")
    # Image decoders differ slightly across systems. Require comparable
    # dimensions and a fingerprint, not identical decoded pixels.
    for k, new in current.visual.items():
        previous = published["visual"].get(k)
        if not previous or new[:2] != previous[:2]:
            raise ValueError("缺少正確的影像或影片尺寸與指紋 " + k)


def peers_for(site, folder):
    result = {}
    for key, host in SITES.items():
        if key == site:
            continue
        raw = (folder / (key + ".fp.json")).read_bytes() if folder else get_remote(host + INDEX)
        value = json.loads(raw)
        asset_index.verify(value)
        if not value["items"]:
            raise ValueError("共用清單空白 " + key)
        result[key] = value
    return result


def check_size(current, previous, site):
    hashes = sorted(set(current.values()) | set(previous.values()))
    sizes = subprocess.check_output(["git","-C",str(ROOT),"cat-file","--batch-check=%(objectsize)"],
                                   input=("\n".join(hashes)+"\n").encode())
    lookup = dict(zip(hashes, map(int, sizes.splitlines())))
    current_size = sum(lookup[v] for v in current.values())
    print("本版 Git 檔案", len(current), "合計", current_size, "bytes")
    errors = []
    for p, v in current.items():
        if previous.get(p) != v and lookup[v] >= 100_000_000:
            errors.append("單檔達 100 MB " + p)
    if site != "main":
        if current_size >= 1024**3:
            errors.append("Demo 站已達 1 GiB")
        elif current_size >= 1_000_000_000:
            print("警告：站點已超過 1,000 MB，既有作品保留，請勿再加入大型素材。")
            if sum(lookup[v] for p,v in current.items() if not ignored(p)) > sum(
                    lookup[v] for p,v in previous.items() if not ignored(p)):
                errors.append("既有超過 1,000 MB 的站點不可再增加內容容量")
        if site == "demo3" and current_size >= 800*1024**2:
            print("警告：Demo3 已達 800 MiB，請準備下一個存放位置。")
    return errors


def run():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--staged", action="store_true", help="check Git index instead of HEAD")
    ap.add_argument("--base", help="last accepted commit")
    ap.add_argument("--prepare", action="store_true", help="generate staged fingerprints and print digests")
    ap.add_argument("--peer-dir", type=Path, help="verified local snapshots, pre-publication only")
    ap.add_argument("--find", help="resolve a public SHA-256 against the local repository")
    args = ap.parse_args()
    if args.find:
        if not re.fullmatch("[a-f0-9]{64}", args.find):
            raise ValueError("請指定完整的 SHA-256")
        index = asset_index.scan(ROOT, "INDEX" if args.staged else "HEAD", visual=False)
        for name in index.refs.get(args.find, []):
            print(json.dumps(name,ensure_ascii=False))
        return 0 if args.find in index.refs else 1
    if os.getenv("GITHUB_ACTIONS") and (args.peer_dir or args.prepare):
        raise ValueError("Actions 必須驗證已提交的版本及公開來源")
    staged = args.staged or args.prepare
    rev = "INDEX" if staged else "HEAD"
    base = resolve_base(args.base, staged)
    tree, old = snapshot(rev), snapshot(base)
    get, before = reader(tree), reader(old)
    config = get_json(get, CFG + "projects.json")
    site = config["site"]
    if site not in SITES:
        raise ValueError("未知站點")
    repo = os.getenv("GITHUB_REPOSITORY", "").split("/")[-1].lower()
    if os.getenv("GITHUB_ACTIONS") and repo != {"main":"537sonic.cc","demo":"sonic-demos","demo2":"sonic-demos-2","demo3":"sonic-demos-3"}[site]:
        raise ValueError("站點設定錯誤")
    print("站點", site, "基準", base, "規範", config["policy"], flush=True)
    affected = changes(tree, old, {t["path"] for t in config["projects"]})
    for area in sorted(affected):
        print("請核對", json.dumps(area,ensure_ascii=False), digest(tree, area))
    previous_index = json.loads(before(INDEX) or b"{}")
    if previous_index:
        asset_index.verify(previous_index)
    current = asset_index.scan(ROOT, rev, known=previous_index.get("visual"))
    if args.prepare:
        target = ROOT / INDEX
        if target.is_symlink():
            raise ValueError("資源清單不可是符號連結")
        target.write_bytes((json.dumps(current.public(),sort_keys=True,separators=(",",":"))+"\n").encode())
        print("已產生", INDEX, "，未提交。請填寫變更紀錄、git add 並執行 --staged。")
        return 0
    errors = validate(tree, old, get, before, config)
    errors += check_size(tree, old, site)
    if site == "main" and os.getenv("GITHUB_ACTIONS") and not staged:
        # Build from verified Git contents even for non-game updates. Only
        # replace the public artifact in this ephemeral Pages build directory.
        dest = ROOT / INDEX
        if dest.is_symlink():
            raise ValueError("資源清單不可是符號連結")
        dest.write_bytes((json.dumps(current.public(),sort_keys=True,separators=(",",":"))+"\n").encode())
    else:
        check_index(current, get_json(get, INDEX))
    baseline = asset_index.scan(ROOT, base, visual=False)
    added = sum(1 for k, refs in current.refs.items() if len(refs)>len(baseline.refs.get(k, [])))
    # New payloads always require the three external indexes. On the initial
    # metadata-only installation these endpoints may not yet be live.
    initial = before(CFG + "projects.json") is None
    peers = {} if initial and not added and not args.peer_dir else peers_for(site, args.peer_dir)
    if site != "main" and not args.peer_dir and (not initial or added):
        if get_remote(PUBLIC + "policy.md") != get(CFG + "POLICY.md"):
            errors.append("公開版規範已更新，請同步主站版本")
    errs, warnings = asset_index.check(current, baseline, peers)
    errors += errs
    print("內容指紋",len(current.items),"視覺指紋",len(current.visual),"新增",added,
          "跨站比對",sorted(peers) if peers else "僅首次安裝且未新增素材")
    for w in warnings:
        print("需人工確認",w)
    for error in errors:
        print("未通過",error,file=sys.stderr)
    return int(bool(errors))


if __name__ == "__main__":
    try:
        sys.exit(run())
    except (ValueError, KeyError, TypeError, OSError, subprocess.CalledProcessError) as exc:
        sys.exit(f"上架檢查未完成：{exc}")
