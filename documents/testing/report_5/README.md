# Report 5 — Test evidence

Step-by-step guide (test design → automation → evidence → Excel workbooks): [Report5_Testing_Guide.md](./Report5_Testing_Guide.md).

| Folder | Content |
| --- | --- |
| [TC-WF01/](./TC-WF01) | WF01 functional & backend unit test case specifications (per feature). |
| [TC-WF02/](./TC-WF02) | WF02 functional & backend unit test case specifications (per feature). |
| [excel/](./excel) | Report 5 workbook with test values, P/F results and executed dates. |
| [evidence/](./evidence) | Recorded videos, per-UTCID screenshots and Playwright `results.json`. |
| [An/](./An) | WF-03 Learning Module & WF-04 Question Bank: 47 Report 5 test cases, workbooks and generated Markdown (Nguyễn Trần Việt An). |

## WF-05 Report 5 — Trần An Quốc

[WF-05 workbooks and test cases](./Quoc/README.md) · [Revision 2 run results](./evidence/TC-WF05/runs/2026-12-05-revision-2/README.md) · [Revision 1 run results](./evidence/TC-WF05/runs/2026-12-05-revision-1/README.md).

## TC-WF05 — Seven feature videos and E2E

The seven feature videos were recorded on 2026-12-03; E2E was completed on 2026-12-04 against the real local Docker UI, authenticated APIs and persistence. The Test Report defines the functional cases; BM04 supplies state-code cross-references.

| Feature | Cases | Video |
| --- | --- | --- |
| Baseline assessment | F01–F03 | [Baseline](./evidence/TC-WF05/videos/TC-WF05-baseline-assessment.webm) |
| Role selection | F04–F06 | [Role selection](./evidence/TC-WF05/videos/TC-WF05-role-selection.webm) |
| Pathway generation and review | F07–F09; S04 | [Pathway](./evidence/TC-WF05/videos/TC-WF05-pathway-generation-and-review.webm) |
| Adaptive learning | F10–F12 | [Adaptive learning](./evidence/TC-WF05/videos/TC-WF05-adaptive-learning.webm) |
| Skill provision and assessment | F13–F15 | [Skill assessment](./evidence/TC-WF05/videos/TC-WF05-skill-provision-and-assessment.webm) |
| RIASEC | F16–F18 | [RIASEC and Local AI](./evidence/TC-WF05/videos/TC-WF05-riasec.webm) |
| Certificate submission and review | F19–F20 | [Certificates](./evidence/TC-WF05/videos/TC-WF05-certificate-submission-and-review.webm) |
| Complete pathway through learning, assessments and certificate approval | TC-WF05-E01 | [E2E — Passed, 8 min](./evidence/TC-WF05/videos/TC-WF05-e2e.webm) |

[Screenshots](./evidence/TC-WF05/screenshots) and [results.json](./evidence/TC-WF05/results.json) accompany the eight videos (67 screenshots in total, including 14 E2E screenshots and four S04 retry screenshots). Outcome-verification segments reopen saved results after loading finishes. Some videos join actual recording segments. E01 follows the same learner and pathway throughout four segments, including read-only final verification; it is not a single uninterrupted take. Task-created recording scripts, downloads and intermediate runs are removed after artifact validation.

E01 uses the explicit development learner `WF05 E2E Learner 20261204`; only its identity and valid Employee membership were prepared as fixtures. Baseline diagnoses CORE02 Foundation, FS03 Foundation and the FS12 Intermediate certificate gap. After the first Skill passes, the second paper passes MAIN but fails CORE01 Advanced with some correct answers, creating a required supplementary step. Certificate approval, actual supplementary learning/assessment and a fresh full MAIN assessment resolve all four requirements. The pathway reaches Completed without bypass; Overview shows 4/4 steps and history retains completion. Final checks preserve the Baseline and earlier failing result and verify one official evidence record per qualifying source. No learner outcomes are seeded. Historical records and earlier setup attempts remain preserved, and hashes confirm the seven earlier video files are unchanged.

Controlled development inputs include mandatory assessment questions, real staff-approved assessment settings, one released content successor and a synthetic certificate attachment. Outcomes are produced through the real application; no request mocks or database outcome seeding are used. Historical attempts, reviews and achievements are retained. The Role and Adaptive scenarios additionally verify preservation of non-empty achievement history, which the initial Baseline pilot did not exercise.

