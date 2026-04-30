# Verdict — `nexu-io/open-design`

- **Run:** `2026-04-30T03-32-06Z`
- **Investigated:** 2026-04-29 (UTC) by op-recon Playbook 5
- **Tools:** hunter (multi-operator anchors-dir), ariadne (audit), entropyx (scan), gh API (cadence + profiles)

## Verdict

**PROBABLE — coordinated inauthentic stargazing on a real developer's
project, with pre-positioned tooling to manufacture fake contributor
activity.** The codebase itself appears human-evolved; the *attention
metrics* (stars, contributor count) are the artefacts being manipulated.

This is **not** a cfnb-style star-farm operator. It is a long-standing
real developer (9-year-old account) running a launch playbook that buys
stargazing from a **paid aggregator service** and ships sister tooling
to auto-generate "OSS contributions" to make their repos look legitimate.

## Confidence calibration

By op-recon's strict rule:

- **CONFIRMED** needs joint-flagged ≥2 attributed to the **same** operator AND ≥1 launder pair → no, joint-flagged span 4 operators and no launder pair.
- **PROBABLE** needs joint-flagged ≥1 AND content/identity advisories corroborate → **yes**, joint-flagged 9/30 (30%) with two independent corroborators (sock-puppet email; sister repo is a contribution-faker).

The multi-operator scatter is itself a signature: when a flagged cohort
attributes evenly across multiple known operators, the explanation is
almost always a paid-stargazer service that aggregates inventory across
several farms — not the operator running their own.

## Evidence

### 1. Single-burst on a fresh org

| | |
|---|---|
| `nexu-io` org created | 2026-02-24T11:02:54Z (~9 weeks before hunt) |
| Public members | **0** |
| Org repo count | 12 |
| `open-design` created | 2026-04-28T04:25:20Z |
| Stars at hunt time | 4 749 |
| Star cadence (launch day, UTC) | 09h: 1 → 10h: **117** → 11h: **114** → 12h: **68** |

The launch curve is near-uniform across the first three hours. Organic
viral acquisition curves are heavy-tailed (a spike, then long decay);
~100/hr rectangular acquisition is the scripted signature.

### 2. Stargazer joint-test (hunter, n=30 random sample)

Anchors-dir: `corpus/ecosystem/` + `cfnb`. Concurrency 4. Batch:
`scores.jsonl` in `raw/`.

```
{"total":30,"flagged":9,"by_op":[
  {"op":"anchors_clashmeta","n":3},
  {"op":"anchors_iptvapi","n":2},
  {"op":"anchors_live","n":3},
  {"op":"cfnb","n":1}
]}
```

- **30% bot-rate** vs <2% organic baseline (calibration: `joint_eval.json`).
- **All Cohort A** (mature-dormant) — pre-positioned identities woken up,
  not freshly minted for this campaign.
- **Multi-operator scatter** across 4 known star-farm anchor sets →
  paid aggregator service, not a self-owned farm.

Representative flagged accounts (full list in `raw/sg_scores.jsonl`):
`chenpx976` (clashmeta, 5 anchors), `ArnoChenFx` (cfnb, 4), `hijiaosir`
(iptvapi, 3), `CaiJingLong` (iptvapi, 4), `yxybyq` (live, 3),
`zhanghui026` (clashmeta, 4), `Natumsol` (clashmeta, 5).

### 3. Identity advisory (ariadne)

`raw/ariadne_open-design.json` → `checks.identity`:

