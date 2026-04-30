#!/usr/bin/env bash
# Regenerates web/index.json — the manifest the dashboard reads.
#
# Aggregates runs/ + journals/ into a single JSON the page can fetch.
# Called from scripts/run.sh after each hunt; safe to run standalone.

set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
WEB="$ROOT/web"
mkdir -p "$WEB"

# Per-run summary: meta + targets + per-target findings
runs_json='[]'
for run_dir in $(ls -1d "$ROOT"/runs/*/ 2>/dev/null | sort); do
  rid="$(basename "$run_dir")"
  meta="$run_dir/meta.json"
  [[ -f "$meta" ]] || continue

  targets_jsonl="$run_dir/targets.jsonl"
  targets='[]'
  [[ -f "$targets_jsonl" && -s "$targets_jsonl" ]] && \
    targets="$(jq -s '.' "$targets_jsonl")"

  # Findings filtered to this run
  findings='[]'
  if [[ -f "$ROOT/journals/findings.jsonl" ]]; then
    findings="$(jq -s --arg rid "$rid" '[.[] | select(.run_id == $rid)]' "$ROOT/journals/findings.jsonl")"
  fi

  # Per-target enrichment: attach finding + verdict_md_path + raw evidence pointers
  enriched_targets="$(jq -n \
    --argjson targets "$targets" \
    --argjson findings "$findings" \
    --arg run_dir_rel "runs/$rid" \
    '$targets | map(. as $t |
      ($findings | map(select(.target == $t.target)) | first) as $f |
      $t + {
        finding: $f,
        verdict_md_path: ($run_dir_rel + "/hunts/" + ($t.target | gsub("/"; "__")) + "/verdict.md"),
        raw_dir: ($run_dir_rel + "/hunts/" + ($t.target | gsub("/"; "__")) + "/raw")
      })')"

  # Confidence histogram for this run
  conf_hist="$(echo "$findings" | jq '[.[] | .confidence // "unknown"] | group_by(.) | map({key: (.[0] | ascii_downcase), value: length}) | from_entries')"

  run_obj="$(jq -n \
    --slurpfile m "$meta" \
    --argjson targets "$enriched_targets" \
    --argjson conf "$conf_hist" \
    --arg run_dir_rel "runs/$rid" \
    '$m[0] + {
      targets: $targets,
      target_count: ($targets | length),
      finding_count: ($targets | map(select(.finding != null)) | length),
      confidence_hist: $conf,
      run_dir: $run_dir_rel,
      trending_path: ($run_dir_rel + "/trending_repos.json")
    }')"

  runs_json="$(jq --argjson r "$run_obj" '. + [$r]' <<<"$runs_json")"
done

# Tail of findings (most recent first, capped at 50) for the live ticker
recent_findings='[]'
if [[ -f "$ROOT/journals/findings.jsonl" ]]; then
  recent_findings="$(tac "$ROOT/journals/findings.jsonl" | head -50 | jq -s '.')"
fi

# Top-level manifest
jq -n \
  --argjson runs "$runs_json" \
  --argjson recent "$recent_findings" \
  --arg generated_at "$(date -u +%Y-%m-%dT%H:%M:%SZ)" \
  '{
    schema: "explore_gh/dashboard@1",
    generated_at: $generated_at,
    run_count: ($runs | length),
    finding_count_total: $recent | length,
    runs: $runs,
    recent_findings: $recent
  }' > "$WEB/index.json"

echo "[build_dashboard] wrote $WEB/index.json (runs=$(jq '.run_count' "$WEB/index.json"), findings=$(jq '.recent_findings | length' "$WEB/index.json"))" >&2
