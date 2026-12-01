# Report 5 — Test evidence

| Folder | Content |
| --- | --- |
| [test-cases/](./test-cases) | Test case definitions and decision tables (UTCIDs). |
| [excel/](./excel) | Report 5 workbook with test values, P/F results and executed dates. |
| [evidence/](./evidence) | Recorded videos, per-UTCID screenshots and Playwright `results.json`. |

## TC-WF01 — Organization registration

| TC | Function | UTCIDs | Result | Video |
| --- | --- | --- | --- | --- |
| TC-WF01-F01 | Registration | 01–10 | 10 Passed | [TC-WF01-F01.webm](./evidence/TC-WF01/videos/TC-WF01-F01.webm) |
| TC-WF01-F02 | Email verification | 01–07 | 7 Passed | [TC-WF01-F02.webm](./evidence/TC-WF01/videos/TC-WF01-F02.webm) |
| TC-WF01-F03 | MFA enrollment | 01–08 | 8 Passed | [TC-WF01-F03.webm](./evidence/TC-WF01/videos/TC-WF01-F03.webm) |

Last run: 2026-11-30, Playwright `25 passed (6.4m)`.

- Test cases: [TC-WF01-organization-registration.md](./test-cases/TC-WF01-organization-registration.md)
- Workbook: [Report5_TC-WF01_Unit Test.xlsx](./excel/Report5_TC-WF01_Unit%20Test.xlsx)
- Screenshots: [evidence/TC-WF01/screenshots](./evidence/TC-WF01/screenshots). The names follow `TC-WF01-F0x-UTCIDnn.png`; `*-email.png` shows the received verification email.

### What the videos show

- Each TC has one video. Before every UTCID, a card shows its **input** and **expected** outcome for a few seconds.
- After the actions, the element that proves the outcome is outlined in green: the error alert and the invalid field, the next-step heading, the recovery codes or the email code. A green **PASS** banner restates the expected outcome. Banners appear only after the assertions have passed.
- Verification codes are read from the actual email delivered to the Mailpit test inbox. The email is opened in the video before the code is entered.
- F01 runs its validation-only UTCIDs (04, 05, 07–10) before 01–03 and 06. This keeps the precondition "Login email is not registered" true for `hoangsusp@gmail.com`.
- Recovery codes and the authenticator setup key are blurred.

### How to run

1. Start the isolated registration-test stack from the repository root. The keys and passwords are synthetic and for tests only. `compose.dev.yml` disables email verification and MFA by default, so they are enabled here.

   ```powershell
   $env:REGISTRATION_TEST_ENCRYPTION_KEY = [Convert]::ToBase64String([byte[]](1..32))
   $env:REGISTRATION_TEST_HMAC_KEY = [Convert]::ToBase64String([byte[]](33..64))
   $env:DB_PASSWORD = 'registration-test-only'; $env:NEO4J_PASSWORD = 'registration-test-only'
   $env:EMAIL_VERIFICATION_ENABLED = 'true'; $env:REGISTRATION_EMAIL_VERIFICATION_ENABLED = 'true'
   $env:MFA_ENABLED = 'true'; $env:REGISTRATION_MFA_ENABLED = 'true'
   # Only if minio/minio cannot be pulled: $env:MINIO_IMAGE = 'localtest/adapt-learn-graph-minio:RELEASE.2025-04-22T22-12-26Z'
   docker compose -p adapt-learn-graph-registration-test -f compose.dev.yml -f compose.registration-test.yml up --build -d
   ```

2. Run from `frontend`.

   ```powershell
   $env:SYSTEM_TEST_BASE_URL = 'http://127.0.0.1:8089'; $env:REGISTRATION_TEST_INBOX_URL = 'http://127.0.0.1:8026'
   npx playwright test --config=playwright.report5-wf01.config.ts
   ```

   Optional settings:
   - `REPORT5_HEADED=1` shows the browser.
   - `REPORT5_SLOWMO` sets the delay between actions in ms (default 250).
   - `REPORT5_PAUSE` sets how long the card and PASS banner stay on screen in ms (default 3000).

The run replaces `evidence/TC-WF01`. Raw Playwright artifacts and traces stay in `frontend/test-results/report5-wf01` (git-ignored).

Spec: [REPORT5-WF01-registration.spec.ts](../../../frontend/system-tests/REPORT5-WF01-registration.spec.ts). Config: [playwright.report5-wf01.config.ts](../../../frontend/playwright.report5-wf01.config.ts).

