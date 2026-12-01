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
