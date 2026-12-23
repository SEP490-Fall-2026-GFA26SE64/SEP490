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

New module rows show only the title, status and preview button; the reference/row/lesson line and the generated ID were removed at the user's request. Duplicates still name the matching module.

The module dialog is now `max-w-3xl` at every step, matching question import.

## Results — 2026-12-23
| Check | Covers | Result |
|---|---|---|
| `playwright.import-review.config.ts`, isolated HTTP, 1440x900, 1280x640, 390x844 | A1–A4 | 12 of 12 passed across separate runs. Two certificate cases first timed out while other suites ran in parallel, then passed on their own |
| `playwright.import-review-real.config.ts`, real `alg-report5-an` API and database, preview only | A1–A4 | 7 of 7 passed. The 40-module case first got HTTP 429 from two concurrent imports and passed when run serially |
| Vitest on the import and question-bank tests | A4 | Only `QuestionId` toast text failed; it also failed before this work |
| `tsc -b` | — | One error outside this change: `vite-plugin-node-polyfills` is not installed |
| `REQ-013-shared-learner-preview`, `REQ-014-post-import-preview` (import cases) | — | 5 failed before opening the import dialog: the specs wait for an import button that their page does not show. Specs are unchanged from the repository |
| `REQ-014-bank-ui-desktop`, `IMPORT-current-template-only` | — | Not run |

The real module run includes `local/test/testdata/LM_03_lotus_loc_3_modules.zip`: 3 valid modules that reach the Confirm step. The same run covers A5 at 1440x900 and 390x844. Nothing was confirmed or submitted.

## Manual checklist
1. Modules: import a valid ZIP. The dialog is short, the list scrolls, and "View as learner" sits beside the status. Open it on the second module, then switch modules from the picker and with the arrows, and try phone width and full screen.
2. Questions: import a file with errors, scroll the error box, then import a valid file and open "View as test taker".
3. Certificates: import a changed certificate; choose a version before continuing.
