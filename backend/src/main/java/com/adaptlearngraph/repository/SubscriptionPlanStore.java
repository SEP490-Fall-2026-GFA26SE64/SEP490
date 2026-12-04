package com.adaptlearngraph.repository;

import com.adaptlearngraph.entities.domain.PlanTerms;
import com.adaptlearngraph.entities.domain.SubscriptionPlan;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

public interface SubscriptionPlanStore {
    /** Plans with the terms effective at {@code now}, each with its pending scheduled change, if any. */
    List<SubscriptionPlan> currentPlans(Instant now);

    /**
     * Appends a version taking effect at {@code effectiveFrom}. {@code expectedVersionId} must be the latest saved
     * version (the scheduled change when one is pending), so a newer save replaces a pending change.
     */
    SubscriptionPlan update(UUID planId, UUID expectedVersionId, PlanTerms terms, UUID actorId, Instant now,
                            Instant effectiveFrom);

    /** Supersedes the pending scheduled change with a copy of the effective terms, effective immediately. */
    SubscriptionPlan cancelScheduled(UUID planId, UUID expectedVersionId, UUID actorId, Instant now);
}
