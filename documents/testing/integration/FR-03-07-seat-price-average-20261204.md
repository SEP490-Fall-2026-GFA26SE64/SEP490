# FR-03.07: Additional seat price from the average of platform plans (integration evidence)

Feature: [FR-03.07 Purchase additional Employee seats](../../features/Subscription%20lifecycle/README.md#fr-03-07)

## Run 2026-12-04 (local Windows, Docker 28.1.1, Testcontainers PostgreSQL)

Command: `backend> .\mvnw.cmd -q -o test "-Dtest=PaymentOrderPostgresIntegrationTest"`

The test computes expected amounts independently by querying the plan versions in effect over JDBC. Plans inserted by the tests become part of the platform average, so amounts are not hardcoded.

| ID | Check | Expected | Result |
| --- | --- | --- | --- |
| I-1 | INCREASE quote and order | `days` = whole days remaining; `amountVnd` = ceil(rate × seats × days); `dailySeatRateVnd` = rate rounded to 2 decimals; order price snapshot = quote | Passed |
| I-2 | SHORTFALL quote and order for a paid scheduled period | `days` = plan months × 30; amount from the same rate | Passed |
| I-3 | Same-plan renewal add-on | Summary `renewalAddonAmountVnd` = rate × kept add-on seats × period days; renewal price = plan price + add-on | Passed |
| I-4 | Stale `expectedAddonAmountVnd` on renewal | 409 "The additional seat price changed. Review the renewal total." | Passed |
| I-5 | Rest of the payment order suite (regression) | All pass | Passed: 36/36 |

Notes:

- During this run, at the user's request, the uncommitted FR-02.02 migration `V87__subscription_plan_effective_from.sql` was renumbered to V88 in `db/migration`, `db/module-migration` and `db/workspace-migration`. V87 collided with the committed `workspace-migration/V87__lotus_seed_release.sql`. The backfill was also corrected: the latest revision of each plan gets `effective_from = 1970-01-01T00:00Z`, and older revisions keep `created_at`. A finite epoch is used instead of `-infinity` so the value maps safely to `Instant`.
- `SubscriptionPlanApiIntegrationTest` fails its revision assertion (expected 3, was 2). That test is unchanged and covers the in-progress FR-02.02 scheduled-change behavior, and it failed before the V88 changes. FR-03.07 did not cause this failure.
