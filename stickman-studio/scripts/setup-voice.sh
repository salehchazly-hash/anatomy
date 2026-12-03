#!/usr/bin/env bash
# Installs the free, offline Kokoro voices (needs Python 3.10–3.12; 3.13 can't build it yet).
# The model (~330 MB) downloads from huggingface.co on first use.
set -euo pipefail
SUDO=$([ "$(id -u)" = 0 ] || echo sudo)
if ! command -v espeak-ng >/dev/null; then
  if command -v apt-get >/dev/null; then $SUDO apt-get update -qq && $SUDO apt-get install -y -qq espeak-ng
  else brew install espeak-ng; fi
fi
if python3 -c 'import sys; exit(not (3,10) <= sys.version_info[:2] <= (3,12))'; then
  python3 -m pip install --user kokoro soundfile
else
  command -v uv >/dev/null || python3 -m pip install --user uv
  uv venv -p 3.12 "$HOME/.kokoro-venv" && VIRTUAL_ENV="$HOME/.kokoro-venv" uv pip install kokoro soundfile
  echo "Add to your shell profile:  export PATH=\"$HOME/.kokoro-venv/bin:\$PATH\""
fi
python3 -c "import kokoro" 2>/dev/null || "$HOME/.kokoro-venv/bin/python" -c "import kokoro" && echo "Kokoro ready."
