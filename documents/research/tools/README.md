# Research tools

Run every command from the repository root.

| Tool | Purpose | Command |
|---|---|---|
| `build_application_developer_catalog.py` | Builds the RQ1 catalog `data/rq1/application-developer-v0.1/` | `python3 documents/research/tools/build_application_developer_catalog.py` |
| `validate_application_developer_catalog.py` | Structural checks for that catalog | `python3 documents/research/tools/validate_application_developer_catalog.py` |
| `build_rq1_profiles.py` / `validate_rq1_profiles.py` | Builds and checks the 500 synthetic profiles in `data/rq1/profiles-v0.1/` (seed 20261123) | `python3 documents/research/tools/build_rq1_profiles.py` |
| `run_rq1_shortlist_agreement.mjs` | Reruns RQ1 G0/C0 top-5 vs the consensus shortlist from the two Excel files, using the benchmark page's engine and the shared report builder `rq1ShortlistReport.ts`. Without `runId` it writes a demo folder; with one, `results/rq1/<runId>/`. Compares `report.json` with `20261126-final` | `node documents/research/tools/run_rq1_shortlist_agreement.mjs [runId]` |
| `serve_rq1_browser_review.mjs` | Isolated RQ1 page on `127.0.0.1:4180/rq1-review.html` for Playwright | `node documents/research/tools/serve_rq1_browser_review.mjs` |
| `rq2-seed.cypher` | Synthetic MicroSkill prerequisite graph (`$nodes` = 1000/5000/10000, 1.8 edges per node) | Used by the two scripts below |
| `run-rq2-standalone.sh` + `Rq2Standalone.java` | One RQ2 scale on an isolated Neo4j container (`compose.rq2-standalone.yml`): seed, warm-ups, measured queries, JSON result. Without an output path it writes a demo folder. Prints P50/P95/mean next to the `20261126-final` range for that scale | `RQ2_NEO4J_PASSWORD=<local> bash documents/research/tools/run-rq2-standalone.sh <1k\|5k\|10k> [out.json]` |
| `summarize_rq2_runs.py` | Summarizes repeated RQ2 runs in one run directory (median and min–max of P50/P95/mean per scale); writes `summary.json` | `python3 documents/research/tools/summarize_rq2_runs.py documents/research/results/rq2/<run-id> [--exclude file.json]` |
| `seed-rq2.sh` | Seeds the three RQ2 graphs for the in-app page (`compose.dev.yml` + `compose.rq2-dev.yml`) | `bash documents/research/tools/seed-rq2.sh` |
| `build_rq3_pilot_cohort.py` | Builds the 100-profile RQ3 cohort `data/rq3/pilot-v0.1/` from development profiles | `python3 documents/research/tools/build_rq3_pilot_cohort.py documents/research/data/rq1/profiles-v0.1/development450.jsonl documents/research/data/rq3/pilot-v0.1` |
| `Rq3SimulationRunner` (backend) | Runs RQ3. Arguments: `[repoRoot] [gitCommit] [registered\|until-completion] [runId]`. Without `runId` it writes a demo folder and touches nothing else; with one it writes `results/rq3/<runId>/` (a registered run then also refreshes the frontend fixture). Compares `report.json` and both event logs with the official run of the same mode | See [RQ3 evidence](../evidence/rq3/20261125/README.md) and [until-completion evidence](../evidence/rq3/20261129-until-completion/README.md) |
| `serve_rq3_browser_review.mjs` | Isolated RQ3 page on `127.0.0.1:4183/rq3-review.html` for Playwright | `node documents/research/tools/serve_rq3_browser_review.mjs` |
| `build_results_workbook.py` | Builds the results workbook delivered with the Research Component Report (Appendix A): summary and detail sheets per RQ from the official runs, plus a sheet with each source run and its SHA-256. Opens in Excel, Google Sheets or LibreOffice | `python3 documents/research/tools/build_results_workbook.py --lang <en\|vi> <out.xlsx>` |
| `build_docx.py` + `docx_filter.lua` | Builds `RESEARCH_MANUSCRIPT.docx` and the framework Word file with pandoc. Applies Times New Roman, a title page, numbered table captions from `Table:` lines, table widths sized to their content, plain-text inline math, and plain text for repository-file links | `python3 documents/research/tools/build_docx.py [source.md output.docx ...]` |

Both `.docx` files are git-ignored. The Markdown files are the source; rebuild the Word files after editing them.

## Demo runs

A run without a run id (RQ1, RQ3) or an output path (RQ2) is a demo. It writes a new timestamped folder under `documents/research/results/demo/`, which git ignores. No tool overwrites an existing folder or file, so the official runs that the reports cite stay unchanged. Copy or commit a demo folder only when you keep it as evidence.

| RQ | Demo folder | Compared with | How |
|---|---|---|---|
| RQ1 | `demo/rq1-<yyyyMMdd-HHmmss>/` | `results/rq1/20261126-final/report.json` | Same JSON, `runId` ignored: `MATCH` or `DIFFERENT` |
| RQ2 | `demo/rq2-<yyyyMMdd-HHmmss>/rq2-<scale>.json` | `results/rq2/20261126-final/summary.json` | Latency varies, so P50/P95/mean are shown against the official min–max for that scale |
| RQ3 | `demo/rq3-<registered\|until-completion>-<yyyyMMdd-HHmmss>/` | `results/rq3/20261125-r2-runtime-parity/` or `results/rq3/20261129-until-completion/` | SHA-256 of `report.json` and both event logs. `report.json` still counts as `MATCH` when only `engineSourceSha256` differs, meaning the simulator source changed but not its results |

Each run prints the comparison and saves it as `comparison.txt` (`comparison-<scale>.txt` for RQ2) in its folder.

The benchmark pages also export results after a demo, to the browser's download folder:

- RQ1: after the consensus shortlist is uploaded, **Export Results (.xlsx)** and **Export Results (.json)** download `rq1-web-<timestamp>.*`. The JSON has the same structure as `report.json`, including the bootstrap intervals, so it can be compared with `20261126-final` with `runId` ignored.
- RQ3: the page shows the precomputed registered run, and does not rerun the simulation. **Export JSON** and **Export CSV** add `-web-<timestamp>` to the file name.
