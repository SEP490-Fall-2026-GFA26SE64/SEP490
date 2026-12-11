# WF05 UI and test alignment — 2026-12-11

The user approved updating WF05 tests for the current UI and creating a separate application/database stack. A subsequent explicit approval covers exactly two Role-read defects: browser-stored Role data overriding the server selection, and failed selection reads producing an unlocked local view. The repaired `readRoleFlow` keeps server selection/progress/lock authoritative and propagates network, HTTP and malformed-response errors. Starting-placement metadata remains available.

| Verification layer | Current result | Evidence |
| --- | --- | --- |
| Frontend unit/component, six files | 47 Passed, 0 Failed | [Vitest report](vitest.json) |
| Real UI components/styles with isolated HTTP fixtures, 1440/390px | 12 Passed, 0 Failed | [Playwright report](playwright-ui.json) |
| Authenticated system tests with actual APIs/database | 12 Passed, 0 Failed/Skipped | [Consolidated per-ID results](verification-summary.json) |
| Actual API E2E, Baseline through completed pathway/history | 1 Passed | [Alternative-fixture rerun](playwright-api-alternatives4.json), [completion screenshot](screenshots/TC-WF05-E2E01-history.png) |
| Scoped TypeScript and lint | Passed | Local logs under the outer workspace receipt |
| GitHub Actions execution | Not run | New frontend workflow prepared; no commit/push |

System IDs ST01?ST12 passed. [ST11 AI verification](playwright-ai-success.json) used the real project model `qwen3:4b-instruct-2507-q4_K_M` in an independent test container/model volume. The model weights were copied from a read-only cache; no development database/history was used. AI persisted three eligible grounded suggestions and six raw scores, without changing the learner Role or official evidence. ST12 independently verified a real AI failure and recovery.

The final system result combines [api-final3](playwright-api-final3.json), [ST05/E2E rerun](playwright-api-alternatives4.json) [ST06 retry verification](playwright-api-retry6.json) and [real AI verification](playwright-ai-success.json). Earlier failures remain in the raw reports. ST05/E2E first lacked a complete alternative fixture; a synthetic React module and its matching PostgreSQL/Neo4j projection were then prepared, and only those cases were rerun with fresh users. ST06 used a temporary DB update trigger limited to one synthetic learner: real worker failures and retry exhaustion were observed, then the trigger/function were removed before the recovery test. No request status was fabricated.

The browser UI suite covers grouped Skills/levels/progress, graph toggle versus timeline reopen, exact alternative assessment status, direct approved-certificate assessment/history, pending/attempt-limit/archive guards, reload, slow reads, failed reads/retry and forbidden reads. It checks unexpected HTTP calls/mutations and console/page errors. Desktop/mobile screenshots were inspected. These HTTP-fixture checks are distinct from the actual API system tests above.

ST09 and E2E now assert that certificate approval alone leaves official evidence unchanged and the requirement unmet; the learner must explicitly pass the assessment bound to the exact approved submission before qualification. Current graph helpers open the persisted step within its Skill group. Certificate submission selects the Link tab, and configuration helpers follow the current Edit/Review flow.

An existing TanStack `No queryFn` warning from the disabled `RoleBaselineGate` initialPathway observer was observed in page unit tests and actual-app runs. It remains outside the two approved source repairs. The actual-system recorder checks page errors; its passing result does not establish a console without warnings. The separate HTTP-fixture UI suite reported no unexpected console/page errors.

[Frontend CI workflow](../../../../../../../.github/workflows/wf05-frontend-tests.yml) runs the 47 unit/component checks, scoped type-check and all 12 HTTP-fixture UI cases. It uses the repository lockfile, Node 22 and Playwright Chromium on Ubuntu; Windows uses the installed Chrome. Linux/remote execution has not been observed. Actual API system tests require fresh fixture accounts via `WF05_FIXTURE_FILE` and the dedicated localhost port 28088; automatic fallback to shared demo accounts was removed. Test artifacts/cache can be routed outside the product tree.

```powershell
cd frontend
npx tsc -p tsconfig.wf05-ui.json
npx playwright test --config=playwright.wf05-ui.config.ts
# Actual API tests require a newly prepared isolated fixture JSON and stack:
$env:WF05_FIXTURE_FILE = '<absolute path to fresh isolated fixture JSON>'
$env:SYSTEM_TEST_BASE_URL = 'http://127.0.0.1:28088'
npx playwright test --config=playwright.report5-wf05.config.ts EVIDENCE-WF05-system-tests.spec.ts EVIDENCE-WF05-e2e.spec.ts
```

The isolated project `sep490-wf05-ui-20261211` uses fresh PostgreSQL/Neo4j/MinIO volumes, synthetic users/questions, API28080 and frontend28088. Its services, including the separate AI container, were stopped after verification; model/test volumes and failed-run artifacts are retained. Shared/dev8088 and its data were untouched. The pending main merge/index and prior work were preserved; only the explicitly approved Role-read file changed in production source during this slice. No dependencies installed locally, commit, push, deployment or remote CI run.

The [prior backend 224/224 and ArchUnit 9/9 result](../2026-12-11-architecture-boundaries/README.md) is retained and was not rerun because backend source did not change. Existing Report5 IDs, historical evidence/workbooks and NFR results remain preserved. This is scoped verification, not a production-readiness claim.
