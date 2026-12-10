# Import templates: linked Skill Code / Skill Name and cross-sheet rules — 2026-12-09

Scope: the downloadable Question, Module (ZIP) and Certificate Excel templates, plus the organization-structure rank wording.

## Changes verified
- Shared POI styling and rules: `ImportTemplateWorkbook`. Each template has an Instructions sheet first, orange input headers, grey locked lookup columns, and dark locked reference sheets. Validations use stop-style errors, and sheets are protected without a password.
- Skill Code (Question, Module, Certificate) uses a strict dropdown, `SkillCodes`, read from the `Skills` sheet. Skill Name is a read-only `INDEX/MATCH` lookup that the importers ignore.
- Module: `Lessons > Module Reference` uses a strict dropdown from `Modules!A`. Module Title is a read-only lookup. Order must be a whole number from 1, unique within the module. Module Reference must be unique and contain no spaces. A level the Skill does not allow is highlighted. Skills with no module level are not offered.
- Question: Knowledge Level is highlighted when the Skill does not configure it. Correct Answer is highlighted when it points to an empty option.
- Certificate: the old hint row (which was imported as data) is removed. It gets a 6-column VI/EN layout via `?lang=`, an `https://` URL rule, and highlights for duplicate Skill+level rows.
- Importers accept the new layouts and still accept earlier ones: Module 6/5-column, legacy lessons, and the 5-column English certificate layout.
  - The only formula accepted is the template's own lookup (`ImportTemplateWorkbook.LOOKUP_FORMULA`, including Excel shared-formula copies).
  - Any other formula is rejected.
- Question import (browser) maps "Skill Name"/"Tên Skill" to an ignored column, skips rows that hold only the lookup, and accepts the `Instructions`/`Hướng dẫn` sheet names.
- Org structure template: "1 = most junior" is corrected to "1 = most senior", which matches the seed and backend (rank 1 = Senior).

## Results
| Check | Result |
|---|---|
| `SingleSkillImportTest` (17, incl. template round-trip, old layout, foreign formula, lookup/lock/validation checks) | Passed |
| `CertificateImportServiceTest` (13, incl. VI/EN filled template round-trip, foreign formula) | Passed |
| `CertificateAuthoringServiceTest` (13) | Passed |
| `LayeredArchitectureTest` | 2 failures in `DemoCheckpointController`, `RuleAssessmentController` and the `failure`/`staff` handlers. These are pre-existing and not touched by this change. |
| Frontend `oxlint` on changed files | Passed |
| Frontend `tsc -b` | Only the pre-existing `vite-plugin-node-polyfills` missing-module error |
| Vitest question-bank + org-structure suites | 34 failed / 22 passed, identical with the original `QuestionBankWorkspace.tsx`, so pre-existing |
| Generated files inspected (Quick Look + openpyxl): Instructions layout, styles, cached lookup values (Skill Name, Module Title) | Passed |
| `ModuleZipImportPersistenceTest` (Testcontainers) | Not run: stopped after >10 min |
| Playwright UI check of download links / question upload | Not run |
| Manual check in Excel: dropdowns, stop errors, protection | Not run |
