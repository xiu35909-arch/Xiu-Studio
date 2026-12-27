#!/usr/bin/env sh
set -eu
service=/opt/services/shortfilm-agent
if [ ! -f /data/service.json ] || [ ! -f "$service/frontend/.next/BUILD_ID" ] || [ ! -x "$service/backend/.venv/bin/python" ]; then
  python -c 'from setup_studio import prepare, Path; import sys; prepare(Path(sys.argv[1]))' "$service"
fi
exec python studio.py --container --port 8859 --no-open
