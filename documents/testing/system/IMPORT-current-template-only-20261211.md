# Import accepts only the current templates; Demo and Report 5 files converted — 2026-12-10/11

Scope: Module ZIP, Certificate and Question Bank Excel import. This follows [IMPORT-templates-linked-lookups-20261209](IMPORT-templates-linked-lookups-20261209.md), which kept the earlier layouts working.

## Change
| Import | Before | Now |
|---|---|---|
| Module (`ExcelLearningImport`, `ModuleImportTemplate`) | Accepted the current 7/6-column layout and earlier ones: 6/5 columns without lookups, a lessons sheet with a lesson reference, and loose header aliases such as `Skill Code or Name`, `Level` or `Type` | Headers must equal `MODULE_HEADERS`/`LESSON_HEADERS` in Vietnamese or English (whitespace and case ignored). Anything else gets "Template changed. Download the current ZIP template…" Lesson IDs are always `{moduleRef}_L{order}`. |
| Certificate (`CertificateImportService`) | Accepted the 6-column VI/EN template and the earlier 5-column English layout | Only the 6-column VI/EN template. The 5-column layout and any extra header get `CERTIFICATE_HEADERS_CHANGED`. |
| Question (`questionImportWorkbook.ts`, used by `QuestionBankWorkspace`) | Took any sheet name from a list including `InstructionsEN`, `HuongDan`, `DanhMuc`, `SkillCatalog` and `Knowledge levels`, and any of about 30 column aliases, including machine keys such as `prompt`, `optionA` and `skillId` | Allowed sheets are `Questions`, `Skills` and `Instructions`/`Hướng dẫn`. The header row must equal the 11 template headers in Vietnamese or English, with no extra non-empty header. Rows holding only the Skill Name lookup are skipped. Excel row numbers are kept for error messages. The UI already accepted only `.xlsx`. The JSON wording in `importIssueLocation` was removed. |

Field handling is unchanged: Skill Name and Module Title are read-only lookups and are never imported. Value rules (levels, types, true/false, A–D) are unchanged.

## Files converted to the current English templates (content unchanged)
Method: a temporary test, since deleted, built each workbook with the backend's own template code. Its inputs were `ModuleImportTemplate.create`, `CertificateImportService.template` and `QuestionImportTemplate.build`. Skills and per-level modes came from `Demo/04_MicroSkills_JavaBackend.xlsx`. Every original data cell was then copied into its new column. Module ZIPs keep every entry, its bytes and its order; only `module.xlsx` changed.

| File | Data rows | Cell-by-cell comparison with the original | Read by the new importer |
|---|---|---|---|
| `Demo/05_Learning_Modules_Java_Backend_Demo.zip` and folder `module.xlsx` (identical) | 40 modules, 80 lessons | Identical; 80 `.docx` byte-identical | Module preview: 40 modules, 80 lessons, 0 errors |
| `Demo/06_Certificates_Java_Backend.xlsx` | 8 | Identical | Certificate preview: 8 rows, 0 errors |
| `Demo/06a_Certificate_Conflict_OOP.xlsx` | 2 | Identical | 2 rows, 0 errors |
| `Demo/07_Question_Bank_Java_Backend.xlsx` | 288 | Identical, including answer positions | Question reader: 288 rows |
| `local/test/testdata/LM_01_valid_1_module.zip` | 1 / 2 | Identical | 1 module, 2 lessons, 0 errors |
| `local/test/testdata/LM_02_invalid_row.zip` | 2 / 4 | Identical | The intended single error on `TEST-NOSKILL-01` (row 3) |
| `local/test/testdata/SCA_01_import_and_submit.zip` | 2 / 4 | Identical | 2 modules, 4 lessons, 0 errors |
| `local/test/testdata/CRT_01_invalid_rows.xlsx` | 3 | Identical, including the empty name and `http://` URL | 3 rows parsed. The name/URL errors come from `CertificateAuthoringService.validate`, which was mocked here, so they were not exercised offline. |
| `local/test/testdata/QB_01_valid_3_questions.xlsx` | 3 | Identical | 3 rows |
| `local/test/testdata/QB_02_invalid_rows.xlsx` | 4 | Identical, including the blank prompt and `MS-UNKNOWN` | 4 rows, 1 blank prompt kept for the server to reject |

