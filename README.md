# explore_gh

> A rerunnable forensic console for the GitHub Explore / Trending surface.
> Picks random repos. Runs a calibrated joint test against their stargazer
> cohorts. Publishes verdicts as journal entries.

![dashboard overview](docs/preview-overview.png)

## What this is

A single-folder project, no service, no hosted backend. Each run dumps the
trending surface, picks N targets at random, hands each one to the
`op-recon` skill, and journals the verdict. A vanilla-JS dashboard reads
the journal directly — no build step.

Not a generic supply-chain scanner. Not a reputation system. A logbook of
**which trending repos earned their stars and which ones bought them**,
day by day, with the evidence kept alongside.

## Why

GitHub Trending is a noisy signal. A non-trivial fraction of repos that
rocket up the chart are riding paid stargazer services — usually launched
to coincide with a related release wave (a model launch, a viral product,
a category reset). Existing detectors score one account at a time, which
makes them tedious to apply to "just whatever's trending right now."

This project flips it: pick first, score after. Sample randomly from the
trending list; let the joint test sort signal from noise. Publish the
journal so the methodology is auditable.

## Methodology

The verdicts come from [`op-recon`](https://github.com/copyleftdev/op-recon)
— a playbook that orchestrates five tools into one investigation flow:

| Tool | Role |
|---|---|
| `hunter`  | per-account joint score: `graph_k3 ∧ lifecycle_A_or_B`, F1=0.947 on the labeled E1 corpus |
| `kraken`  | identity-graph spider from a seed login |
| `ariadne` | per-repo verdict — fingerprinting, identity correlation, infrastructure pivot |
| `entropyx`| authorship dynamics — entropy, hotspots, AI-vs-human signature |
| `vajra`   | structural triage on any data shape |

The joint test is the load-bearing claim. Advisory axes (temporal, identity,
content) corroborate but do not stand alone. Calibration provenance is in
op-recon's repo, not this one.

### Confidence levels

| | meaning | typical pattern |
|---|---|---|
| `CLEAN`        | 0/30 joint-flagged stargazers, no advisories | known-good corporate launch |
| `INCONCLUSIVE` | sample too small or contradictory               | needs deeper investigation    |
| `PROBABLE`     | ≥1 joint-flagged + corroborating identity/content advisory | most paid-stars cases |
| `CONFIRMED`    | ≥2 joint-flagged attributed to the **same** known operator AND ≥1 launder pair | known star-farm campaign |

Anything that requires more than a single playbook run lands as PROBABLE
until it earns the upgrade.

## Sample findings

From the initial run, 2026-04-30 (UTC):

| target | bot rate | verdict | notes |
|---|--:|---|---|
| [`nexu-io/open-design`](runs/2026-04-30T03-32-06Z/hunts/nexu-io__open-design/verdict.md) | 30% | **PROBABLE** | 4-operator scatter; sister repo is a contribution-faker shipped 5d before launch |
| [`freestylefly/awesome-gpt-image-2`](runs/2026-04-30T03-32-06Z/hunts/freestylefly__awesome-gpt-image-2/verdict.md) | 13% | **PROBABLE** | Solo project by a real dev; multi-farm aggregator pattern at lower magnitude |
| [`cursor/cookbook`](runs/2026-04-30T03-32-06Z/hunts/cursor__cookbook/verdict.md) | 0% | **CLEAN** | Negative-control / calibration baseline |

Three randomly picked targets on the same trending day produced a clean
0% / 13% / 30% discrimination spread. That's the signal this project is
designed to surface.

## Running it yourself

```bash
# one-time setup
gh auth login                 # needs `repo` scope
brew install jq               # or apt/dnf
# install the recon toolchain (op-recon, hunter, kraken, ariadne,
# entropyx, vajra) — see github.com/copyleftdev/op-recon

# run a hunt
./scripts/run.sh              # fresh dump + 3 random picks + dashboard rebuild

# inspect
python -m http.server 1337    # from project root, open http://localhost:1337/web/
```

The hunt itself is read-only against GitHub: no stars, follows, comments,
or PRs are ever issued. `gh` is used purely for the public REST API.

## The dashboard

![verdict deep-link](docs/preview-verdict.png)

Vanilla HTML/CSS/JS. Reads `web/index.json` (regenerated on every hunt) and
the verdict markdown files via relative paths. Designed in the
Palantir-Foundry idiom: dense, dark, monochromatic-with-confidence-as-spine,
kinetic only on data updates.

The dashboard layout, font choices, and interaction grammar are documented
in [`.impeccable.md`](.impeccable.md).

## About the verdicts

These are research notes published in the open. Read them as such.

- **Confidence is calibrated, not certain.** F1=0.947 on the E1 evaluation
  set means roughly 1 in 20 PROBABLE calls could be wrong. The
  multi-operator-scatter pattern *strongly* suggests paid-stargazer
  aggregation, but it is not legal proof of anything.
- **Every verdict comes with falsification recipes.** See the "Falsification"
  section at the bottom of each `verdict.md`. They tell you exactly which
  re-runs would refute the claim. Use them.
- **If you are named in a verdict and believe the call is wrong**: open an
  issue with one of the falsification recipes executed and a counter-result.
  The journal is append-only but verdicts can be amended; the record will
  reflect what was actually true.
- **The scope is paid attention metrics, not malicious code.** This project
  does not allege malware, supply-chain compromise, or fraud in any legal
  sense. It catalogues *manufactured-vs-organic momentum* on public repos.

## Layout

```
explore_gh/
├── CLAUDE.md             # internal protocol (for agents driving the pipeline)
├── .impeccable.md        # design context for the dashboard
├── scripts/
│   ├── run.sh            # entry point — fresh dump + pick + dashboard rebuild
│   ├── explore_dump.sh   # trending dump (search API + /trending HTML)
│   ├── hunt.sh           # random target picker → op-recon handoff list
│   └── build_dashboard.sh# regenerates web/index.json
├── runs/                 # one chronological folder per run, never deleted
│   └── YYYY-MM-DDTHH-MM-SSZ/
│       ├── meta.json
│       ├── trending_repos.json
│       ├── targets.jsonl
│       └── hunts/<owner>__<repo>/
│           ├── verdict.md
│           └── raw/      # supporting evidence per investigation
├── journals/             # rolling jsonl across all runs
│   ├── runs.jsonl
│   ├── targets.jsonl
│   └── findings.jsonl    # one row per concrete verdict
└── web/                  # static dashboard (vanilla HTML/CSS/JS)
    ├── index.html
    ├── styles.css
    ├── app.js
    └── index.json        # generated manifest
```

## License

GPL-3.0. Share-alike on derivative work. See [`LICENSE`](LICENSE).
