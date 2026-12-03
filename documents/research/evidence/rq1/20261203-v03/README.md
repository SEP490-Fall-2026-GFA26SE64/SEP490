# RQ1 protocol 0.3: tooling verification, 2026-12-03

This page records software verification of the v0.3 tooling: the catalog v0.2 build, the blind panel form, the scorer and the page tab. **It is not a research result.** No panel grades existed when these checks ran.

## Artifacts produced
- Catalog v0.2: [data/rq1/application-developer-v0.2](../../../data/rq1/application-developer-v0.2/README.md) and its [traceability matrix](../../../data/rq1/application-developer-v0.2/TRACEABILITY_MATRIX.md).
- Blind panel form and answer key: [results/rq1/20261203-v03/](../../../results/rq1/20261203-v03/form-manifest.json).
  - 50 profiles and 645 cards; 10–17 cards per profile; 15 profiles have a pathway longer than 5 steps.
  - `rankings.json` is the answer key. Keep it away from the panel.
  - Form layout (re-issued 2026-12-03 for readability; pools and rankings byte-identical to the first issue, checked by `rq1_v03.mjs` before writing). Sheets:
    - `Huong_dan`: the rubric.
    - `Tong_quan`: one linked row per profile with a grading-progress count.
    - `HS01`–`HS50`: one sheet per profile, each showing:
      - the role requirements at the target level, one row per skill with one column per level, each requirement marked CẦN HỌC (Nx), Đã đạt, Miễn or —;
      - the learning needs with their target outcomes;
      - the cards to grade, with the grade (D) and need (E) columns placed next to the title.
    - `Nguoi_cham`: the reviewer's alias and grading date.
- Command: `node documents/research/tools/rq1_v03.mjs form 20261203-v03`.

## Checks run on 2026-12-03

| Level | Command / scope | Result |
|---|---|---|
| Catalog structure | `validate_application_developer_catalog.py` on v0.1 and v0.2 | PASSED on both. The v0.2 run also rejects the negative fixture that copies skill outcome wording. Report: `data/rq1/application-developer-v0.2/validation-report.json`. |
| Text independence | Shared 4-word sequences between module outcomes and skill outcomes; skill researchFocus phrase inside module descriptions | 0 modules / 0 modules |
| Unit | `npx vitest run rq1PanelEngine.test.ts rq1BenchmarkEngine.test.ts PlatformRq1BenchmarkPage.test.tsx` | 23/23 passed (rerun after the form redesign). Covers pathway steps without padding, determinism, C independent of bindings/edges, pool coverage, form round-trip, role-requirement rows and sheet order with no module or requirement ids, strict vs lenient step scoring, rejection of ungraded cards, κ and bootstrap. |
| Typecheck | `npx tsc --noEmit -p tsconfig.app.json` | Passed after one fix: a type annotation in the IDCG computation. |
| Lint | `npx oxlint --deny-warnings` on the changed files | Passed |
| System (Playwright) | `playwright.system.config.ts`, `REQ-RQ1-recommendation-relevance-benchmark.spec.ts`, dev stack on `127.0.0.1:8088`, Chrome on macOS | 3/3 passed (rerun after the form redesign). The runs covered the two existing RQ1 flows and the new v0.3 panel tab. The new test downloads the form and checks for 50 `HS` sheets with role requirements and no module ids, requirement ids or method names. It then uploads a test-double graded form as reviewers 1 and 2, and expects κ = 1.000. |

**Flaky first attempt after the redesign.** The first rerun failed one existing test at login because the page was still loading after Vite reloaded the edited files. An unchanged second run passed 3/3.

**Test-harness change.** The shared login helper in the spec now waits for the login form or the tab list before it checks the URL. The SPA redirects to `/login` asynchronously, so the old check could run too early and the test failed against a cold dev server.

**Test doubles.** All grades used in the unit and Playwright tests are test doubles derived from bindings or fixed values. They are not research annotations and must not enter any report.

