package com.adaptlearngraph.repository;

import com.adaptlearngraph.entities.AuditEventEntity;
import com.adaptlearngraph.entities.domain.PlanTerms;
import com.adaptlearngraph.entities.domain.SubscriptionPlan;
import com.adaptlearngraph.entities.SubscriptionPlanVersionEntity;
import com.adaptlearngraph.exception.SubscriptionFailure;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.transaction.support.TransactionTemplate;

/** JPA adapter for {@link SubscriptionPlanStore}: optimistic expected-version check under the plan row lock. */
public final class JpaSubscriptionPlanStore implements SubscriptionPlanStore {
    private final SubscriptionPlanJpaRepository plans;
    private final SubscriptionPlanVersionJpaRepository versions;
    private final AuditEventJpaRepository audit;
    private final TransactionTemplate transactions;

    public JpaSubscriptionPlanStore(SubscriptionPlanJpaRepository plans, SubscriptionPlanVersionJpaRepository versions,
            AuditEventJpaRepository audit, TransactionTemplate transactions) {
        this.plans = plans;
        this.versions = versions;
        this.audit = audit;
        this.transactions = transactions;
    }

    @Override
    public List<SubscriptionPlan> currentPlans(Instant now) {
        Map<UUID, SubscriptionPlanJpaRepository.Current> scheduled = plans.scheduledPlans(now).stream()
                .collect(Collectors.toMap(SubscriptionPlanJpaRepository.Current::planId, Function.identity()));
        return plans.effectivePlans(now).stream().map(row -> plan(row, scheduled.get(row.planId()))).toList();
    }

    @Override
    public SubscriptionPlan update(UUID planId, UUID expectedVersionId, PlanTerms terms, UUID actorId, Instant now,
                                   Instant effectiveFrom) {
        return transactions.execute(status -> {
            var effective = lockEffective(planId, expectedVersionId, now);
            var latest = plans.latest(planId).orElseThrow();
            var saved = append(planId, effective.code(), latest.revision(), terms, actorId, now, effectiveFrom);
            plans.point(planId, effective.versionId());
            record(actorId, "SUBSCRIPTION_PLAN_UPDATE_SCHEDULED", planId, saved.revision(), now);
            return plan(effective, saved);
        });
    }

    @Override
    public SubscriptionPlan cancelScheduled(UUID planId, UUID expectedVersionId, UUID actorId, Instant now) {
        return transactions.execute(status -> {
            var effective = lockEffective(planId, expectedVersionId, now);
            var latest = plans.latest(planId).orElseThrow();
            if (!latest.effectiveFrom().isAfter(now)) {
                throw new SubscriptionFailure(SubscriptionFailure.Code.CONFLICT,
                        "This plan has no scheduled change to cancel.", "expectedVersionId");
            }
            var restored = append(planId, effective.code(), latest.revision(), terms(effective), actorId, now, now);
            plans.point(planId, restored.versionId());
            record(actorId, "SUBSCRIPTION_PLAN_SCHEDULE_CANCELLED", planId, restored.revision(), now);
            return plan(restored, null);
        });
    }

    private SubscriptionPlanJpaRepository.Current lockEffective(UUID planId, UUID expectedVersionId, Instant now) {
        if (plans.lock(planId).isEmpty()) {
            throw new SubscriptionFailure(SubscriptionFailure.Code.NOT_FOUND, "The subscription plan does not exist.");
        }
        var latest = plans.latest(planId).orElseThrow();
        if (!latest.versionId().equals(expectedVersionId)) {
            throw new SubscriptionFailure(SubscriptionFailure.Code.CONFLICT,
                    "This plan changed. Reload its current terms before saving.", "expectedVersionId");
        }
        return plans.effective(planId, now).orElseThrow();
    }

    private SubscriptionPlanJpaRepository.Current append(UUID planId, String code, long latestRevision, PlanTerms terms, UUID actorId,
                                                         Instant now, Instant effectiveFrom) {
        UUID versionId = UUID.randomUUID();
        long revision = Math.addExact(latestRevision, 1);
        versions.insert(new SubscriptionPlanVersionEntity(versionId, planId, revision, terms.name(), terms.description(),
                terms.priceVnd(), terms.currency(), terms.durationMonths(), terms.employeeSeats(), now, actorId,
                "PLATFORM_ADMINISTRATOR", effectiveFrom));
        return new SubscriptionPlanJpaRepository.Current(planId, code, versionId, revision, terms.name(),
                terms.description(), terms.priceVnd(), terms.currency(), terms.durationMonths(), terms.employeeSeats(),
                now, actorId, effectiveFrom);
    }

    private void record(UUID actorId, String event, UUID planId, long revision, Instant now) {
        audit.insert(new AuditEventEntity(UUID.randomUUID(), actorId, null, event, planId,
                Long.toString(revision), now, "SUCCEEDED", UUID.randomUUID()));
    }

    private static SubscriptionPlan plan(SubscriptionPlanJpaRepository.Current row, SubscriptionPlanJpaRepository.Current next) {
        var scheduled = next == null ? null : new SubscriptionPlan.ScheduledChange(next.versionId(), next.revision(),
                terms(next), next.effectiveFrom(), next.createdAt(), next.createdBy());
        return new SubscriptionPlan(row.planId(), row.code(), row.versionId(), row.revision(), terms(row), row.createdAt(),
                row.createdBy(), row.effectiveFrom(), scheduled);
    }

    private static PlanTerms terms(SubscriptionPlanJpaRepository.Current row) {
        return new PlanTerms(row.name(), row.description(), row.priceVnd(), row.currency(), row.durationMonths(),
                row.employeeSeats());
    }
}
