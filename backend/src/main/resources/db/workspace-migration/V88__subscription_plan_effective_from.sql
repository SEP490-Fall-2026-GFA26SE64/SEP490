-- FR-02.02: Platform Administrator plan edits take effect from the first day of the next month.
-- The effective version of a plan is its highest revision whose effective_from has been reached.

ALTER TABLE platform.subscription_plan_version ADD COLUMN effective_from timestamptz;

ALTER TABLE platform.subscription_plan_version DISABLE TRIGGER subscription_plan_version_immutable;
-- The revision in effect when this migration runs (each plan's latest) is treated as always effective.
UPDATE platform.subscription_plan_version v
SET effective_from = CASE
        WHEN v.revision = (SELECT max(x.revision) FROM platform.subscription_plan_version x WHERE x.plan_id = v.plan_id)
            THEN TIMESTAMPTZ '1970-01-01 00:00:00+00'
        ELSE v.created_at
    END
WHERE v.effective_from IS NULL;
ALTER TABLE platform.subscription_plan_version ENABLE TRIGGER subscription_plan_version_immutable;

ALTER TABLE platform.subscription_plan_version
    ALTER COLUMN effective_from SET DEFAULT now(),
    ALTER COLUMN effective_from SET NOT NULL;

CREATE INDEX subscription_plan_version_effective_idx
    ON platform.subscription_plan_version (plan_id, effective_from, revision);