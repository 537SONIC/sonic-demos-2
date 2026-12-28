"""Runtime destinations whose base or container differs from the source file."""

import json
import re
from urllib.parse import urljoin, urlsplit
from links import canonical, HOSTS


def expand(host, path, text):
    if (
        host == HOSTS[0]
        and path == "share/hualien1913-ai-apprentice-20260618/index.html"
    ):
        data, _ = json.JSONDecoder().raw_decode(
            text.split("window.HANDOUT_DATA = ", 1)[1]
        )
        images = [page["image"] for page in data["pages"] if "image" in page]
        if len(images) < 25 or len(data["catalog"]) < 5:
            raise ValueError("Incomplete Hualien handout")
        for item in images + [row[1] for row in data["catalog"]]:
            url = urlsplit(urljoin("https://" + host + "/" + path, item))
            if url.hostname not in HOSTS:
                raise ValueError("Unexpected handout host")
            yield canonical(url.hostname, url.path)
    if host == HOSTS[0] and path == "share/sonicast/data.js":
        roots = dict(re.findall(r'const (VIDEO\d*) = "([^"]+)"', text))
        for prefix, name in re.findall(r'src:\s*(VIDEO\d*)\s*\+\s*"([^"]+)"', text):
            url = urlsplit(urljoin(roots[prefix], name))
            yield canonical(url.hostname, url.path)
    if host == HOSTS[3] and path == "thinkers100-20261228/game.js":
        for name in re.findall(
            r'"(assets/(?:characters/[^/"]+/(?:atlas|portrait)|stages/[^/"]+/stage)\.png)"',
            text,
        ):
            yield canonical(HOSTS[0], "/share/thinkers100/play/" + name)
    if host == HOSTS[2] and path == "shared/taiwan-rider-v1.js":
        roots = re.findall(r"'(https://[^']+/assets/)'", text)
        for name, index in re.findall(r"\['([^']+)', (\d+)\]", text):
            url = urlsplit(urljoin(roots[int(index)], name))
            yield canonical(url.hostname, url.path)
    if host == HOSTS[2] and path == "yzu-plein-air-20261225/index.html":
        folder = "/components/sonic-voxel-campus-hero/v9/data/"
        yield canonical(HOSTS[0], folder + "shared-textures.bin")
        for model in ("master", "lite"):
            for suffix in ("textures", "terrain", "center"):
                yield canonical(HOSTS[0], folder + model + "-" + suffix + ".bin")
            yield canonical(host, "/yzu-plein-air-20261225" + folder + model + ".json")

    if (
        host == HOSTS[0]
        and path == "share/fengchia-judgment-class-world-20261205/index.html"
    ):
        for name in ("wizard_blueprint", "public_inspiration_pool"):
            yield canonical(host, path.rsplit("/", 1)[0] + "/data/" + name + ".json")
    if host == HOSTS[0] and path == "share/taiwan-rider-20261121/v2/index.html":
        # Standard mode must work even if the high quality bundle fails.
        for file in ("src/main.js", "vendor/three.module.min.js"):
            yield canonical(host, path.rsplit("/", 1)[0] + "/bus-20261214/" + file)
