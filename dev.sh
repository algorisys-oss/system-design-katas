#!/usr/bin/env bash
#
# dev.sh — convenience entry point at the repo root.
#
# Delegates to scripts/dev.sh, which starts the backend (Go + Fiber) and
# frontend (Vite) together in dev mode. Ctrl-C stops both.
#
#   ./dev.sh
#
# See scripts/dev.sh for env overrides (PORT, FRONTEND_PORT, CONTENT_DIR).
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
exec "$ROOT/scripts/dev.sh" "$@"
