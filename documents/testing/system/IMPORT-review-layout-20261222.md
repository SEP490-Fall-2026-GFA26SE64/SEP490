# Import review: compact dialog — 2026-12-23

Scope: the Review step shown right after choosing a file for Certificate, Module and Question Bank import. The single list and all import rules are unchanged. This replaces the two-column layout tried on 2026-12-22, which was dropped at the user's request.

## Acceptance
| ID | Expected |
|---|---|
| A1 | The Review dialog is at most 640px high, stays inside the viewport, and its content scrolls inside |
| A2 | "View as learner" / "View as test taker" is a small button (28px high) next to the status, not on a line of its own |
| A3 | Module and question error lists scroll within their own box; every error remains listed |
| A4 | The next step stays blocked until the existing rules allow it |
| A5 | The module learner preview opens the chosen module with one module picker (arrows and position) and one lesson list. Lessons scroll separately; phone width and full screen are icon buttons on wide screens; the close button returns to the review. The section list ("On this page") shows only in full screen, and the lesson fade is off when reduced motion is requested |
| A6 | A Word lesson that opens with its own title shows that title once in this preview; the imported content is not changed |
| A7 | Certificates use the same layout as modules: file, four counts, and one compact list with issues first. "View certificate" opens one certificate with the same picker; a changed certificate opens as "Compare and choose", where the version is picked. Skill and knowledge level have their own highlighted boxes, the dialog fits its content, and long names show in full |
| A8 | Question review is at most 576px high from 640px wide up. Each question shows up to two lines of its text, then skill and level; the generated code is not shown, and duplicates name the matching question. The Confirm step uses the same compact layout without codes and opens at the top |
| A9 | The module Confirm step lists every module with its lesson count beside the title and its status, opens at the top, and stays at most 640px high |
| A10 | The certificate Confirm step lists each certificate with skill, level and a read-only "View certificate"; the "I have reviewed" checkbox was removed at the user's request, so submitting needs only the button. On phones, all three Confirm steps may use the full screen height so the list is visible |
| A11 | After a module import, the result dialog widens again (up to `max-w-7xl`, 94% of the screen height) so modules, lessons and content sit side by side, and the lesson title is not repeated. The module list starts collapsed to a column of numbers that switches modules, and can be expanded to titles and states |
| A12 | Import buttons use the same names as the editors: "Save draft" and "Submit for review". Certificates have only "Submit for review" |

New module rows show only the title, status and preview button; the reference/row/lesson line and the generated ID were removed at the user's request. Duplicates still name the matching module.

The module dialog is now `max-w-3xl` at the Upload, Review and Confirm steps, matching question import.

