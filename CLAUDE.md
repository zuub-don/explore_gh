# explore_gh — trending hunt journal

Rerunnable dump of the GitHub Explore / Trending surface, plus opportunistic
forensic hunts against whatever bubbles up. The point is to keep an
auditable trail: what was trending when, which targets we sniffed, and what
the verdict was.

## Layout

```
explore_gh/
├── CLAUDE.md              # this file — intent + protocol
├── .claude/settings.json  # tool permissions for the harness
├── .impeccable.md         # design context for the dashboard
├── scripts/
│   ├── run.sh             # entry point — fresh dump + pick + dashboard rebuild
│   ├── explore_dump.sh    # pull trending repos + devs into a run folder
│   ├── hunt.sh            # pick N suspects from a run and hand off to skills
│   └── build_dashboard.sh # regenerate web/index.json from runs/ + journals/
├── runs/                  # one chronological folder per run (UTC)
│   └── YYYY-MM-DDTHH-MM-SSZ/
│       ├── meta.json          # run metadata (when, who, params)
│       ├── trending_repos.json
│       ├── trending_devs.json
│       ├── targets.jsonl      # picked suspects (one per line)
│       └── hunts/<owner>__<repo>/   # per-target findings
├── journals/              # rolling jsonl across all runs (append-only)
│   ├── runs.jsonl         # one row per run
│   ├── targets.jsonl      # one row per picked target
│   └── findings.jsonl     # one row per concrete finding/verdict
└── web/                   # ops/1337 dashboard — vanilla HTML/CSS/JS, no build
    ├── index.html
    ├── styles.css
    ├── app.js
    └── index.json         # generated manifest (rewritten on each hunt)
```

## Dashboard

`scripts/run.sh` regenerates `web/index.json` after every hunt, so the
dashboard always reflects the latest data without a build step.

Serve from the **project root** (not `web/`) so the page can fetch
verdict files via relative paths into `runs/`:

```
python -m http.server 1337
# then open http://localhost:1337/web/
```

Files are the source of truth. Journals are derived — the per-run folder is
self-contained so you can ship/inspect it standalone.

## Run protocol

**Always start a hunt with `scripts/run.sh`.** It is the only sanctioned
entry point. It guarantees a fresh trending dump per hunt (one dump =
one run folder = one set of targets) — never re-pick from a stale dump,
or you'll keep hunting the same suspects.

1. **Dump.** `scripts/explore_dump.sh` writes `trending_repos.json` and
   `trending_devs.json` into a fresh `runs/<ts>/` folder. The trending
   surface is reconstructed from the search API
   (`created:>N-days-ago sort:stars`) plus the public `/trending` HTML
   page as a cross-check, since GitHub has no stable trending API.

2. **Pick.** `scripts/hunt.sh` samples N targets (default 3) randomly from
   the dump and writes them to `targets.jsonl`. Random sampling is
   deliberate — we want unbiased coverage of the trending surface, not
   confirmation of pre-existing suspicions.

3. **Hunt.** For each picked target, hand off to **`op-recon`** with the
   repo (or owner, for org/user-rooted hunts) as the root signal.
   `op-recon` is the unit of investigation here — it already orchestrates
   kraken (identity-graph spider), hunter (account-bot scoring), ariadne
   (per-repo content sterility / launder verdict), entropyx (authorship
   dynamics, AI-vs-human), and vajra (structural triage) with calibrated
   sequencing. Do **not** hand-compose those sub-skills from this
   project — call op-recon and let it decide what runs.

   Per-target output goes in `hunts/<owner>__<repo>/`. Preserve op-recon's
   raw report; the human-readable rollup is `verdict.md`.

4. **Journal.** Append a row to `journals/runs.jsonl`, one per target to
   `journals/targets.jsonl`, and one per concrete finding to
   `journals/findings.jsonl`. Findings should be falsifiable claims with
   evidence pointers, not vibes.

## What counts as a "truth"

A finding only goes in `findings.jsonl` if it's:

- **Specific** — names a repo, owner, file, commit, or CVE.
- **Evidenced** — points to the artifact (URL, file path, tool output).
- **Falsifiable** — someone could check it and disagree.

"Looks suspicious" is not a truth. "Owner created 2026-04-12, single
commit, 3.2k stars in 48h, README is GPT-default cadence" is a truth.

## Guardrails

- Read-only against GitHub. We never push, comment, star, follow, or
  open issues from this project.
- No mass enumeration of users — kraken hops are bounded per the skill's
  defaults, and we don't widen them here.
- Findings are research notes, not accusations. If something looks like
  active malware (credential exfil, miners, supply-chain pivots),
  surface it to the user and stop — don't chase it autonomously.
- Authorization context: this is defensive research on public data.
  Treat the output like a journal, not a publication — don't push
  per-account verdicts anywhere outside this folder without review.
