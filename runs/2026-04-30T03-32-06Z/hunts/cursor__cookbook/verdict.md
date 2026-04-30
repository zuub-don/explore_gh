# Verdict — `cursor/cookbook`

- **Run:** `2026-04-30T03-32-06Z`
- **Triage depth:** hunter + ariadne (no entropyx)

## Verdict

**BENIGN — legitimate corporate launch by Cursor (the AI code editor
company).** Doubles as a clean-baseline calibration check for the
detector: zero false positives on a known-good org.

## Confidence

CLEAN — joint-flagged 0/30, ariadne composite 0.0, all checks zero.

## Evidence

- Org `cursor` created 2023-03-02, `hi@cursor.com`, blog `cursor.com`.
- Owns `cursor/cursor` (32.8k ⭐, the editor itself), `agent-trace`
  (696 ⭐), `plugins`, `mcp-servers`, etc — established corporate
  presence.
- Contributors on `cookbook`: `leerob` (well-known engineer), `ericzakariasson`
  (Cursor founder), `rwashburne`, plus `cursoragent` (their AI agent
  bot account) — all real identifiable people.
- Launch cadence: 2026-04-28 21h: 1 → 2026-04-29 03h: 1 → 14h: **29** →
  15h: **69**. The mid-day-PT spike is consistent with an official
  Twitter/blog announcement.
- Hunter joint-test on n=30 random stargazers: **0/30 flagged**.
  Confirms the detector does not produce false positives on a
  legitimate corporate-org launch even when it has the same shape
  (young repo, fast star acquisition, big-name employer) as the suspect
  cases.
- Ariadne: composite 0.0, classification clean, no anomalies on any
  axis (dates, identity, squat).

## Calibration value

This target functions as the negative control for this run. The same
hunter pipeline that flagged 9/30 on `nexu-io/open-design` and 4/30 on
`freestylefly/awesome-gpt-image-2` flagged **0/30 here**. The three
cases together produce a clean discrimination spread (0% / 13% / 30%)
on the same trending day.

## Artifacts

```
raw/
├── sg_logins.json     first-page stargazers
├── sg_ts.json         stargazer timestamps
├── sg_sample.txt      30-account hunter input
├── sg_scores.jsonl    hunter joint-test output (0 flagged)
├── eco_anchors/       operator anchors used
└── ariadne.json       full audit
```
