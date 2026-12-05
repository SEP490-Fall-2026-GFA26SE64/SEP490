-- One-time price alignment: every settled plan purchase/renewal order is restated at its plan's currently effective
-- version (highest revision whose effective_from has been reached), so orders, subscriptions and revenue show one price.
-- Amounts stay whole VND with no conversion. Seat add-on orders, add-on parts of renewals, duration and seats are kept.
-- Open orders (CREATING/PENDING/UNKNOWN/PARTIAL) are excluded because their payOS link carries the original amount.
-- Raw provider observations remain unchanged. Orders created after this migration keep their purchase-time snapshot.

ALTER TABLE platform.payment_order DISABLE TRIGGER payment_order_snapshot_immutable;

WITH effective AS (
    SELECT DISTINCT ON (v.plan_id) v.plan_id, v.version_id, v.name, v.description, v.price_vnd
    FROM platform.subscription_plan_version v
    WHERE v.effective_from <= now()
    ORDER BY v.plan_id, v.revision DESC
)
UPDATE platform.payment_order o
SET plan_version_id = e.version_id,
    name = e.name,
    description = e.description,
    price_vnd = e.price_vnd + o.addon_amount_vnd,
    observed_paid_amount = CASE WHEN o.payment_status = 'PAID' THEN e.price_vnd + o.addon_amount_vnd
                                ELSE o.observed_paid_amount END
FROM effective e
WHERE o.plan_id = e.plan_id
  AND o.seat_addon_kind IS NULL
  AND o.payment_status NOT IN ('CREATING', 'PENDING', 'UNKNOWN', 'PARTIAL')
  AND (o.plan_version_id, o.name, o.description, o.price_vnd)
      IS DISTINCT FROM (e.version_id, e.name, e.description, e.price_vnd + o.addon_amount_vnd);

ALTER TABLE platform.payment_order ENABLE TRIGGER payment_order_snapshot_immutable;