### Notes and limits

- Emails go to the Mailpit test inbox (http://127.0.0.1:8026); nothing is delivered to the real Gmail mailbox.
- Before each run, registrations left on the **isolated test database** by previous runs are renamed, not deleted. This applies to `hoangsusp@gmail.com`, `hoangsusp+tc02@gmail.com`, `hoangsusp+tc03@gmail.com` and the workspace address `acme-learning`, so the same values can be registered again.
- F02 UTCID07 simulates the 10-minute expiry by setting `expires_at` on the test database.
- Each run makes 4 signup attempts. The server allows 10 per hour per address, so run at most about 2 times per hour.

---

## TC-WF02 — Target Role & Competency Ontology

| TC | Function | UTCIDs | Result | Video |
| --- | --- | --- | --- | --- |
| TC-WF02-F01 | Create competency | 01–09 | 9 Passed | [TC-WF02-F01.webm](./evidence/TC-WF02/videos/TC-WF02-F01.webm) |
| TC-WF02-F02 | Edit competency | 01–09 | 9 Passed | [TC-WF02-F02.webm](./evidence/TC-WF02/videos/TC-WF02-F02.webm) |
| TC-WF02-F03 | Search & filter competencies | 01–09 | 9 Passed | [TC-WF02-F03.webm](./evidence/TC-WF02/videos/TC-WF02-F03.webm) |
| TC-WF02-F04 | Delete competency (integrity guard) | 01–06 | 6 Passed | [TC-WF02-F04.webm](./evidence/TC-WF02/videos/TC-WF02-F04.webm) |
| TC-WF02-F05 | Create micro-skill | 01–10 | 10 Passed | [TC-WF02-F05.webm](./evidence/TC-WF02/videos/TC-WF02-F05.webm) |
| TC-WF02-F06 | Update micro-skill | 01–10 | 10 Passed | [TC-WF02-F06.webm](./evidence/TC-WF02/videos/TC-WF02-F06.webm) |
| TC-WF02-F07 | Delete micro-skill (reference guard) | 01–06 | 6 Passed | [TC-WF02-F07.webm](./evidence/TC-WF02/videos/TC-WF02-F07.webm) |
| TC-WF02-F08 | Search & filter micro-skills | 01–07 | 7 Passed | [TC-WF02-F08.webm](./evidence/TC-WF02/videos/TC-WF02-F08.webm) |
| TC-WF02-F09 | Create directed skill prerequisite | 01–08 | 8 Passed | [TC-WF02-F09.webm](./evidence/TC-WF02/videos/TC-WF02-F09.webm) |
| TC-WF02-F10 | Create target role & assign expert | 01–07 | 7 Passed | [TC-WF02-F10.webm](./evidence/TC-WF02/videos/TC-WF02-F10.webm) |
| TC-WF02-F11 | Edit target role (`DRAFT`/`STAGED`) | 01–07 | 7 Passed | [TC-WF02-F11.webm](./evidence/TC-WF02/videos/TC-WF02-F11.webm) |
| TC-WF02-F12 | Expert configure role requirements | 01–08 | 8 Passed | [TC-WF02-F12.webm](./evidence/TC-WF02/videos/TC-WF02-F12.webm) |
| TC-WF02-F13 | L&D review with revision feedback (`2–500` chars) | 01–05 | 5 Passed | [TC-WF02-F13.webm](./evidence/TC-WF02/videos/TC-WF02-F13.webm) |
| TC-WF02-F14 | Expert reconfigure `REJECTED` role | 01–08 | 8 Passed | [TC-WF02-F14.webm](./evidence/TC-WF02/videos/TC-WF02-F14.webm) |
| TC-WF02-F15 | Unpublish target role (active-learner warning) | 01–05 | 5 Passed | [TC-WF02-F15.webm](./evidence/TC-WF02/videos/TC-WF02-F15.webm) |
| TC-WF02-F16 | Approve & publish target role (per-level guard) | 01–05 | 5 Passed | [TC-WF02-F16.webm](./evidence/TC-WF02/videos/TC-WF02-F16.webm) |
| TC-WF02-F17 | Create successor/next version draft | 01–06 | 6 Passed | [TC-WF02-F17.webm](./evidence/TC-WF02/videos/TC-WF02-F17.webm) |
| TC-WF02-F18 | View interactive ontology graph | 01–07 | 7 Passed | [TC-WF02-F18.webm](./evidence/TC-WF02/videos/TC-WF02-F18.webm) |
| TC-WF02-F19 | Link micro-skills on canvas | 01–05, 07 | 6 Passed | [TC-WF02-F19.webm](./evidence/TC-WF02/videos/TC-WF02-F19.webm) |
| TC-WF02-F20 | Link competency with micro-skill on canvas | 01–02, 04–05, 07 | 5 Passed | [TC-WF02-F20.webm](./evidence/TC-WF02/videos/TC-WF02-F20.webm) |

Last run: 2026-12-01 on Docker (`http://127.0.0.1:8088`), Playwright `143 passed (0 failed, 0 unexpected errors)`.

- Test cases: [TC-WF02-target-role-and-ontology.md](./test-cases/TC-WF02-target-role-and-ontology.md)
- Workbook: [Report5_TC-WF02_Unit Test.xlsx](./excel/Report5_TC-WF02_Unit%20Test.xlsx)
- Screenshots: [evidence/TC-WF02/screenshots](./evidence/TC-WF02/screenshots). The names follow `TC-WF02-Fxx-UTCIDnn.png` (143 screenshots).
- Results JSON: [evidence/TC-WF02/results.json](./evidence/TC-WF02/results.json).

### What the videos show

- Each TC has one video (`TC-WF02-F01.webm` – `TC-WF02-F20.webm`), slowed to 0.5× playback speed for comfortable review. Before every UTCID, a card shows its **input** conditions and **expected** return/exception/log outcome.
- After the UI actions complete, the element that proves the outcome is outlined in green (the created/updated catalog row, validation dialog/toast, disabled guard button, filtered table/empty state, role configuration modal, or interactive ontology canvas), and a green **PASS** banner restates the expected outcome. Banners appear only after the assertions have passed.
- Every UTCID executes against the real frontend served by Docker (`http://127.0.0.1:8088`) with deterministic API state managed per TC (`wf02MockHarness.ts`) so duplicate-code (`409`), integrity-guard (`409`), cycle-detection (`409`), active-learner warning, and per-level publish validation scenarios are 100% reproducible without mutating seeded database records.

### How to run TC-WF02 evidence

1. Start the development stack from the repository root (`compose.dev.yml` serves the web app on `http://127.0.0.1:8088`):

   ```powershell
   docker compose -f compose.dev.yml up -d
   ```

2. Run from `frontend`:

   ```powershell
   $env:SYSTEM_TEST_BASE_URL = 'http://127.0.0.1:8088'
   $env:REPORT5_SLOWMO = '500'
   $env:REPORT5_PAUSE = '3000'
   npx playwright test --config=playwright.report5-wf02-evidence.config.ts
   ```

   Optional settings:
   - `REPORT5_HEADED=1` shows the browser.
   - `REPORT5_SLOWMO` sets the delay between actions in ms (default 500).
   - `REPORT5_PAUSE` sets how long the card and PASS banner stay on screen in ms (default 3000).
   - `REPORT5_KEEP_EVIDENCE=1` preserves existing videos/screenshots when re-running a subset with `-g`.

The run replaces `evidence/TC-WF02` (unless `REPORT5_KEEP_EVIDENCE=1`). Raw Playwright artifacts and traces stay in `frontend/test-results/report5-wf02` (git-ignored).

Spec: [REPORT5-WF02-unit-tests.spec.ts](../../../frontend/system-tests/REPORT5-WF02-unit-tests.spec.ts). Config: [playwright.report5-wf02-evidence.config.ts](../../../frontend/playwright.report5-wf02-evidence.config.ts).

### Notes and limits

- `TC-WF02-F15` and `TC-WF02-F16` execute the exact decision-table test values from their respective sheets in `Report5_TC-WF02_Unit Test.xlsx` (`F15` = Unpublish with active-learner warning; `F16` = Approve & Publish with per-level competency + micro-skill completeness check).
- `TC-WF02-F19` contains 6 active UTCIDs (`01–05, 07`) and `TC-WF02-F20` contains 5 active UTCIDs (`01–02, 04–05, 07`), matching the populated columns in `Report5_TC-WF02_Unit Test.xlsx`.
- In `TC-WF02-F11` (Edit Target Role), Role Code is locked as an immutable identifier by the UI, so `UTCID02` (duplicate code) and `UTCID06` (empty code) verify that the Role Code input remains disabled and cannot be mutated.