- Composite identity score: 0.4
- Sock-puppet email detected: **`gfdsa0350@yeah.net`** (`yeah.net` is a
  Chinese free-mail domain heavily used by farms; this exact pattern
  matches ariadne's known farm corpus).
- 20 distinct authors across 38 commits — high author/commit ratio for
  a 2-day-old launch repo. Most contributions are single-commit
  drive-bys: 18 of 20 contributors have ≤2 commits.

Same operator email `1043269994@qq.com` appears under both display
names "Tom Huang" and "pftom" — name/email decoupling typical of
multi-persona operation.

### 4. Pre-positioned contributor-faker tooling

The same operator owns `nexu-io/auto-github-contributor` (132 stars,
created 2026-04-23 — **5 days before** open-design's launch). Its
README documents an 11-step automated pipeline:

> A Claude Code skill + slash command that takes any GitHub repo and
> drives a full OSS contribution pipeline end-to-end: discover a
> quick-win candidate (labeled issues + repo scan), run a TDD dev-loop
> until lint/typecheck/tests all pass, then open a PR via `gh` and
> print the URL.

This is a productionised tool to manufacture contributor activity.
Whether or not it was used against `open-design` directly is not
provable from public data — but **it is owned by the same persona who
owns the target repo**, was published immediately before the launch,
and the target repo's contributor distribution (18/20 contributors
with ≤2 commits) is exactly what such a tool produces.

### 5. Authorship dynamics (entropyx, n=353 files, depth=200)

`raw/entropy.tq1` → signal_class distribution:

```
null:                     266 (75.4%)   ← human-evolved baseline
incident_aftershock:       36 (10.2%)
frozen_neglect:            36 (10.2%)
coupled_amplifier:         12 ( 3.4%)
ownership_fragmentation:    2
api_drift:                  1
```

Event histogram: 95 rename · 44 ownership_split · 36 incident_aftershock
· 9 hotspot · 1 api_drift.

This is **not** the bot-template signature
(`incident_aftershock`+`frozen_neglect` dominant). 75% null is a
human-evolved repo. The 10% `incident_aftershock` is consistent with a
rapid pre-launch sprint by a small team. **The code is real.** What's
fake is the surrounding metrics.

### 6. Operator persona

`pftom` — *not* a fresh sock-puppet:

- Created 2017-03-15 (9 years old)
- 235 followers / 817 following / 278 public repos
- Email `1043269994@qq.com`, location Shanghai
- Bio: "Programming is fundamentally about humans."

This is a real developer with a long history. The fraud is not in their
existence — it's in the launch-time stargazer purchase and the
contributor-fake tooling shipped alongside.

## Operator MO (reconstructed)

1. Maintain a long-lived legitimate persona (`pftom`, since 2017).
2. February 2026 — incorporate `nexu-io` org, ship first viral repo
   `nexu` (2 750 ⭐).
3. April 23 — publish `auto-github-contributor` (the contribution-faker
   tool) so it has its own little star halo (132 ⭐).
4. April 17 — Anthropic releases Claude Design.
5. April 28 — drop `open-design` positioned as "the open-source
   alternative to Claude Design," buy a stargazer burst from a multi-farm
   aggregator (3-hour rectangular acquisition curve, 9/30 hunter-flagged).
6. Use the contribution-faker tool to seed PRs and inflate the
   contributor count to 20 in 38 commits.

## Falsification recipes

A reader who wants to refute this verdict should attempt to reproduce
on these specific points:

1. **Stargazer attribution.** Re-run `hunter score-batch` on a fresh
   sample of 30 stargazers from `raw/sg_p1.json`. If the flagged rate
   drops below ~5% or the operator distribution collapses to a single
   bucket, the multi-farm hypothesis is wrong.
2. **Cadence shape.** Re-pull `gh api -H 'Accept: application/vnd.github.star+json' /repos/nexu-io/open-design/stargazers` paginated and bin by hour. If the curve is heavy-tailed (one big spike, then exponential decay), the rectangular-acquisition claim is wrong.
3. **Sock-puppet email.** `git log --all --format='%ae'` on a clone of
   open-design. If `gfdsa0350@yeah.net` is absent or comes from an
   automated bot account (Renovate, dependabot), the identity
   advisory is wrong.
4. **Sister-repo timing.** `gh api /orgs/nexu-io/repos`. If
   `auto-github-contributor` was created **after** `open-design`, the
   "pre-positioned tooling" claim is wrong.

## What this is not

- **Not a content launder.** Ariadne `sterile=null`, `sha_jaccard=null`
  on all three audited repos. The code is original; entropyx confirms
  human-evolved authorship.
- **Not a known operator.** No flagged account attributed exclusively
  to a single known star-farm; the scatter pattern indicates a paid
  service, not membership in a campaign hunter has anchors for.
- **Not malicious code.** No supply-chain pivots, no exfil, no miner
  signatures. The repo ships what its README says it ships.

The fraud here is in the *framing of legitimacy*, not the code. That
distinction matters for downstream action.

## Artifacts

All raw evidence in `raw/`:

```
raw/
├── org.json                  org metadata
├── members.json              empty member list
├── org_repos.json            12 repos with stars, dates
├── sg_p1.json sg_p2.json sg_p3.json  first 300 stargazers + timestamps
├── sg_all.json               concatenated
├── sg_sample.txt             30-account hunter input
├── sg_scores.jsonl           hunter joint-test output
├── eco_anchors/              operator anchors used (cfnb + ecosystem)
├── ariadne_open-design.json  full audit
├── ariadne_nexu.json         full audit (sister viral repo)
├── ariadne_agc.json          full audit (auto-github-contributor)
└── entropy.tq1               entropyx scan output
```
