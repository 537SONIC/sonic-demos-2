#!/usr/bin/env bash
set -euo pipefail
if ! command -v ffmpeg >/dev/null || ! command -v ffprobe >/dev/null; then
  sudo apt-get update -qq
  sudo apt-get install -y --no-install-recommends ffmpeg
fi
python3 -m venv "$RUNNER_TEMP/arcade-env"
source "$RUNNER_TEMP/arcade-env/bin/activate"
python3 -m pip install --disable-pip-version-check 'Pillow>=11.3,<14'
bash .github/arcade/check.sh
