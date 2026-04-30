# Verdict — `freestylefly/awesome-gpt-image-2`

- **Run:** `2026-04-30T03-32-06Z`
- **Triage depth:** hunter + ariadne (no entropyx — solo repo, low diagnostic value)

## Verdict

**PROBABLE coordinated inauthentic stargazing — same multi-farm-aggregator
pattern as `nexu-io/open-design` but at lower magnitude.** The repo content
is plausibly genuine (a curated GPT-Image-2 prompt library by a Chinese AI
WeChat influencer); the **stargazer base is partly purchased**.

## Confidence

PROBABLE — joint-flagged 4/30 (13%) with multi-operator scatter, no
content advisories. Lower bot-rate than open-design (30%) but still
6×+ the organic baseline.

## Evidence

### Owner profile (legitimate-looking)

- `freestylefly` (display name "苍何" / Canghe), created 2018-10-08 (8 years).
- 638 followers, 25 following, 69 public repos. Wuhan, China.
- Bio describes a WeChat public account ("公众号：苍何") sharing AI content.
- Has a 2018 Java repo `CodeCanvas` (123 ⭐) — not a fresh sock-puppet.

### Repo + cadence

- `awesome-gpt-image-2` created 2026-04-25, 2 190 ⭐ at hunt time.
- Single contributor (the owner only): 13 commits as `2689458656@qq.com`
  + 7 commits as `canghe@canghedeMac-mini.local` (same person, different
  setups). No "fake contributor" signature.
- Launch-day cadence (UTC): 09h: 1 → 10h: 2 → 11h: **50** → 12h: 25 → 13h: 22.
  The 25× spike at 11h (after a 1-2/hr trickle) is consistent with a
  paid burst trigger more than organic viral acquisition.

### Hunter joint-test (n=30 random sample of stargazers)

```
{"total":30,"flagged":4,"by_op":[
  {"op":"anchors_clashmeta","n":1},
  {"op":"anchors_iptvapi","n":1},
  {"op":"anchors_karing","n":1},
  {"op":"cfnb","n":1}
]}
```

- Bot-rate **4/30 (13.3%)** vs <2% organic baseline.
- Multi-operator scatter across 4 anchor sets (clashmeta, iptvapi, karing,
  cfnb) — same paid-aggregator signature as nexu-io.
- All flagged accounts are Cohort A (mature-dormant), age 771-4018 days.

Representative: `gexd79` (karing, 8 anchors hit), `BODD8` (clashmeta, 6),
`NTLx` (iptvapi, 6), `78876663` (cfnb, 3).

### Ariadne audit

`raw/ariadne.json` → composite 0.04, classification clean. Identity check
all-zero — no sock-puppet emails, only 2 distinct authors (both are the
owner). No date-fabrication, no squat.

## What this is not

- **Not** a synthetic operation. The owner is a real long-standing
  developer with a Chinese AI-content media presence.
- **Not** content laundering. The content is solo-authored by the owner.
- **Not** a known-operator campaign. Multi-operator scatter rules out
  membership in any single farm hunter has anchors for.

## Falsification

- Re-pull the first 100 stargazers and re-run hunter. If the flagged
  rate drops to ≤2% on a fresh sample, the multi-farm hypothesis is wrong.
- Compare the launch cadence at 11h-12h to the WeChat public-account
  posting timestamp. If the "苍何" public account published a post at
  10:30-11:00 China time, the 11h spike is plausibly genuine social
  amplification rather than purchased.

## Artifacts

```
raw/
├── owner.json          freestylefly profile
├── owner_repos.json    top 10 owned repos
├── sg_logins.json      first-page stargazers
├── sg_ts.json          stargazer timestamps (cadence)
├── sg_sample.txt       30-account hunter input
├── sg_scores.jsonl     hunter joint-test output
├── eco_anchors/        operator anchors used
└── ariadne.json        full audit
```
