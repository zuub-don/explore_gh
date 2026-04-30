#!/usr/bin/env bash
# Pick N random suspects from a run's trending dump and stage them for
# op-recon. op-recon is the unit of investigation in this project — it
# orchestrates kraken/hunter/ariadne/entropyx/vajra internally, so we
# emit one target per line and let op-recon decide what runs.
#
# This script does NOT itself invoke op-recon (it's an agent skill, not a
# CLI). It produces:
#   runs/<ts>/targets.jsonl             (one target per line)
#   runs/<ts>/hunts/<owner>__<repo>/    (empty dir, ready for op-recon output)
# and appends each target to journals/targets.jsonl.
#
# Usage:
#   scripts/hunt.sh                # uses latest run
#   scripts/hunt.sh runs/<ts>      # uses given run
#   N=5 scripts/hunt.sh            # pick 5 instead of 3

set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
RUN="${1:-}"
N="${N:-3}"

if [[ -z "$RUN" ]]; then
  RUN="$(ls -1d "$ROOT"/runs/*/ 2>/dev/null | sort | tail -1 | sed 's|/$||')"
fi
[[ -z "$RUN" || ! -d "$RUN" ]] && { echo "no run found; run scripts/explore_dump.sh first" >&2; exit 1; }

REPOS_JSON="$RUN/trending_repos.json"
[[ -f "$REPOS_JSON" ]] || { echo "missing $REPOS_JSON" >&2; exit 1; }

RUN_ID="$(basename "$RUN")"
echo "[hunt] run=$RUN_ID picking N=$N" >&2

# Random sample N items from the repo list.
jq -c --argjson n "$N" '
  .items
  | map(. + {_r: (now|tostring) + (.full_name|tostring)})
  | sort_by(._r)[0:$n]
  | .[]
  | del(._r)
' "$REPOS_JSON" > "$RUN/_picked.jsonl"

: > "$RUN/targets.jsonl"
while IFS= read -r line; do
  full=$(echo "$line" | jq -r .full_name)
  owner=$(echo "$line" | jq -r .owner.login)
  repo=$(echo "$line" | jq -r '.full_name | split("/")[1]')
  slug="${owner}__${repo}"
  hunt_dir="$RUN/hunts/$slug"
  mkdir -p "$hunt_dir"

  # Cheap pre-hunt signals to put in front of op-recon — not a plan, just
  # context so the verdict has something to reconcile against.
  signals=$(echo "$line" | jq -c '{
    young_account: ((.created_at | fromdateiso8601) > (now - 30*24*3600)),
    single_burst: (.stargazers_count > 500 and (.created_at | fromdateiso8601) > (now - 14*24*3600)),
    is_org: (.owner.type == "Organization"),
    no_language: (.language == null),
    archived: .archived,
    fork: .fork
  }')

  jq -n \
    --arg run_id "$RUN_ID" \
    --argjson repo "$line" \
    --argjson signals "$signals" \
    --arg hunt_dir "$hunt_dir" \
    '{run_id: $run_id,
      root_signal: $repo.full_name,
      root_type: "repo",
      target: $repo.full_name,
      owner: $repo.owner.login,
      repo: ($repo.full_name | split("/")[1]),
      stars: $repo.stargazers_count,
      created_at: $repo.created_at,
      language: $repo.language,
      pre_signals: $signals,
      handoff: "op-recon",
      hunt_dir: $hunt_dir,
      picked_at: (now | todate)}' \
    | jq -c . \
    | tee -a "$RUN/targets.jsonl" >> "$ROOT/journals/targets.jsonl"

  echo "[hunt] picked $full -> $hunt_dir" >&2
done < "$RUN/_picked.jsonl"
rm -f "$RUN/_picked.jsonl"

echo "[hunt] wrote $RUN/targets.jsonl" >&2
echo "$RUN/targets.jsonl"