Each converted workbook has the template's Instructions and Skills sheets, the lookup formula and the dropdown validations. The comparison also checked that the 05 folder `module.xlsx` equals the one inside the ZIP.

Not converted: `local/test/tools/make_testdata.py` (untracked) still writes the earlier layout. Running it again would recreate files the importer now rejects.

## Results
| Check | Result |
|---|---|
| `SingleSkillImportTest` (17). The legacy-acceptance tests were replaced by `earlierTemplateLayoutsAreRejectedWithDownloadAgain`, covering 5 earlier layouts, and `englishTemplateHeadersAreAccepted` | Passed |
| `CertificateImportServiceTest` (16). It now builds the 6-column template and adds Vietnamese headers, rejection of the 5-column layout and of an extra column | Passed |
| `QuestionImportTemplateTest` (1), `ModuleZipImportApiTest` (1) | Passed |
| `ModuleZipImportPersistenceTest` (Testcontainers) | Blocked: stuck building the MinIO test image (`ImageFromDockerfile`) for 30 minutes, then stopped. No result. |
| Vitest `src/shared/components/question-bank` (`--testTimeout=30000`) | 49 passed, 1 failed. The failure is `QuestionId` "Copied to clipboard!" text; that test was not changed and is pre-existing. New `questionImportWorkbook.test.ts` (5) passed. `QuestionBankWorkspace.test.tsx` failed entirely before this change (no Router for `useSearchParams`); a `useSearchParams` mock was added so its import tests run. |
| `tsc -p tsconfig.app.json --noEmit`; `oxlint --deny-warnings` on changed files and specs | Passed |
| Playwright `IMPORT-current-template-only` on the 8088 stack (API rebuilt with this change; 3/3 passed, preview only, confirm/submit requests blocked by the spec) | **Modules** (Mekong Expert): original 05 ZIP shows "Template changed"; converted ZIP reaches the row preview. **Certificates** (Mekong Expert): original 06 shows "Download the current template again…"; converted 06 reaches the row check. **Questions** (Lotus Expert): original 07 is refused in the browser with no `/imports/preview` request; converted 07 gets a 200 preview with 288 rows, all reported as "Select a currently active approved MicroSkill" at Excel rows 2… because the seed organizations have no Java backend Skills. Screenshots M1/M2, C1/C2, Q1/Q2 are in Playwright's `test-results` (not committed). |
| Playwright `REQ-014-question-bank` (updated to upload the current template) | Skipped: it runs only against the dedicated fixture stack (`baseURL` 8098), which was not running |
| Playwright `REQ-014-bank-ui-desktop` (updated) | 4 failed before reaching import. The test opens the `workspace-development` workspace, which is absent on a stack with dev seed disabled, and expects the hint "Enter a question prompt to save a draft.", which no longer exists in the code. Pre-existing. |
| Playwright `REQ-014-post-import-preview` (updated) | Failed before import: it opens `/workspace/import-preview/expert/assessment-bank`, a route that no longer exists. Pre-existing. |

Stack: `alg-report5-an` api and neo4j had been OOM-killed (exit 137). Neo4j was restarted unchanged. The api image was rebuilt and the container recreated with the stack's previous settings: ports 18080/8088/15438/7476/7689, test passwords, initial-pathway worker and dev seed disabled. The original override file was no longer present and was recreated from the running containers' configuration.

Known stale specs, not changed: `REQ-013-module-ui-m1-live` and `REQ-013-learning-content` build standalone XLSX with `moduleId`/`teachings` columns. The importer rejected those before this change.