## Results — 2026-12-23
| Check | Covers | Result |
|---|---|---|
| `playwright.import-review.config.ts`, isolated HTTP, 1440x900, 1280x640, 390x844 | A1–A4 | 12 of 12 passed across separate runs. Two certificate cases first timed out while other suites ran in parallel, then passed on their own |
| `playwright.import-review-real.config.ts`, real `alg-report5-an` API and database, preview only | A1–A4 | 7 of 7 passed. The 40-module case first got HTTP 429 from two concurrent imports and passed when run serially |
| Vitest on the import and question-bank tests | A4 | Only `QuestionId` toast text failed; it also failed before this work |
| `tsc -b` | — | One error outside this change: `vite-plugin-node-polyfills` is not installed |
| `REQ-013-shared-learner-preview`, `REQ-014-post-import-preview` (import cases) | — | 5 failed before opening the import dialog: the specs wait for an import button that their page does not show. Specs are unchanged from the repository |
| `REQ-014-bank-ui-desktop`, `IMPORT-current-template-only` | — | Not run |
| Rerun after the certificate redesign: isolated layout suite | A1–A4, A7 | 12 of 12 passed: 4 certificate, 8 module and question. Rerun after the highlighted boxes: 12 of 12. A new long-name check then failed at 390x844 because the name was cut after two lines; the limit was removed and the 12 cases were run again (see the last row) |
| Rerun after the certificate redesign: real API, preview only | A5, A7 | `06_Certificates_Java_Backend`, `CRT_01_invalid_rows`, the changed-certificate case and `LM_03` passed. In the first two files every row is invalid for the test organization, so valid certificate rows were covered only by the isolated suite. `LM_02`, the 40-module file and question files were not rerun |
| Final rerun: isolated layout suite; real `LM_03` and changed certificate | A1–A5, A7 | Layout 12 of 12 and the changed certificate passed. `LM_03` first timed out while the lesson was still loading, with both suites running at once, then passed on its own |
| Question redesign: isolated question cases; real question flow, preview only | A1–A4, A8 | 4 of 4 and 1 of 1 passed. The 390px case first failed because the test expected the desktop height there; the test was corrected |
| Compact question Confirm step: isolated question cases; real question flow, preview only | A8 | 4 of 4 and 1 of 1 passed. Three isolated cases first failed because the new check also counted the three progress steps; the check was corrected |
| Module list on Confirm: isolated module cases; real `LM_02` and `LM_03`, preview only; Vitest `expert/modules` | A1–A4, A9 | 4 of 4, 2 of 2 and 44 of 44 passed |
| Compact certificate Confirm step: real certificate cases, preview only; Vitest `CertificateImportDialog` | A7, A10 | 3 of 3 and 2 of 2 passed. The real cases ran before the phone height change |
| Full isolated layout suite after the phone height change | A1–A4, A7–A10 | First run 11 of 12: the module dialog measured 813px where the test expected 812px. The cap is right (the root font is 15.5px, so the 2rem margin is 31px); the test now expects that and waits for the height animation. Rerun 12 of 12 |
| Vitest `QuestionBankWorkspace` after the same change | A4 | Two tests failed while the machine was heavily loaded, at least one by timeout; run on its own, 32 of 32 passed |
| Wider module result: isolated module cases with a mocked commit at 1440x900, 1280x640 and 390x844; real `LM_03` up to Confirm | A9, A11 | 4 of 4 and 1 of 1 passed. The result screen was not checked against the real API because that would create modules |
| Collapsible module list on the result: isolated module cases (mocked commit); Vitest `components/learning` | A11 | 4 of 4 and 18 of 18 passed. Two isolated cases first failed because the new check matched the hidden phone selector; the check was corrected |
| Renamed import buttons: full isolated layout suite; Vitest for the three imports | A12 | 12 of 12; 59 of 60, where only the known `QuestionId` toast text failed. The older REQ-013 and REQ-014 system specs were updated to the new names but not run |
| Question directory columns (`QUESTION-directory-layout.spec.ts`, isolated HTTP): status badge no longer overlaps the date | – | 6 of 6 passed (English and Vietnamese at 1280, 1440 and 390 px). With the old widths the check fails: "Pending review" overflowed by 46 px. |
| Status names, colours and column fit (`STATUS-labels.spec.ts`, isolated HTTP): 8 module and 7 certificate states, English and Vietnamese, 1280 and 390 px | – | 8 of 8 passed |
| Certificate state REJECTED renamed to "Changes requested", same as modules: certificate cases of `STATUS-labels.spec.ts` | – | 4 of 4 passed |
| L&D batch module review starts with the list; View opens a module on its lessons, Hide closes it (`MODULE-batch-review-lessons.spec.ts`, isolated HTTP, 1440, 1100 and 390 px); Vitest `features/expert/modules` and `components/review` | – | 3 of 3 and 50 of 50 passed. `REQ-053-module-batch-review-split-view.spec.ts` needs a signed-in backend: updated for the new flow, not run |
| Lesson bar in the L&D module review, with 1, 2 and 30 lessons, plus the full-screen lesson list (`MODULE-batch-review-lessons.spec.ts`); Vitest `features/expert/modules`, `components/review`, `lessonShortNames` | – | 3 of 3 and 55 of 55 passed |
| L&D batch review of certificates and questions: list first, View / Hide, decision buttons (`CERT-QUESTION-batch-review.spec.ts`, isolated HTTP) at 1440, 1100 and 390 px | First run: certificates 3 failed because the harness opened the Expert view; harness fixed | 6 of 6 passed |
| `REQ-053-certificate-question-batch-review.spec.ts`, updated for View on demand; real L&D sign-in, approve / reject responses stubbed | 2 of 4 failed on an outdated page heading in the test (now "Certificate") | Those 2 rerun and passed; the other 2 passed in the first run |
| `QUESTION-directory-layout.spec.ts` rerun with retired questions added | – | 6 of 6 passed |
| Vitest `features/expert`, `components/learning`, `StatusBadge` after the status changes | – | 120 of 124. The 4 failures are in `RequirementModuleEditor.test.tsx` (pathway review), which this change does not touch; they also fail when run alone |
| Vitest: `question-bank` folder after the question redesign | A4 | 49 of 50 passed; only the known `QuestionId` toast text failed |
| Vitest: `CertificateImportDialog` | A4, A7 | 2 of 2 passed |

The real module run includes `local/test/testdata/LM_03_lotus_loc_3_modules.zip`: 3 valid modules that reach the Confirm step. The same run covers A5 at 1440x900 and 390x844. Nothing was confirmed or submitted.

## Manual checklist
1. Modules: import a valid ZIP. The dialog is short, the list scrolls, and "View as learner" sits beside the status. Open it on the second module, then switch modules from the picker and with the arrows, and try phone width and full screen.
2. Questions: import a file with errors, scroll the error box, then import a valid file and open "View as test taker".
3. Certificates: import a valid file, open "View certificate", and move between certificates with the picker and arrows. Exclude one and check the count. Then import a changed certificate, open "Compare and choose", and choose a version before continuing.
