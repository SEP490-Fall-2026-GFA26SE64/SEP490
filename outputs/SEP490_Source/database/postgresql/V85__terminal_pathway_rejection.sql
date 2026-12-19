-- Rejected requests retain their decision while releasing the current-target slot.
ALTER TABLE platform.initial_pathway_current DROP CONSTRAINT initial_pathway_current_check1;
ALTER TABLE platform.initial_pathway_current ADD CONSTRAINT initial_pathway_current_check1
    CHECK ((review_status <> 'ARCHIVED' OR archived_at IS NOT NULL)
        AND (archived_at IS NULL OR review_status IN ('ARCHIVED', 'REJECTED')));

UPDATE platform.initial_pathway_current SET archived_at=clock_timestamp()
WHERE review_status='REJECTED' AND archived_at IS NULL;
