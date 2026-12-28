"""Scan the assembled site twice, using only public, digest-only inventories from peers."""

import zipfile
import argparse, concurrent.futures, hashlib, json, os, re, subprocess, tempfile
from pathlib import Path
from urllib.parse import unquote, urlsplit
from links import HOSTS, INDEX, key
from scan import graph

HERE = Path(__file__).resolve().parent


def pack(host, targets, edges):
    # Never publish source paths, query strings or QR content.
    return dict(
        version=1,
        host=host,
        files=sorted(targets),
        links=sorted(
            {
                key(dest)
                for dest in edges
                if not dest.startswith((host + "/", "https://"))
            }
        ),
    )


def validate(doc, host):
    if (
        doc.get("version") != 1
        or doc.get("host") != host
        or key(host + "/") not in doc["files"]
    ):
        raise ValueError("Invalid inventory for " + host)
    if any(not re.fullmatch("[0-9a-f]{64}", x) for x in doc["files"] + doc["links"]):
        raise ValueError("Bad digest in " + host)
    return doc


def faults(host, targets, edges, maps, legacy):
    previous = set(maps[host]["files"])
    all_paths = set(targets)
    removed = previous - targets
    for name, doc in maps.items():
        if name == host:
            continue
        all_paths.update(doc["files"])
        for missing in removed.intersection(doc["links"]):
            yield "still referenced by " + name + " / destination SHA-256 " + missing
    for dest, origins in edges.items():
        digest = key(dest)
        if digest in all_paths:
            continue
        for origin in origins:
            if digest in removed or key(origin + "\0" + dest) not in legacy:
                yield f"{origin} -> {dest[:250]}"


def download(url, output):
    subprocess.run(
        [
            "curl",
            "--proto",
            "=https",
            "--proto-redir",
            "=https",
            "--retry",
            "3",
            "--max-time",
            "180",
            "--connect-timeout",
            "15",
            "-fsSL",
            "-o",
            str(output),
            url,
        ],
        check=True,
    )


def digest_file(path):
    with path.open("rb") as f:
        return hashlib.file_digest(f, "sha256").hexdigest()


def release_assets(temp):
    assets = set()
    for page in range(1, 101):
        dest = temp / "catalog"
        download(
            "https://api.github.com/repos/537SONIC/SONIC-downloads/releases?per_page=100&page="
            + str(page),
            dest,
        )
        batch = json.loads(dest.read_bytes())
        for release in batch:
            assets.update(
                a["browser_download_url"]
                for a in release["assets"]
                if a["state"] == "uploaded"
            )
        if len(batch) < 100:
            break
    if not assets:
        raise ValueError("Empty release catalog")
    return assets


def download_index(site, cache):
    items = json.loads((site / "share/downloads/downloads.json").read_text())[
        "downloads"
    ]
    if not items or len({x["id"] for x in items}) != len(items):
        raise ValueError("Invalid download IDs")

    def fetch(x):
        url = x["assetUrl"]
        name = x["assetName"]
        sha = x["sha256"]
        if not (
            re.fullmatch(
                r"https://github\.com/537SONIC/SONIC-downloads/releases/download/[^/?#]+/[^/?#]+",
                url,
            )
            and unquote(urlsplit(url).path.split("/")[-1]) == name
            and re.fullmatch("[0-9a-f]{64}", sha)
            and x["status"] == "public"
            and int(x["bytes"]) > 0
        ):
            raise ValueError("Invalid download information: " + x["id"])
        ext = Path(name).suffix.lower()
        # Only publicly indexed downloads from the designated repository may be fetched.
        path = cache / (key(url) + ext)
        if not path.exists():
            download(url, path)
        if path.stat().st_size != x["bytes"] or digest_file(path) != sha:
            raise ValueError("Download mismatch: " + x["id"])

    unique = {}
    for x in items:
        if x["assetUrl"] in unique and any(
            x[k] != unique[x["assetUrl"]][k]
            for k in ["bytes", "sha256", "assetName", "status"]
        ):
            raise ValueError("Conflicting download metadata")
        unique[x["assetUrl"]] = x
    with concurrent.futures.ThreadPoolExecutor(5) as pool:
        list(pool.map(fetch, unique.values()))
    catalog = site / "share/branch-ai-agent-course/course-manifest-v09.json"
    if catalog.is_file():
        for row in json.loads(catalog.read_text())["downloadCatalog"]:
            if "archiveMember" in row:
                url = row["path"]
                if url not in unique:
                    raise ValueError("Unindexed course archive")
                with zipfile.ZipFile(cache / (key(url) + ".zip")) as archive:
                    if not archive.read(row["archiveMember"]):
                        raise ValueError("Empty course material")
    return len(items)