State evidence now covers S01–S07. The S04 supplement recorded on 2026-12-04 starts at 02:57 in the Pathway video (updated total: 04:05). A scoped transient PostgreSQL statement cancellation makes the real application record `FAILED_RETRYABLE`; Employee then clicks Retry on the UI and the same request returns to `PENDING` and reaches `SUCCEEDED`. Persistence retains both generation runs, one explicit retry event and one published revision. Temporary actor/request locks affect only the dedicated test learner and are released; no application code, schema or stored generation state is manually changed. Existing approval/rejection footage remains intact. This is functional-scenario evidence, not a claim that every unit decision-table combination has been rerun.

## TC-WF03 / TC-WF04 — Learning Module & Question Bank

| Scope | Test cases | Result | Run date | Video |
| --- | --- | --- | --- | --- |
| Unit + API integration + state transitions (backend) | TC-WF03/WF04-UT01..UT09, IT01..IT06, STT01 | 32 Passed | 2026-12-05 | No video; [surefire](./evidence/TC-WF03-04/surefire) |
| WF-03 system tests (FR-WF03-01..03, 2 use cases each) | TC-WF03-ST01 – ST06 | 6 Passed | 2026-12-05 | [TC-WF03-system-tests.webm](./evidence/TC-WF03-04/videos/TC-WF03-system-tests.webm) (3.3 min) |
| WF-04 system tests (FR-WF04-01..03, 2 use cases each) | TC-WF04-ST01 – ST06 | 6 Passed | 2026-12-05 | [TC-WF04-system-tests.webm](./evidence/TC-WF03-04/videos/TC-WF04-system-tests.webm) (3.3 min) |
| WF-03 / WF-04 end-to-end | TC-WF03-E2E01, TC-WF04-E2E01 | 2 Passed | 2026-12-05 | [TC-WF03-E2E01.webm](./evidence/TC-WF03-04/videos/TC-WF03-E2E01.webm), [TC-WF04-E2E01.webm](./evidence/TC-WF03-04/videos/TC-WF04-E2E01.webm) |
| NFR-P03 concurrent learning | TC-WF03-NFR01 | **1 Failed** (`DEF-WF03-01`, PostgreSQL deadlock → HTTP 5xx under concurrent progress + answers; data integrity held) | 2026-12-05 | No video; [measurement report](./An/NFRs/WF-03_NFR_Test_Cases.md) |

Total 47 test cases: 46 Passed, 1 Failed. See the [run log](./evidence/TC-WF03-04/run-log-2026-12-05.md) and the [checklist](./An/WF-03-04_Test_Checklist.md).

## TC-WF01 — Organization onboarding

| Feature | Test cases | Result | Run date | Video |
| --- | --- | --- | --- | --- |
| Organization Registration | TC-WF01-F01, TC-WF01-F02, TC-WF01-F03 | 3 Passed | 2026-12-03 | [TC-WF01-organization-registration.webm](./evidence/TC-WF01/videos/TC-WF01-organization-registration.webm) (1 min 42 s) |
| Subscription Selection | TC-WF01-F04, TC-WF01-F05, TC-WF01-F06 | 3 Passed | 2026-12-03 | [TC-WF01-subscription-selection.webm](./evidence/TC-WF01/videos/TC-WF01-subscription-selection.webm) (1 min 15 s) |
| WF-01 system tests (FR-WF01-01..08, 2 use cases each) | TC-WF01-ST01 – TC-WF01-ST16 | 16 Passed | 2026-12-04 | [TC-WF01-system-tests.webm](./evidence/TC-WF01/videos/TC-WF01-system-tests.webm) (20.2 min) |
| WF-01 end-to-end onboarding | TC-WF01-E2E01 | 1 Passed | 2026-12-04 | [TC-WF01-E2E01.webm](./evidence/TC-WF01/videos/TC-WF01-E2E01.webm) (2.9 min) |
| NFR-P01 response time | TC-WF01-NFR01 | 1 Passed | 2026-12-04 | No video; [measurement report](./Hoang/NFRs/TC-WF01-NFR01-response-time.md) |

Last run: 2026-12-03, Playwright `6 passed (3.1m)` for F01–F06; 2026-12-04 for ST01–ST16, E2E01 and NFR01 ([run log](./evidence/TC-WF01/run-log-2026-12-04.md)). The full WF-01 Report 5 set (59 test cases) is in [Hoang](./Hoang/WF-01_Test_Checklist.md).

