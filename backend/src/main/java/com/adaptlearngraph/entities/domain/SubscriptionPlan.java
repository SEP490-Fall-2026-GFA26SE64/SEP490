package com.adaptlearngraph.entities.domain;

import java.time.Instant;
import java.util.Objects;
import java.util.UUID;

/**
 * The plan's effective version plus, for administrators, a saved version that only takes effect at
 * {@link ScheduledChange#effectiveFrom()}.
 */
public record SubscriptionPlan(UUID planId, String code, UUID versionId, long revision,
                               PlanTerms terms, Instant createdAt, UUID createdBy,
                               Instant effectiveFrom, ScheduledChange scheduled) {
    public SubscriptionPlan {
        Objects.requireNonNull(planId, "planId");
        Objects.requireNonNull(code, "code");
        Objects.requireNonNull(versionId, "versionId");
        Objects.requireNonNull(terms, "terms");
        Objects.requireNonNull(createdAt, "createdAt");
        if (effectiveFrom == null) effectiveFrom = createdAt;
        if (revision < 1) throw new IllegalArgumentException("Plan revision must be positive.");
    }

    public SubscriptionPlan(UUID planId, String code, UUID versionId, long revision,
                            PlanTerms terms, Instant createdAt, UUID createdBy) {
        this(planId, code, versionId, revision, terms, createdAt, createdBy, createdAt, null);
    }

    public SubscriptionPlan withoutSchedule() {
        return scheduled == null ? this
                : new SubscriptionPlan(planId, code, versionId, revision, terms, createdAt, createdBy, effectiveFrom, null);
    }

    public record ScheduledChange(UUID versionId, long revision, PlanTerms terms, Instant effectiveFrom,
                                  Instant createdAt, UUID createdBy) {
        public ScheduledChange {
            Objects.requireNonNull(versionId, "versionId");
            Objects.requireNonNull(terms, "terms");
            Objects.requireNonNull(effectiveFrom, "effectiveFrom");
        }
    }
}