def inventories(temp):
    result = {}
    for i, name in enumerate(HOSTS):
        path = temp / str(i)
        url = "https://" + name + "/" + INDEX
        status = subprocess.check_output(
            [
                "curl",
                "--retry",
                "3",
                "--max-time",
                "60",
                "-sS",
                "-o",
                str(path),
                "-w",
                "%{http_code}",
                url,
            ]
        ).decode()
        if status == "404" and os.environ.get("GITHUB_SHA") and initial():
            # Only the initial rollout may read the pre-installation inventory.
            path = HERE / "initial" / str(i)
        elif status != "200":
            raise ValueError(f"{name} inventory: HTTP {status}")
        result[name] = validate(json.loads(path.read_bytes()), name)
    return result


def initial():
    base = json.loads(Path(os.environ["GITHUB_EVENT_PATH"]).read_text())
    sha = base.get("before") or base.get("pull_request", {}).get("base", {}).get(
        "sha", ""
    )
    if not re.fullmatch("[0-9a-f]{40}", sha):
        return False
    return sha == (HERE / "initial" / "base").read_text().strip()


def check(site, out):
    host = (HERE / "host").read_text().strip()
    legacy = set((HERE / "previous-unresolved").read_text().splitlines())
    out.mkdir(exist_ok=True, parents=True)
    with tempfile.TemporaryDirectory() as tmp:
        temp = Path(tmp)
        cache = temp / "release"
        cache.mkdir()
        failed = False
        last = None
        for number in (1, 2):
            report = {"round": number, "site": host, "failures": []}
            try:
                peers = inventories(temp)
                if host == HOSTS[0]:
                    report["downloads"] = download_index(site, cache)
                counts, targets, edges, errors = graph(host, site, cache)
                urls = {x for x in edges if x.startswith("https://")}
                if urls:
                    missing = urls - release_assets(temp)
                    report["release_urls"] = len(urls)
                    report["failures"].extend(
                        "Release asset unavailable: " + url for url in sorted(missing)
                    )
                    for url in urls:
                        del edges[url]
                current = pack(host, targets, edges)
                report.update(
                    counts=counts,
                    destinations=len(edges),
                    previous_unresolved=len(legacy),
                )
                issues = list(faults(host, targets, edges, peers, legacy))
                report["failures"].extend(issues + errors)
                if number == 2 and current != last:
                    report["failures"].append("Unstable scan")
                last = current
            except Exception as error:
                report["failures"].append(str(error)[:300])
            (out / f"round-{number}.json").write_text(
                json.dumps(report, ensure_ascii=False, indent=2)
            )
            print(
                "Round",
                number,
                report.get("counts"),
                len(report["failures"]),
                "issues",
                flush=True,
            )
            if report["failures"]:
                failed = True
                for issue in report["failures"][:15]:
                    print("Issue:", json.dumps(issue, ensure_ascii=False))
        if failed:
            raise SystemExit("Not publishing. Inspect both reports.")
        (site / INDEX).write_text(json.dumps(last, separators=(",", ":")) + "\n")


if __name__ == "__main__":
    cli = argparse.ArgumentParser()
    cli.add_argument("site", type=Path)
    cli.add_argument("report", type=Path)
    args = cli.parse_args()
    check(args.site.resolve(), args.report)
