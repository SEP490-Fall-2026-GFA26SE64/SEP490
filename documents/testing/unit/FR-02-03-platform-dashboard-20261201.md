# FR-02.03: Platform Administrator dashboard — unit/component evidence

## 2026-12-01 Organizations / Finance overview slice

Scope: read-only dashboard at `/platform-admin/dashboard` with Organizations and Finance sub-tabs, and `GET /api/v1/platform/finance/summary`. Environment: Windows 11, Java 21 Maven wrapper, Node/Vitest 5. No database, Testcontainers or real payment was used at this tier (approved verification decision).

| Acceptance | Command | Expected / actual | Result |
| --- | --- | --- | --- |
| Revenue counts only PAID; PARTIAL/DEV_BYPASSED excluded; pending = CREATING/PENDING/UNKNOWN; failed = UNPAID_TERMINAL/EXCEPTION; 12 zero-filled months bucketed in Asia/Ho_Chi_Minh; revenue by PURCHASE/RENEWAL/SEAT_ADDON; 10 newest transactions; authorization checked before the ledger is read | `.\backend\mvnw.cmd -q -f backend/pom.xml '-Dtest=PlatformFinanceServiceTest,PlatformFinanceControllerTest' test` | 4 service cases + 3 controller cases pass | Passed |
| API: Platform Administrator 200 with `Cache-Control: no-store`; unauthenticated 401; organization user 403 | same | 200 / 401 / 403 mapped by `SubscriptionExceptionHandler` | Passed |
| Component: default Organizations tab with KPIs, plan distribution, newest list; explicit empty state; Finance tab via click and `?tab=finance`; partial-payment warning; DEV_BYPASSED label; error + retry; finance not fetched while Organizations tab is open | `npm.cmd test -- src/features/platform-admin/PlatformDashboardPage.test.tsx src/features/subscription/PlatformWorkspaceControls.test.tsx src/shared/auth/workspaceRole.test.ts src/features/auth/LoginPage.test.tsx` | 4 files, 42 tests pass (includes updated Platform Administrator landing path) | Passed |
| Type check/build and lint of changed frontend files | `npm.cmd run build`; `npx.cmd oxlint --deny-warnings <changed files>` | Exit 0 / exit 0 | Passed |
| Layered architecture | `-Dtest=LayeredArchitectureTest` | 2 rules fail on pre-existing classes only (`DemoCheckpointController`, `RuleAssessmentController`, `BaselineQuestionRequestController`, `CertificateAuthoringController`); no violation references the new finance classes | Pre-existing failure, not introduced |

First service run failed on a wrong test expectation (window start `2025-12` instead of `2026-01`); the test was corrected, implementation unchanged.

System evidence: [FR-02.03 dashboard system run](../system/FR-02-03-platform-dashboard-20261201.md).
