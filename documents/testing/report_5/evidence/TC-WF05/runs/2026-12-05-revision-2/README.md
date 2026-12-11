UI media from this historical run have been superseded and removed; raw result metadata remains for traceability.

# WF-05 — Report 5 revision 2

Trần An Quốc · 2026-12-05 (UTC+7) · `review-2-198-gc34efc87` with local test changes.

## 1. Automated tests

| Test group | Passed | Evidence |
| :--- | ---: | :--- |
| Unit | 18/18 | [JUnit report](TEST-com.adaptlearngraph.services.Report5Wf05UnitTest.xml) |
| API integration | 12/12 | [JUnit report](TEST-com.adaptlearngraph.services.Report5Wf05ApiIntegrationTest.xml) |
| State transitions | 7/7 | [JUnit report](TEST-com.adaptlearngraph.services.Report5Wf05StateTransitionIntegrationTest.xml) |

The backend run finished with 37 Passed, 0 Failed and 0 Skipped. It used Java 21 and Docker PostgreSQL Testcontainers.

## 2. Browser test environment

The WF-05 demos and browser tests used a local staging environment, `sep490-report5-wf05-r2`, on web port `28088`. Its initial data came from stopped development volumes mounted read-only during the copy. The copied database contained 1,236 question mappings. The backend ran the current build with migrations applied to the copy. Mail and payments were disabled. New Employee accounts started with empty learning histories. The Role change case uses an Employee with existing official evidence.

## 3. Chromium results

Open a case in the [System list](../../../../Quoc/System-Test/WF-05_System_Test_Cases.md) or [E2E case](../../../../Quoc/E2E-WF-Test/WF-05_E2E_WF_Test_Cases.md) to find its source and recording. [NFR-P04 measurements](NFR-P04-measurements.json) include five timed runs after one practice run. The median was 1,248 ms to generate a pathway and 62 ms to save the result of an approved certificate.

<!-- Browser result summary -->

**Verified in revision 2:** 14/14 browser cases and 51/51 cases overall.

[Full Chromium run](playwright-revision-2-z-final-complete.json) passed all 14 cases with zero failures or skips.

| Verified case | Report |
| :--- | :--- |
| `TC-WF05-E2E01` | [Playwright JSON](playwright-revision-2-z-final-complete.json) |
| `TC-WF05-NFR01` | [Playwright JSON](playwright-revision-2-z-final-complete.json) |
| `TC-WF05-ST01` | [Playwright JSON](playwright-revision-2-z-final-complete.json) |
| `TC-WF05-ST02` | [Playwright JSON](playwright-revision-2-z-final-complete.json) |
| `TC-WF05-ST03` | [Playwright JSON](playwright-revision-2-z-final-complete.json) |
| `TC-WF05-ST04` | [Playwright JSON](playwright-revision-2-z-final-complete.json) |
| `TC-WF05-ST05` | [Playwright JSON](playwright-revision-2-z-final-complete.json) |
| `TC-WF05-ST06` | [Playwright JSON](playwright-revision-2-z-final-complete.json) |
| `TC-WF05-ST07` | [Playwright JSON](playwright-revision-2-z-final-complete.json) |
| `TC-WF05-ST08` | [Playwright JSON](playwright-revision-2-z-final-complete.json) |
| `TC-WF05-ST09` | [Playwright JSON](playwright-revision-2-z-final-complete.json) |
| `TC-WF05-ST10` | [Playwright JSON](playwright-revision-2-z-final-complete.json) |
| `TC-WF05-ST11` | [Playwright JSON](playwright-revision-2-z-final-complete.json) |
| `TC-WF05-ST12` | [Playwright JSON](playwright-revision-2-z-final-complete.json) |

<details>
<summary>All completed Chromium runs</summary>

