# FR-03.07: Additional seat price from the average of platform plans (system evidence)

Feature: [FR-03.07 Purchase additional Employee seats](../../features/Subscription%20lifecycle/README.md#fr-03-07)

## Run 2026-12-04 (local Windows, Docker Compose, Chrome headless)

- URL: `http://127.0.0.1:8092` (API `127.0.0.1:18084`, Mailpit `127.0.0.1:8029`).
- Stack: isolated Compose project `alg-fr0307-avgprice` with fresh volumes, built from the working tree using `compose.dev.yml` + `compose.subscription-test.yml`. Payments use the in-process test payOS double; no live provider call was made.
- Harness settings for this run:
  - `REGISTRATION_MFA_ENABLED=true` and `REGISTRATION_EMAIL_VERIFICATION_ENABLED=true`.
  - The API's `SUBSCRIPTION_WORKER_ENABLED` was set to `true` through a local override. `compose.dev.yml` hardcodes `false`, but the spec needs the worker to create checkouts.
  - Local MinIO image through `MINIO_IMAGE`.
  - `web` was started with `--no-deps` because the unrelated `knowledge-seed` failed ("Responsible development Expert is not available").
- Spec: `frontend/system-tests/FR-03-07-subscription-seat-addon.spec.ts`.
- Command: `frontend> $env:SYSTEM_TEST_BASE_URL='http://127.0.0.1:8092'; npx playwright test -c <system config> system-tests/FR-03-07-subscription-seat-addon.spec.ts`.
  - On this machine the dev server took about 7 s to open the workspace. The run therefore used a temporary config that extends `playwright.system.config.ts` with `expect.timeout = 20000` and `timeout = 300000`.
  - With the default 5 s timeout, the only failures were render-time assertions.

| ID | Scenario | Expected | Result |
| --- | --- | --- | --- |
| S-1 | Administrator buys 2 seats (INCREASE) | Quote shows "Price per seat per day" and "Days charged". API `days` is within 1 of the whole days remaining. `dailySeatRateVnd` and `amountVnd` match a calculation from the plan catalog (`/api/v1/organizations/{org}/subscription/plans`). The order snapshot equals the quote. | Passed |
| S-2 | Reduce to 1 kept seat, then renew the same plan | Summary `renewalAddonAmountVnd` = rate × 1 × period days. The renewal dialog shows that amount. Renewal order = plan price + add-on. | Passed |
| S-3 | SHORTFALL payment for the scheduled period | Quote `days` = plan months × 30. Order price = rate × 1 × period days. | Passed |
| S-4 | An administrator of another organization cannot quote, buy or reduce seats | 403 and no data leak | Passed |

Result: 2/2 tests passed (3.9 min).

## Manual checklist

Prerequisites: the local stack above, or any stack with the test payment double. Sign in as the Organization Administrator of an organization with an ACTIVE paid period.

1. Open `/admin/subscription`, click **Buy extra seats**, enter 2 and click **Calculate price**. The quote shows "Price per seat per day: X VND · Days charged: N" and "Average of all platform plans; the total is rounded up to whole VND". With the demo catalog, X = 5.14.
2. Confirm the total is ceil(platform rate × 2 × N). It can differ from 5.14 × 2 × N by less than 1 VND because the displayed rate is rounded.
3. Create the payment order. The pending order's price equals the quoted total.
4. After payment, reduce to 1 seat for renewal, click **Renew subscription** and select the same plan. The add-on line shows +1 seat at rate × 1 × 30 days (155 VND with the demo catalog). The total equals plan price + add-on.
5. Send a renewal order request through the API with a stale `expectedAddonAmountVnd` (lower than the current add-on). You should get 409 "The additional seat price changed. Review the renewal total." (Plan edits only take effect on the 1st of the next month, so this can't be reproduced quickly from the UI.)
6. Switch the language to VI. The quote reads "Giá mỗi chỗ mỗi ngày … · Số ngày tính phí …".
