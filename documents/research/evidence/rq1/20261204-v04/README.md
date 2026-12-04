# RQ1 protocol 0.4.1: tooling verification, 2026-12-04

This page records software verification of the v0.4.1 tooling: the engine, the panel form, adjudication, scoring and the page view. **It is not a research result.** No official panel form existed when these checks ran.

## Design decisions recorded before the run
- **0.4 (user decisions, 2026-12-04):** the panel receives the career goal (Application Developer and its level), the level's requirements across Foundation / Intermediate / Advanced, and the learner's gaps with target outcomes. It picks from all 72 modules, shown under random codes M01–M72 without level, skill or binding. C knows the lacking skills without the level.
  - The first C rule considered ("the learner holds the skill at any level") was rejected: C would find no gap in 23 of 50 profiles.
  - A two-round draft (the panel writes the gaps, then grades a blind card pool) was replaced before use; its files were never sent.
- **0.4.1 (user chose the full fairness package, 2026-12-04):**
  - C+ (content with the gap level) is added; G − C+ is the primary comparison, C+ − C measures the level.
  - Every method recommends exactly five modules.
  - The panel writes every suitable module per gap (no limit), plus an ordered "five to learn first" list (secondary).
  - An independence commitment and start/end times are required on the form.
- Module text was scanned for level words: two benign uses ("intermediate values", "expert users"); no text was changed.

## Pilot (run `20261204-v04`, protocol 0.4, not part of the results)
- One reviewer (alias UE-01) filled the 0.4 form: 214/214 gaps, saved about 55 minutes after the file was created (file metadata).
- All 214 choices matched the catalog bindings at the gap's level. On 164 gaps the chosen set was exactly the catalog's set; on the other 50 the reviewer chose one of two bound modules, always the same one per gap. There were 45 distinct notes.
- Such complete agreement with the catalog cannot show whether the reviewer read the content independently, so the form is kept as a pilot. It led to the independence fields and the page warning in 0.4.1.
- The run folder keeps its 0.4 form and `rankings.json`; the current engine no longer reproduces that run, which is expected after the protocol change.

## Artifacts produced
- Run `results/rq1/20261204-v041/`. Command: `node documents/research/tools/rq1_v04.mjs form 20261204-v041`, at commit `41d1e1a3` plus uncommitted v0.4.1 files.
  - `RQ1_v041_Phieu_Chon_Module.xlsx` is the panel form, the same for every reviewer (SHA-256 prefix `02cf08fcb68b`; full hashes in `form-manifest.json`).
    - Sheets: `Huong_dan`, `Tong_quan`, `Catalog_module` (72 modules: code, title, description, outcomes), `HS01`–`HS50`, `Nguoi_cham`.
    - Each profile sheet has the goal and level scope, ① the requirement grid, ② the gaps L01… with target outcomes and an input column, ③ the rows T1–T5.
    - The catalog codes are identical to 0.4 (same seed).
  - `rankings.json` is the answer key, including the code → module map. Keep it away from the panel.
  - 50 profiles; 214 gaps, 118 of them level gaps, in 32 profiles.
- Diagnostic before grading (catalog bindings, secondary), counting each method's five modules:

  | Method | Teach a gap at its level | Same skill, other level | Other skill | Modules |
  |---|---|---|---|---|
  | G | 184 | 0 | 0 | 184 |
  | C+ | 127 | 50 | 73 | 250 |
  | C | 78 | 141 | 31 | 250 |
  | G0 | 184 | 2 | 64 | 250 |
  | R | 15 | 39 | 196 | 250 |

  G has fewer than 250 modules because some profiles have fewer than five bound modules in total.

## Checks run on 2026-12-04

| Level | Command / scope | Result |
|---|---|---|
| Unit | `npx vitest run src/features/platform-admin/` | 43/43 passed in 8 files, including 6 tests in `rq1PanelEngineV4.test.ts`. |
| Typecheck | `npx tsc -p tsconfig.app.json --noEmit` | Passed. |
| Lint | `npx oxlint --deny-warnings src/features/platform-admin system-tests` | No finding. |
| System (Playwright) | `playwright.system.config.ts`, `REQ-RQ1-recommendation-relevance-benchmark.spec.ts`, dev stack on `127.0.0.1:8088`, Chrome on macOS | 4/4 passed in one run (3.4 min), including the v0.4.1 flow and the v0.3 / v0.2 history flows. |

