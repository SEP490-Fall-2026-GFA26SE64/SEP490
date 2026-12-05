# FR-02.02 — Plan price sync (V90) integration evidence

- **Date:** 2026-12-05
- **Scope:** One-time V90 migration `V90__sync_order_prices_to_current_plan.sql` (identical in `db/workspace-migration`, `db/migration`, `db/module-migration`) and the seed paths that now take order prices from each plan's effective version.
- **Environment:** Windows, Docker Testcontainers PostgreSQL; local Compose stack `alg-report5-wf01` (postgres on 127.0.0.1:15436).

## Automated checks

| Check | Command | Expected | Actual | Status |
| --- | --- | --- | --- | --- |
| V90 rewrite and exclusions | `.\backend\mvnw.cmd -f backend/pom.xml test "-Dtest=PlanPriceSyncMigrationTest,PricingMigrationLineageTest,SubscriptionSchemaIntegrationTest"` | Settled PURCHASE/RENEWAL orders get the effective version's version id, name, description and `price_vnd` (+ add-on for renewals). PAID orders also get `observed_paid_amount`. Open orders, SEAT_ADDON orders and future revisions are unchanged. The snapshot trigger still rejects updates afterwards (SQLSTATE 23514). | 7 tests, 0 failures | Passed |
| Frontend fixtures (whole-VND amounts) | `npx vitest run subscriptionApi AdminDashboardPage PaymentStatusPanel UserManagementPage` | Fixtures use 4900 instead of 4900000 and all tests pass | 4 files, 29/29 passed | Passed |

## Local data reconciliation (after `migrate` applied V89–V90)

The reconciliation query compares each settled plan order with the effective plan version, i.e. the highest revision whose `effective_from` is not after now.

| Metric | Expected | Actual |
| --- | --- | --- |
| Settled plan orders whose price or version differs from the effective version | 0 | 0 |
| PAID plan orders whose `observed_paid_amount` differs from `price_vnd` | 0 | 0 |
| Trigger `payment_order_snapshot_immutable` enabled | `O` | `O` |
| Open (UNKNOWN) Starter orders still at 4,900 | Intentionally unchanged | 14 |

## Limitations

- The sync runs once. Orders created later keep the price snapshot taken at purchase.
- Open orders (CREATING/PENDING/UNKNOWN/PARTIAL) and seat add-on orders are excluded by design.