- Test cases: Part 1 of [TC-WF01-organization-registration.md](./TC-WF01/TC-WF01-organization-registration.md#1-functional-test-cases) and [TC-WF01-subscription-selection.md](./TC-WF01/TC-WF01-subscription-selection.md#1-functional-test-cases)
- Backend unit test specification: [Part 2 of TC-WF01-organization-registration.md](./TC-WF01/TC-WF01-organization-registration.md#2-unit-test-cases-backend) (`UT-WF01-01` – `UT-WF01-11`, 109 UTCIDs, not yet executed)
- Workbook: [Report5_TC-WF01_Unit Test.xlsx](./excel/Report5_TC-WF01_Unit%20Test.xlsx)
- Results JSON: [evidence/TC-WF01/results.json](./evidence/TC-WF01/results.json)

| Test case | Expected result | Screenshot |
| --- | --- | --- |
| TC-WF01-F01 | The **Verify your email** page is displayed for `hoangsusp@gmail.com`. | [TC-WF01-F01-verify-email-page.png](./evidence/TC-WF01/screenshots/TC-WF01-F01-verify-email-page.png) |
| TC-WF01-F01 | The email "Verify your Adapt-Learn-Graph registration" is received with a six-digit code. | [TC-WF01-F01-verification-email.png](./evidence/TC-WF01/screenshots/TC-WF01-F01-verification-email.png) |
| TC-WF01-F02 | The email is verified and the **Set up your authenticator** page is displayed. | [TC-WF01-F02-set-up-authenticator-page.png](./evidence/TC-WF01/screenshots/TC-WF01-F02-set-up-authenticator-page.png) |
| TC-WF01-F03 | 10 recovery codes are displayed (blurred). | [TC-WF01-F03-recovery-codes.png](./evidence/TC-WF01/screenshots/TC-WF01-F03-recovery-codes.png) |
| TC-WF01-F03 | **Registration complete** shows the entered organization and administrator details. | [TC-WF01-F03-registration-complete.png](./evidence/TC-WF01/screenshots/TC-WF01-F03-registration-complete.png) |
| TC-WF01-F03 | The subscription plans page `/guest/plans` is opened. | [TC-WF01-F03-subscription-plans.png](./evidence/TC-WF01/screenshots/TC-WF01-F03-subscription-plans.png) |
| TC-WF01-F04 | **Choose a plan for your team** is displayed at `/guest/plans`. | [TC-WF01-F04-plans-page.png](./evidence/TC-WF01/screenshots/TC-WF01-F04-plans-page.png) |
| TC-WF01-F04 | Starter `4.900 VND`, Growth `12.250 VND` and Enterprise `24.500 VND`, each with **Total for 1 month**, 20 / 50 / 200 employee accounts and a **Select** button. | [TC-WF01-F04-plan-cards.png](./evidence/TC-WF01/screenshots/TC-WF01-F04-plan-cards.png) |
| TC-WF01-F05 | **Confirm purchase terms** shows Starter, `1 month · 20 employee accounts` and `4.900 VND`. | [TC-WF01-F05-confirm-purchase-terms.png](./evidence/TC-WF01/screenshots/TC-WF01-F05-confirm-purchase-terms.png) |
| TC-WF01-F05 | After closing, the plan list is still shown and no payment order is created. | [TC-WF01-F05-dialog-closed.png](./evidence/TC-WF01/screenshots/TC-WF01-F05-dialog-closed.png) |
| TC-WF01-F06 | Redirect to `/guest/checkout?order=<orderId>`. The page shows **Payment details** for Starter, an **Order total** of `4.900 VND` and **Complete your payment**. | [TC-WF01-F06-checkout-page.png](./evidence/TC-WF01/screenshots/TC-WF01-F06-checkout-page.png) |
| TC-WF01-F06 | Reloading `/guest/plans` shows the same order instead of the plan list. | [TC-WF01-F06-plans-shows-order.png](./evidence/TC-WF01/screenshots/TC-WF01-F06-plans-shows-order.png) |

### What the videos show

Each feature has one video, with one section per functional test case.

1. An opening card lists the test cases in the video.
2. Each test case opens with a **section card** ("Section n of 3"). The card shows the pre-conditions, test data and expected results.
3. Each procedure step runs with a **step caption** in the bottom-left corner.
4. After Playwright's assertions pass, the element that proves an expected result is outlined in green. A **"✔ Expected"** banner restates the result.
5. A **PASSED summary card** pauses the video before the next test case starts.

Other details:

- **Sequential cases within a feature.** The test cases of one feature run in one browser session, in order. In Organization Registration, the state left by F01 satisfies the stated pre-conditions of F02, and the state left by F02 satisfies those of F03.
- **Independent features.** Each feature video starts from its own pre-condition, not from another video. For Subscription Selection, a completed registration for `hoangsusp@gmail.com` (Acme Learning, email verified, authenticator enrolled, recovery codes saved) is created through the real registration UI in an unrecorded browser. Its session is then loaded into the recorded browser.
- **Verification email.** The code is read from the actual email delivered to the Mailpit test inbox. The email is opened in the video before the code is entered.
- **Authenticator code.** The TOTP code is computed from the manual setup key, simulating the authenticator app. The setup key, the QR code and the recovery codes are blurred.

### How to run

1. Start the isolated registration-test stack from the repository root. The keys and passwords are synthetic and for tests only. `compose.dev.yml` disables email verification and MFA by default, so they are enabled here. `compose.payos-offline-test.yml` makes payOS count as configured without contacting it (see the payOS note below).

   ```powershell
   $env:REGISTRATION_TEST_ENCRYPTION_KEY = [Convert]::ToBase64String([byte[]](1..32))
   $env:REGISTRATION_TEST_HMAC_KEY = [Convert]::ToBase64String([byte[]](33..64))
   $env:DB_PASSWORD = 'registration-test-only'; $env:NEO4J_PASSWORD = 'registration-test-only'
   $env:EMAIL_VERIFICATION_ENABLED = 'true'; $env:REGISTRATION_EMAIL_VERIFICATION_ENABLED = 'true'
   $env:MFA_ENABLED = 'true'; $env:REGISTRATION_MFA_ENABLED = 'true'
   # Only if minio/minio cannot be pulled (see the MinIO note below):
   # $env:MINIO_IMAGE = 'localtest/adapt-learn-graph-minio:stub'
   docker compose -p adapt-learn-graph-registration-test -f compose.dev.yml -f compose.registration-test.yml -f compose.payos-offline-test.yml up --build -d
   ```

2. Run from `frontend`:

   ```powershell
   npx playwright install ffmpeg   # once; video recording needs it
   $env:SYSTEM_TEST_BASE_URL = 'http://127.0.0.1:8089'; $env:REGISTRATION_TEST_INBOX_URL = 'http://127.0.0.1:8026'
   npx playwright test --config=playwright.evidence-wf01.config.ts
   ```

   To record only one feature, add its spec name, for example `EVIDENCE-WF01-subscription-selection`. Note that `results.json` then contains only that feature.

   Optional settings:
   - `EVIDENCE_HEADED=1` shows the browser.
   - `EVIDENCE_SLOWMO` sets the delay between actions in ms (default 300).
   - `EVIDENCE_PAUSE` sets how long cards and banners stay on screen in ms (default 3000; section cards stay twice as long).

The run overwrites the videos, screenshots and `results.json` in `evidence/TC-WF01`. Raw Playwright artifacts and traces stay in `frontend/test-results/evidence-wf01` (git-ignored).

Specs: [EVIDENCE-WF01-organization-registration.spec.ts](../../../frontend/system-tests/EVIDENCE-WF01-organization-registration.spec.ts) and [EVIDENCE-WF01-subscription-selection.spec.ts](../../../frontend/system-tests/EVIDENCE-WF01-subscription-selection.spec.ts). Shared code: [evidenceRecorder.ts](../../../frontend/system-tests/evidenceRecorder.ts) and [evidenceSetup.ts](../../../frontend/system-tests/evidenceSetup.ts). Config: [playwright.evidence-wf01.config.ts](../../../frontend/playwright.evidence-wf01.config.ts).

### Notes and limits

- Emails go to the Mailpit test inbox (http://127.0.0.1:8026); nothing is delivered to the real Gmail mailbox.
- Before each feature, any earlier account for `hoangsusp@gmail.com` on the **isolated test database** is renamed, not deleted, so the address can be registered again.
- The server allows 10 signup attempts per hour per address. A full run makes 2 attempts (one per feature).
- **Offline payOS.** No real payment is made and no request reaches payOS:
  - [compose.payos-offline-test.yml](../../../compose.payos-offline-test.yml) gives the API synthetic payOS credentials, so payOS counts as enabled and configured.
  - It also points `api-merchant.payos.vn` to the container itself, so every payOS call fails locally.
  - Payment orders are created as in production, but the checkout link is never created. The order therefore stays in **Creating checkout** and no **Open payOS checkout** button appears. TC-WF01-F06 only requires the order, the **Payment details** and the **Complete your payment** card, so it is not affected.
- **MinIO stub.** Registration and subscriptions do not use MinIO. If `minio/minio` cannot be pulled, build a local image that only answers the MinIO health check and pass it as `MINIO_IMAGE`. The image is `alpine:3.22` with `busybox-extras` running `httpd -f -p 9000`, serving a `minio/health/live` file.
- The earlier per-UTCID evidence spec ([REPORT5-WF01-registration.spec.ts](../../../frontend/system-tests/REPORT5-WF01-registration.spec.ts), config `playwright.report5-wf01.config.ts`) still exists. It writes to the same `evidence/TC-WF01` folder, so running it replaces this evidence.

---

## TC-WF02 — Target Role & Competency Ontology

### Report 5 WF-02 Test Suite (Nguyễn Anh Khôi — `SE192491`, 31/31 Passed)

The full WF-02 Report 5 set (31 test cases) is in [Khoi](./Khoi/WF-02_Test_Checklist.md) ([run log](./evidence/TC-WF02/run-log-2026-12-05.md)).

| Scope | Test cases | Result | Run date | Evidence |
| --- | --- | --- | --- | --- |
| Backend UT + IT + STT (Spring + Testcontainers Neo4j) | `TC-WF02-UT01`–`UT12`, `TC-WF02-IT01`–`IT08`, `TC-WF02-STT01` | 176 tests, 0 failures | 2026-12-05 | [Unit-Test](./Khoi/Unit-Test/WF-02_Unit_Test_Cases.md), [API-Integration](./Khoi/API-Integration/WF-02_API_Integration_Test_Cases.md), [State-Transitions](./Khoi/State-Transitions/WF-02_State_Transition_Test_Cases.md) |
| WF-02 system tests (`FR-WF02-01`..`04`, 2 use cases each) | `TC-WF02-ST01` – `TC-WF02-ST08` | 8 Passed | 2026-12-05 | [TC-WF02-system-tests.webm](./evidence/TC-WF02/videos/TC-WF02-system-tests.webm) (3.7 min) |
| WF-02 end-to-end ontology & role flow | `TC-WF02-E2E01` | 1 Passed | 2026-12-05 | [TC-WF02-E2E01.webm](./evidence/TC-WF02/videos/TC-WF02-E2E01.webm) (1.9 min) |
| `NFR-P02` Neo4j query latency | `TC-WF02-NFR01` | 1 Passed | 2026-12-05 | No video; [measurement report](./Khoi/NFRs/TC-WF02-NFR01-response-time.md) |

Workbooks: [SEP490_Report5_Test_Cases_WF02_Khoi.xlsx](./Khoi/SEP490_Report5_Test_Cases_WF02_Khoi.xlsx) and [SEP490_Report5_Unit_Test_WF02_Khoi.xlsx](./Khoi/SEP490_Report5_Unit_Test_WF02_Khoi.xlsx).

### Earlier functional evidence (TC-WF02-F01 – F20)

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

- Test cases (Functional + Backend Unit Tests):
  - [TC-WF02-competency-management.md](./TC-WF02/TC-WF02-competency-management.md) (`TC-WF02-F01` – `TC-WF02-F04`)
  - [TC-WF02-micro-skill-management.md](./TC-WF02/TC-WF02-micro-skill-management.md) (`TC-WF02-F05` – `TC-WF02-F08`)
  - [TC-WF02-skill-prerequisites.md](./TC-WF02/TC-WF02-skill-prerequisites.md) (`TC-WF02-F09`)
  - [TC-WF02-target-role-management.md](./TC-WF02/TC-WF02-target-role-management.md) (`TC-WF02-F10` – `TC-WF02-F17`)
  - [TC-WF02-ontology-graph.md](./TC-WF02/TC-WF02-ontology-graph.md) (`TC-WF02-F18` – `TC-WF02-F20`)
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