| Run | Passed | Failed | Skipped |
| :--- | ---: | ---: | ---: |
| [revision-2-seeded](playwright-revision-2-seeded.json) | 0 | 2 | 12 |
| [revision-2-riasec](playwright-revision-2-riasec.json) | 0 | 1 | 0 |
| [revision-2-e2e](playwright-revision-2-e2e.json) | 0 | 1 | 0 |
| [revision-2-built](playwright-revision-2-built.json) | 3 | 9 | 2 |
| [revision-2-middle](playwright-revision-2-middle.json) | 2 | 10 | 2 |
| [revision-2-aligned](playwright-revision-2-aligned.json) | 1 | 2 | 11 |
| [revision-2-current](playwright-revision-2-current.json) | 5 | 6 | 2 |
| [revision-2-ai-recovery](playwright-revision-2-ai-recovery.json) | 0 | 1 | 0 |
| [revision-2-e2e-flow](playwright-revision-2-e2e-flow.json) | 0 | 1 | 0 |
| [revision-2-learning](playwright-revision-2-learning.json) | 0 | 4 | 0 |
| [revision-2-e2e-reader](playwright-revision-2-e2e-reader.json) | 0 | 1 | 0 |
| [revision-2-retry](playwright-revision-2-retry.json) | 0 | 1 | 0 |
| [revision-2-e2e-fresh](playwright-revision-2-e2e-fresh.json) | 0 | 1 | 0 |
| [revision-2-scenarios-fresh](playwright-revision-2-scenarios-fresh.json) | 2 | 2 | 0 |
| [revision-2-ai-recovery-current](playwright-revision-2-ai-recovery-current.json) | 1 | 0 | 0 |
| [revision-2-veto](playwright-revision-2-veto.json) | 0 | 1 | 0 |
| [revision-2-retry-current](playwright-revision-2-retry-current.json) | 0 | 1 | 0 |
| [revision-2-retry-exhausted](playwright-revision-2-retry-exhausted.json) | 1 | 0 | 0 |
| [revision-2-e2e-certificate](playwright-revision-2-e2e-certificate.json) | 0 | 1 | 0 |
| [revision-2-certificate](playwright-revision-2-certificate.json) | 0 | 2 | 0 |
| [revision-2-veto-fresh](playwright-revision-2-veto-fresh.json) | 1 | 0 | 0 |
| [revision-2-e2e-complete](playwright-revision-2-e2e-complete.json) | 1 | 0 | 0 |
| [revision-2-certificate-review](playwright-revision-2-certificate-review.json) | 1 | 1 | 0 |
| [revision-2-certificate-final](playwright-revision-2-certificate-final.json) | 0 | 2 | 0 |
| [revision-2-full](playwright-revision-2-full.json) | 11 | 3 | 0 |
| [revision-2-qualification-verified](playwright-revision-2-qualification-verified.json) | 1 | 0 | 0 |
| [revision-2-z-final-complete](playwright-revision-2-z-final-complete.json) | 14 | 0 | 0 |

</details>

## 4. Previous recordings and workbook dates

- [Current WF05 verification](../2026-12-11-ui-alignment/README.md) and [segment times](../2026-12-05-revision-1/README.md#historical-media).
- [Current WF05 verification](../2026-12-11-ui-alignment/README.md) and [Current WF05 verification](../2026-12-11-ui-alignment/README.md).
- [Historical case results](../../results.json), dated 2026-12-03 and 2026-12-04. They use the original functional and transition case IDs. Workbook Round 2 uses saved revision 1 results, and Round 3 uses saved revision 2 results. Round 1 has no verified October or November run for the current IDs.

## 5. Re-run the suite

From the repository root, run the block below with Docker active and fresh fixture accounts in the isolated workspace. [Fixture fields and browser command](../2026-12-05-revision-1/README.md#reproduction).

```powershell
$env:WF05_FIXTURE_FILE = 'D:/path/to/isolated-wf05-fixtures.json'
$env:WF05_VERIFY_ONLY = '1'
& {
    Push-Location backend
    try {
        .\mvnw.cmd '-Dtest=Report5Wf05UnitTest,Report5Wf05ApiIntegrationTest,Report5Wf05StateTransitionIntegrationTest' test
        if ($LASTEXITCODE -ne 0) { throw 'Backend suite failed.' }
    } finally { Pop-Location }

    Push-Location frontend
    try {
        npx.cmd playwright test -c playwright.report5-wf05.config.ts
        if ($LASTEXITCODE -ne 0) { throw 'Chromium suite failed.' }
    } finally { Pop-Location }
}
```

Verification mode runs the same checks and keeps screenshots and test results. For a fresh recording, clear `WF05_VERIFY_ONLY` and run the selected browser case.

Provide `baselineGaps` at the top level for E2E and on the `approve`, `supplement`, `veto`, `qualify` and `mandatory` learner entries. A gap consists of `skillId` and `knowledgeLevel`. `veto` needs two unmet skills, one for earning earlier proof and one with two module choices and a prerequisite. For ST06, supply a request whose generation failed in the isolated workspace. For ST12, use an actual Local AI failure on the `aiFailure` learner. Restart Local AI before running the recovery check.

The learners below select Application Developer at Middle level. The test bank has module choices for `MS-CORE02` and `MS-FS03` and a certificate for `MS-FS12`.

| Fixture | Skills to leave unmet on the Baseline |
| :--- | :--- |
| `e2e` | `MS-CORE02` Foundation, `MS-FS03` Foundation and `MS-FS12` Intermediate |
| `approve`, `supplement` | `MS-FS03` Foundation |
| `veto` | `MS-CORE02` Foundation and `MS-FS03` Foundation |
| `qualify`, `mandatory` | `MS-CORE02` Foundation and `MS-FS12` Intermediate |
| `nfr-0` through `nfr-5` | `MS-FS12` Intermediate, also set as `certificateTarget` |
