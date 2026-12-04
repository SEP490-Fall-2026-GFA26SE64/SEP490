# REQ-032-F01 / FR-02.02: Plan edits take effect next month (unit evidence)

Feature: [FR-02.02 Configure subscriptions](../../features/Subscription%20lifecycle/README.md#fr-02-02)

## Run 2026-05 (local Windows, offline Maven, Vitest)

Agreed verification scope: **unit tests only** (user decision). Integration (Testcontainers) and Playwright system tests are **Not Run**.

| ID | Check | Command | Expected | Result |
| --- | --- | --- | --- | --- |
| AC-1 | An edit is scheduled for 00:00 on day 1 of next month (Asia/Ho_Chi_Minh), including month, year and timezone boundaries | `backend> .\mvnw.cmd -o test "-Dtest=SubscriptionCatalogServiceTest,SubscriptionMappingsTest"` | 2026-10-22 → `2026-10-31T17:00:00Z`; 2026-12-31T16:30Z → `2026-12-31T17:00Z`; 2026-12-31T17:30Z → `2027-01-31T17:00Z` | Passed (8 + 5 tests) |
| AC-2 | Purchasers see only effective terms; administrators also see the scheduled change | same | `scheduled` stripped from public and organization catalogs | Passed |
| AC-3 | Only Platform Administrators may cancel a scheduled change; input is validated | same | Other roles are forbidden; missing IDs are rejected | Passed |
| AC-4 | API response exposes `effectiveFrom` and `scheduled` | same (`SubscriptionMappingsTest`) | Fields mapped in declared order | Passed |
| AC-5 | Frontend parses the scheduled change, replaces it using the scheduled version, and cancels via `POST …/scheduled-change/cancel` | `frontend> npx vitest run src/features/subscription` | New `subscriptionApi.test.ts` cases pass | Passed. Result 40/41: the only failure is the unrelated `WorkspaceBoundary.test.tsx` `/expert/target-roles` route assertion |
| AC-6 | Type checking and lint | `frontend> npx tsc -b`; `npx oxlint --deny-warnings src/features/subscription` | Exit 0 | Passed |
| AC-7 | Architecture rules | `backend> .\mvnw.cmd -o test "-Dtest=LayeredArchitectureTest"` | No subscription violation | Failed due to pre-existing, unrelated violations (`BaselineQuestionRequestController`, `CertificateAuthoringController`). No subscription class is reported |
| IT-1 | `SubscriptionPlanPostgresIntegrationTest` (schedule, replace, cancel, migration V87) | Testcontainers | — | Not Run (outside the agreed scope; compiles) |
| IT-2 | `SubscriptionPlanApiIntegrationTest` | Testcontainers | — | Not Run; may still assume edits take effect immediately |
| SYS-1 | Platform plans page in a browser | Playwright | — | Not Run (user decision) |

## Manual checklist

Prerequisites: local stack with migration V87 applied, signed in as a Platform Administrator.

1. Open `/platform-admin/subscriptions`. The info note says changes take effect on the first day of next month.
2. Edit a plan (for example its price). The dialog shows "New terms take effect on <1st of next month>"; click **Schedule change**. The card keeps the current terms and shows a "Scheduled change" block with the new terms and an "Effective <date>" badge.
3. As a guest or organization buyer, open the plan catalog. It shows the current (old) terms, and an order snapshots those terms.
4. Edit the same plan again. The form is prefilled with the scheduled terms, and saving replaces the pending change, so only one scheduled block remains.
5. Click **Cancel scheduled change**. The block disappears and the current terms are unchanged.
6. As a user without the Platform Administrator role, call `POST /api/v1/platform/subscription-plans/{planId}/scheduled-change/cancel`. Expect 403.
