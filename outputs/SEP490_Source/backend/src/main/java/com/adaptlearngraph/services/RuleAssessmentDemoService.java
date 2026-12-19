package com.adaptlearngraph.services;

import com.adaptlearngraph.repository.OrganizationMembershipJpaRepository;
import java.util.UUID;

/** Keeps demo capability queries outside the assessment HTTP boundary. */
public final class RuleAssessmentDemoService {
    private final RuleAssessmentAttemptService attempts;
    private final OrganizationMembershipJpaRepository members;

    public RuleAssessmentDemoService(
        RuleAssessmentAttemptService attempts,
        OrganizationMembershipJpaRepository members) {
        this.attempts = attempts;
        this.members = members;
    }

    public boolean autoFillAccess(UUID attemptId) {
        return attempts.autoFillAllowed(this::allowed)
            || attemptId != null && attempts.lotusAutoFillAllowed(attemptId, this::lotusAllowed);
    }

    /** RIASEC is a questionnaire, not an assessment paper; do not relax paper autofill guards. */
    public boolean riasecAutoFillAccess() {
        return attempts.autoFillAllowed(actor -> allowed(actor) || lotusAllowed(actor));
    }

    public RuleAssessmentAttemptService.View autoFill(UUID id, long expectedRevision, UUID key) {
        return attempts.autoFill(id, expectedRevision, key, this::allowed, this::lotusAllowed);
    }

    private boolean allowed(RoleBaselineFlow.Actor actor) {
        return members.autoFillEmployee(actor.organizationId(), actor.learnerId());
    }

    private boolean lotusAllowed(RoleBaselineFlow.Actor actor) {
        return members.lotusDemoAutoFillEmployee(actor.organizationId(), actor.learnerId());
    }
}
