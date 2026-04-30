#!/usr/bin/env bash
# Rerunnable dump of the GitHub Explore / Trending surface into a fresh
# chronological run folder. Outputs:
#   runs/<ts>/meta.json
#   runs/<ts>/trending_repos.json   (search API, last 7d, sort:stars)
#   runs/<ts>/trending_devs.json    (scraped from /trending/developers)
#   runs/<ts>/trending_html.html    (raw /trending page, audit copy)
#
# Appends one row to journals/runs.jsonl.

set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
TS="$(date -u +%Y-%m-%dT%H-%M-%SZ)"
RUN="$ROOT/runs/$TS"
mkdir -p "$RUN"

WINDOW_DAYS="${WINDOW_DAYS:-7}"
TOP_N="${TOP_N:-30}"
LANG_FILTER="${LANG_FILTER:-}"   # optional, e.g. "language:python"
SINCE="$(date -u -d "${WINDOW_DAYS} days ago" +%Y-%m-%d)"

echo "[explore_dump] run=$TS window=${WINDOW_DAYS}d top=$TOP_N lang=${LANG_FILTER:-any}" >&2

# --- 1. Search-API "trending" -------------------------------------------------
# GitHub has no stable trending API. The closest stable proxy is
# "repos created in the last N days, sorted by stars". This is what most
# trending mirrors do under the hood.
QUERY="created:>${SINCE}"
[[ -n "$LANG_FILTER" ]] && QUERY="$QUERY $LANG_FILTER"

gh api -X GET search/repositories \
  -f q="$QUERY" \
  -f sort=stars \
  -f order=desc \
  -F per_page="$TOP_N" \
  --jq '{total_count, query: "'"$QUERY"'", items: [.items[] | {
      full_name, html_url, description, stargazers_count, forks_count,
      open_issues_count, language, created_at, pushed_at,
      owner: {login: .owner.login, type: .owner.type, html_url: .owner.html_url, id: .owner.id},
      topics, archived, fork, default_branch, size
  }]}' > "$RUN/trending_repos.json"

# --- 2. /trending HTML cross-check -------------------------------------------
# The HTML page reflects GitHub's curated trending list (which uses
# stars-gained-today logic, not just total stars). Save the raw HTML for
# audit and extract developer logins.
curl -fsSL -A "explore_gh-dump/0.1" https://github.com/trending > "$RUN/trending_html.html" || true
curl -fsSL -A "explore_gh-dump/0.1" https://github.com/trending/developers > "$RUN/trending_devs.html" || true

# Extract dev logins from /trending/developers (one per <h1 class="h3 lh-condensed"><a href="/login">)
if [[ -s "$RUN/trending_devs.html" ]]; then
  grep -oE 'href="/[A-Za-z0-9-]+"' "$RUN/trending_devs.html" \
    | sort -u \
    | sed -E 's|href="/||; s|"||' \
    | grep -vE '^(trending|topics|collections|events|sponsors|about|pricing|features|security|enterprise|customer-stories|team|login|signup|marketplace|explore|search|notifications|settings|new|organizations|orgs|users|null|sitemap|contact|site|github-copilot|copilot|features|.*\.txt|.*\.html)$' \
    | jq -R -s -c 'split("\n") | map(select(length > 0)) | {source: "trending/developers", logins: .}' \
    > "$RUN/trending_devs.json"
else
  echo '{"source":"trending/developers","logins":[],"error":"fetch failed"}' > "$RUN/trending_devs.json"
fi

# --- 3. Run metadata ---------------------------------------------------------
ACTOR="$(gh api user --jq .login 2>/dev/null || echo unknown)"
REPO_COUNT=$(jq '.items | length' "$RUN/trending_repos.json")
DEV_COUNT=$(jq '.logins | length' "$RUN/trending_devs.json")

jq -n \
  --arg ts "$TS" \
  --arg actor "$ACTOR" \
  --arg query "$QUERY" \
  --argjson window "$WINDOW_DAYS" \
  --argjson top_n "$TOP_N" \
  --argjson repos "$REPO_COUNT" \
  --argjson devs "$DEV_COUNT" \
  '{run_id: $ts, actor: $actor, query: $query, window_days: $window, top_n: $top_n, repo_count: $repos, dev_count: $devs}' \
  > "$RUN/meta.json"

# --- 4. Append to journal ----------------------------------------------------
mkdir -p "$ROOT/journals"
cat "$RUN/meta.json" | jq -c . >> "$ROOT/journals/runs.jsonl"

echo "[explore_dump] wrote $RUN ($REPO_COUNT repos, $DEV_COUNT devs)" >&2
echo "$RUN"
