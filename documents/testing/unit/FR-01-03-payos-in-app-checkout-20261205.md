# FR-01.03: In-app English payOS checkout (unit evidence)

Feature: [FR-01.03 Pay for a subscription](../../features/Subscription%20lifecycle/README.md#fr-01-03)

## Background

The payOS-hosted checkout page has no language option. It ignores `lang`, `locale` and `Accept-Language`, and `@payos/payos-checkout` only embeds the same Vietnamese page in an iframe. The slice therefore keeps the bank-transfer details payOS returns when a link is created and renders them in our own bilingual (English and Vietnamese) checkout card. That data is the VietQR string, BIN, account number, account name and transfer content.

## Run 2026-12-05 (local Windows, Maven, Vitest)

Agreed verification scope: **unit tests plus build and lint** (user decision B). Testcontainers and Playwright checks are **Not Run**, so this slice is not marked Complete.

| ID | Check | Command | Expected | Result |
| --- | --- | --- | --- | --- |
| AC-1 | The adapter captures the QR, BIN, account number, account name and transfer content from the signed create response | `backend\mvnw.cmd -f backend/pom.xml "-Dtest=PayOsPaymentGatewayTest,SubscriptionMappingsTest,PaymentProcessorTest,LayeredArchitectureTest" test` | `receipt.instructions()` equals the provider values | Passed (`PayOsPaymentGatewayTest` 29/29) |
| AC-2 | An incomplete provider response still creates the order, without in-app instructions | same | The order keeps `checkoutUrl`; `instructions()` is null | Passed |
| AC-3 | The DTO maps instructions, and legacy orders keep null | same (`SubscriptionMappingsTest`) | Mapped values; null stays null | Passed (6/6) |
| AC-4 | The payment processor is unaffected by the new component | same (`PaymentProcessorTest`) | No regression | Passed (5/5) |
| AC-5 | Architecture rules | same (`LayeredArchitectureTest`) | No payment or subscription violation | Failed due to pre-existing, unrelated violations (`BaselineQuestionRequestController`, `CertificateAuthoringController`). No payment class is reported |
| AC-6 | The frontend parses instructions and rejects a malformed BIN or blank fields | `frontend> npm test -- src/features/subscription src/features/administration/subscription` | New `subscriptionApi.test.ts` case passes | Passed |
| AC-7 | A pending order shows the English QR checkout card (bank name, copy-to-clipboard, countdown) without the payOS link; legacy orders keep the payOS link; expired orders hide the QR | same (`PaymentStatusPanel.test.tsx`) | 3 new cases pass | Passed. Result 50/51: the only failure is the unrelated `WorkspaceBoundary.test.tsx` `/expert/target-roles` route assertion |
| AC-8 | Type checking, build and lint | `frontend> npm run build`; `npm run lint` | Exit 0; no warning in changed files | Build passed. Lint reports one pre-existing warning in `system-tests/support/report5.ts`, none in changed files |
| IT-1 | `PaymentOrderPostgresIntegrationTest`: V89 columns, all-or-none and shape constraints, write-once instructions | Testcontainers | — | Not Run (user decision B) |
| SYS-1 | Guest, organization and admin checkout pages in a browser, including reduced motion and a 375px viewport | Playwright | — | Not Run (user decision B) |

## Run 2 – 2026-12-05: Revision 2 tabs layout (Payment details above the fold)

Change: on payable orders with in-app instructions, the left column shows `Tabs`. "Payment details" opens by default, and "Pay now" holds the QR card. The QR card uses container queries (`@2xl`/`@xl`) so it stacks inside the narrower column. Orders without instructions, and expired, paid or bypassed orders, show no tabs.

| ID | Check | Command | Expected | Result |
| --- | --- | --- | --- | --- |
| AC-9 | Payment details is the default tab; Pay now reveals the QR; no tabs appear for legacy or expired orders | `frontend> npx vitest run src/features/subscription` (`PaymentStatusPanel.test.tsx`) | Updated cases pass | Passed. Result 44/45: the only failure is the pre-existing, unrelated `WorkspaceBoundary.test.tsx` case |
| AC-10 | Type checking and lint | `npx tsc -b`; `npx oxlint src/features/subscription` | Exit 0 | Passed (both exit 0) |
| AC-11 | At 1440×900, "Order total" is inside the first viewport without scrolling | Playwright MCP against Vite `http://localhost:5199/guest/checkout?order=…` with mocked `/api` routes (registration COMPLETE, PENDING order with instructions) | Bottom edge of "Order total" ≤ 900 | Passed (bottom = 862px; Payment details tab `aria-selected=true`). At 390×844 the layout stacks as before; "Order total" sits at 1155px (no first-viewport requirement on mobile) |

The screenshots come from mocked data, so they are not a system test against real APIs. SYS-1 (real-stack Playwright) remains Not Run.

## Manual checklist

Prerequisites: local stack with migration V89 applied and payOS sandbox credentials enabled (not the development bypass).

1. Register as a guest, choose a plan, and continue to `/guest/checkout?order=<id>`.
2. Tabs appear in the left column, with "Payment details" open by default and the order total visible without scrolling on a 1440×900 screen. Open "Pay now": a "Pay by bank transfer" card appears. It shows an animated QR frame, the bank name (for example "MB Bank"), the account name, the account number, the amount, the transfer content, a countdown and three steps. No link opens the Vietnamese payOS page.
3. Click each copy button. The icon turns into a green check, and the clipboard holds the raw value; for the amount that is digits only.
4. Scan the QR with a banking app. The app pre-fills the same account, amount and content.
5. After payment, the page switches to "Thank you for your payment" with the animated check within a few seconds (3s polling).
6. Open an order created before V89. It still shows "Open payOS checkout".
7. Let an order pass its deadline. The QR disappears and the deadline notice is shown.
8. Turn on the OS "reduce motion" setting. The scan line and ping animation stop, and the content stays visible.
