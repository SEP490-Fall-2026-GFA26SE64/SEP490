-- Requirement flows deduplicate live requests under the learner lock and
-- initial_one_current. Historical rejected/archived requests must not reserve
-- an input fingerprint forever. Keep the legacy flow's original uniqueness.
ALTER TABLE platform.initial_pathway_request
    DROP CONSTRAINT initial_pathway_request_organization_id_learner_id_selectio_key;

CREATE UNIQUE INDEX initial_legacy_request_input_unique
    ON platform.initial_pathway_request
        (organization_id,learner_id,selection_id,selection_revision,planning_input_hash)
    WHERE flow_version = 'NUMERIC_V1';

CREATE INDEX initial_rule_request_input_history
    ON platform.initial_pathway_request
        (organization_id,learner_id,selection_id,selection_revision,planning_input_hash)
    WHERE flow_version IN ('RULE_R3','REQUIREMENT_V1');
