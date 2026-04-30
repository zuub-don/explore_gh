#!/usr/bin/env bash
# Single entry point for a fresh hunt cycle.
#
# Always dumps a brand-new trending snapshot (own runs/<ts>/ folder) and
# then picks fresh targets from that snapshot. Never re-picks from a
# stale dump — the design rule is one dump per hunt.
#
# Env knobs are forwarded:
#   WINDOW_DAYS=7 TOP_N=30 LANG_FILTER="" N=3 ./scripts/run.sh

set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"

RUN_DIR="$("$ROOT/scripts/explore_dump.sh")"
"$ROOT/scripts/hunt.sh" "$RUN_DIR" >/dev/null
"$ROOT/scripts/build_dashboard.sh" >/dev/null

echo "[run] fresh hunt staged at $RUN_DIR" >&2
echo "$RUN_DIR"