## Scoring run, 2026-12-03
- Input: the reviewer's graded form, copied unchanged to `results/rq1/20261203-v03/panel-input/`. Its SHA-256 is in `run-manifest.json`.
- `node documents/research/tools/rq1_v03.mjs score 20261203-v03 <that file>` → `report.json` (registered analysis).
- `node documents/research/tools/rq1_v03_posthoc.mjs 20261203-v03` → `posthoc.json` (exploratory analysis, labelled as such).
- The protocol's "Results" section holds the numbers.

- Second reviewer: form copied unchanged to `panel-input/RQ1_v03_Phieu_Cham_Mu_Nguoi2.xlsx`.
  - `node documents/research/tools/rq1_v03_second.mjs 20261203-v03 <that file>` produced `second-reviewer.json` (κ, confusion matrix, reviewer-2 scores) and `adjudication/RQ1_v03_Phan_Xu.xlsx` (433 disagreements).
  - `report.json` was not modified.

## Not yet done
- Adjudication of the 433 disagreements by a third person, then scoring of the adjudicated form under a new run id.
- Reviewer 2's grading date and catalog-involvement disclosure.
- The reviewer's grading date on the form (2026-12-02) is earlier than the form's issue date (2026-12-03). Their catalog involvement is recorded as unknown. Both must be corrected by the reviewer. They were not edited here.
- Independent review of catalog v0.2 (`review-items.json`).

## Page redesign: v0.3 flow first, three reviewer slots (2026-12-03)
Software verification only. No grade or result changed.
- **Views.** `/platform-admin/rq1-benchmark` opens on **Experiment v0.3 (current)**. The stored catalog has its own view. The v0.2 flow (G0 · C0 · consensus list) moved to **History v0.2**, under a banner saying it is kept for reference.
- **Four labelled steps** with a stepper:
  1. **Input data.** The built-in 50 profiles are the default and are named as the set used for the reported result. The user can swap in their own `.xlsx`/`.jsonl` and download a sample. Swapping resets the forms and warns that old forms will not match.
  2. **Blind form.**
  3. **Upload graded forms.** There are separate slots for reviewer 1, reviewer 2 and the final form.
     - Each slot shows the alias, cards graded, and any missing grading date or catalog-involvement declaration. Errors appear inside the slot.
     - With both reviewers loaded, the page shows κ and offers the adjudication file. The final slot accepts the filled adjudication file and merges it.
     - A "score using" selector switches between reviewer 1, reviewer 2 and the final form.
  4. **Results**, followed by a **per-profile comparator**:
     - The profile list (HS01…) can be filtered by level, by pathway length and by "G and C differ".
     - The selected profile's needs and verdict appear above three columns (Graph · Content · Panel).
     - Every module carries one chip per reviewer (N1 / N2 / Final), and hits are tinted.
- **Shared engine code.** `listDisagreements`, `buildAdjudicationWorkbook` and `mergeAdjudication` now live in `rq1PanelEngine.ts`, and `tools/rq1_v03_second.mjs` uses them. On the two real forms the shared rule still gives 433 disagreements.

| Level | Scope | Result |
|---|---|---|
| Unit | `rq1PanelEngine.test.ts` (9 tests; new: disagreements, adjudication sheet, refusal of undecided rows, merge keeps agreed grades); `PlatformRq1BenchmarkPage.test.tsx` (opens History v0.2 first); `rq1BenchmarkEngine.test.ts` | Passed |
| Typecheck / lint | `tsc --noEmit -p tsconfig.app.json`; `oxlint --deny-warnings` on changed files | Passed |
| System (Playwright) | `REQ-RQ1-recommendation-relevance-benchmark.spec.ts` on `127.0.0.1:8088` | 3/3 passed. The v0.3 test covers the stepper, the input summary (645 cards), the final slot disabled until reviewers 1 and 2 are loaded, the slot status (645/645, missing date), κ = 1.000 with 0 disagreements, the adjudication download used as the final form, "score using: final", the HS02 comparator with N1/N2/Final chips, and History v0.2 reachable. The two v0.2 tests now open History v0.2 first and match only visible text, because the v0.3 view stays mounted while hidden to keep its state. |

Test doubles only: every grade in these tests comes from bindings or fixed values, never from a reviewer.