What the unit tests check:
- The gaps equal the dataset gaps for all 50 profiles (214 / 118 / 32); 72 reproducible codes; G's steps equal the v0.3 pathway; G's five modules are the first five in step order; every method gives at most five single-module units.
- C and C+ are unchanged when bindings and edges are removed and every module level is overwritten; C+ differs from C.
- The form's catalog sheet has 72 rows and no level word, skill research focus or internal id; the profile sheets show the goal, "Yêu cầu · còn thiếu", part ③ and the AI/independence rule.
- Parsing: codes, "Không", refusal of a blank gap cell, an unknown code, an empty part ③ and a duplicate in part ③; a Top 5 with fewer than five codes is accepted; independence fields are read.
- Scoring on a five-module budget, the five paired comparisons, step-based G, the ceiling-adjusted coverage, the panel-vs-catalog diagnostic (exact-set count) and the level match.
- Agreement on gaps and Top 5, adjudication with a TOP5 row, and the merge, including the refusal while an item is undecided.

What the Playwright v0.4.1 test checks:
- The default view is v0.4.1 and shows 214 gaps (118 level gaps), 72 modules, and the level-match lines for C and C+.
- The downloaded form has 50 HS sheets and a 72-module catalog without level words or internal ids.
- A blank form is refused with "chưa chọn module".
- Test-double forms for reviewers A and B are uploaded: B writes "Không" for HS02 L01 and reverses HS03's Top 5. The page shows 213/214 identical gaps and "Top 5 trùng 49/50".
- The adjudication file has one gap row and one TOP5 row; it is filled and uploaded; results switch to "Phiếu cuối (đã phân xử)", with C+ in the table, the level-gap stratum n=32, and the independence warning (test doubles copy the catalog).
- HS02 comparator: one row per gap with G, C+ and C marks; the panel Top 5 of each form; per-method five modules.
- At 390 px, no element of the v0.4 view extends past `<main>`. There are no page errors.

**Failure during development, fixed and rerun:** at 390 px the profile-list buttons (now with three scores) were 3 px wider than `<main>`. The score line now wraps. The rerun passed.

**Test doubles.** All panel choices in the unit and Playwright tests are test doubles derived from the catalog bindings and from G's own list. Their scores (for example G 84.6% / C+ 69.2% / C 47.9% on the screenshot) are not research results and must not enter any report.

Screenshots (local, not tracked): `frontend/test-results/…adjudication-results-system-chrome/rq1-v04-flow.png` and `rq1-v04-mobile.png`.

## Manual checklist
- URL `http://127.0.0.1:8088/platform-admin/rq1-benchmark`, signed in as the platform admin. Tab "Thực nghiệm v0.4 (hiện hành)".
- Download the form and open it in Excel. Check `Catalog_module` (no level or skill), and in an HS sheet the parts ①, ② and ③.
- Upload both reviewers' forms. Check the independence line in each slot, the agreement line (gaps and Top 5) and the adjudication download; upload the filled adjudication and check "Theo: Phiếu cuối (đã phân xử)".
- Check the panel-vs-catalog line under the result cards; a warning appears when more than 90% of the gaps equal the catalog set.

## Still open (panel work, not software)
- Two reviewers fill the 0.4.1 form independently (with commitment and times) and a third member adjudicates. Prefer at least one reviewer outside the catalog team.
- Score with `rq1_v04.mjs score 20261204-v041 …` and add the results to the protocol page.

## Provisional scoring (2026-12-04)
- Input: `results/rq1/20261204-v041/inputs/RQ1_v041_UE-01.xlsx` (SHA-256 prefix `5a2879dbeb98`), copied unchanged from the file the user supplied.
- The form's role cell reads "Đánh giá tham khảo do AI hỗ trợ; không phải chuyên gia độc lập"; the commitment, start/end times and catalog involvement are blank.
- The user decided on 2026-12-04 to use it as the provisional result and to present the primary metric as Gap Hit Rate@5. Command: `node documents/research/tools/rq1_v04.mjs score 20261204-v041 documents/research/results/rq1/20261204-v041/inputs/RQ1_v041_UE-01.xlsx`. Output `report.json` (`preliminary: true`) and `run-manifest.json`.
- Figures are on the protocol page. Because `score` never overwrites a report, the official two-reviewer scoring must use a new run id: copy `rankings.json` and the form into it (same seed, same codes).
