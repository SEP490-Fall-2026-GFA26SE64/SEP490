package com.adaptlearngraph.repository;

import com.adaptlearngraph.entities.AuditEventEntity;
import com.adaptlearngraph.entities.InitialPathwayRevisionEntity;
import com.adaptlearngraph.entities.OutboxEventEntity;
import com.adaptlearngraph.entities.domain.RequirementPathway.Plan;
import com.adaptlearngraph.entities.domain.RequirementPathway;
import com.adaptlearngraph.repository.InitialPathwayPorts.Failure;
import com.adaptlearngraph.services.PathwayNotifications;
import com.adaptlearngraph.services.PathwayTiming;
import com.adaptlearngraph.services.RoleBaselineFlow;
import com.fasterxml.jackson.databind.DeserializationFeature;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.UUID;

/** Format3 extension of the original immutable revision/projection owner. Caller holds the learner and request locks. */
public final class RequirementPathwayRevisions {
    public record Content(String flowVersion, Plan plan) {}

    private final InitialPathwayRepositories data;
    private final RequirementPathwayJpaRepository rules;
    private final RuleAssessmentAttemptJpaRepository clock;
    private final ObjectMapper json;
    private final PathwayNotifications notifications;

    public RequirementPathwayRevisions(
        InitialPathwayRepositories data,
        RequirementPathwayJpaRepository rules,
        RuleAssessmentAttemptJpaRepository clock,
        ObjectMapper json,
        PathwayNotifications notifications
    ) {
        this.data = data;
        this.rules = rules;
        this.clock = clock;
        this.json = json;
        this.notifications = notifications;
    }

    public long publish(
        RequirementPathwayJpaRepository.Row row,
        Plan plan,
        UUID run,
        String origin,
        UUID source,
        Long approvalBasis,
        String reviewStatus,
        UUID actor
    ) {
        InitialJpa.requireTransaction();
        long revision = row.getCurrentRevision() == null ? 1 : row.getCurrentRevision() + 1;
        String document = encode(new Content(row.getFlowVersion(), plan)), hash = RoleBaselineFlow.hash(document);
        data.revisions().insert(InitialPathwayRevisionEntity.rule(row.getRequestId(), revision, row.getOrganizationId(),
            row.getLearnerId(),
            row.getSelectionId(), row.getSelectionRevision(), run, hash, document, origin, source, approvalBasis));
        String projection = encode(plan);
        if (rules.steps(row.getOrganizationId(), row.getLearnerId(), row.getRequestId(), revision, projection) != plan.steps().size()
                || rules.options(row.getOrganizationId(), row.getLearnerId(), row.getRequestId(), revision, projection) != plan.steps()
                .stream().mapToInt(step -> step.options().size()).sum()
                || rules.dependencies(row.getOrganizationId(), row.getLearnerId(), row.getRequestId(), revision, projection) != plan.dependencies().size()) {
            throw new Failure(503, "REQUIREMENT_PROJECTION_INCOMPLETE");
        }
        if (rules.publish(row.getOrganizationId(), row.getLearnerId(), row.getRequestId(), row.getCurrentRevision(),
            revision, reviewStatus) != 1) {
            throw new Failure(409, "STALE_PATHWAY_REVISION");
        }
        event(row, revision, "RULE_PATHWAY_REVISION_PUBLISHED", actor, Map.of("changeOrigin", origin, "contentHash",
            hash, "reviewStatus", reviewStatus));
        if (!"ASSESSMENT".equals(origin)) {
            notifications.delta(row, revision, read(row), plan, origin, source);
        }
        complete(row, plan, reviewStatus, revision);
        return revision;
    }

    public PathwayTiming.View timing(RequirementPathwayJpaRepository.Row row) {
        return new PathwayTiming(rules, clock).view(row);
    }

    public void complete(RequirementPathwayJpaRepository.Row row, Plan plan, String status) {
        complete(row, plan, status, row.getCurrentRevision() == null ? 1 : row.getCurrentRevision());
    }

    private void complete(RequirementPathwayJpaRepository.Row row, Plan plan, String status, long revision) {
        if ("APPROVED".equals(status) && plan.targetReleased()
                && rules.completeTiming(row.getOrganizationId(), row.getLearnerId(), row.getRequestId(),
            rules.completionTime(row.getOrganizationId(), row.getLearnerId(), row.getRequestId(), revision)
                .orElseThrow(() -> new Failure(503, "PATHWAY_COMPLETION_TIME_UNAVAILABLE"))) == 1) {
            event(row, revision, "RULE_PATHWAY_COMPLETED", null, Map.of());
        }
    }

    public void recalculated(RequirementPathwayJpaRepository.Row row, long revision, Plan before, Plan after, UUID event) {
        notifications.delta(row, revision, before, after, "ASSESSMENT", event);
    }

    public Plan read(RequirementPathwayJpaRepository.Row row) {
        if (row.getCurrentRevision() == null) {
            return new Plan(List.of(), List.of());
        }
        try {
            Content content = json.readerFor(Content.class).with(DeserializationFeature.FAIL_ON_UNKNOWN_PROPERTIES)
                .with(DeserializationFeature.FAIL_ON_TRAILING_TOKENS).readValue(row.getContent());
            // JSONB reorders object keys and whitespace. Recreate the publisher's typed
            // document before hashing, while rejecting any lost or changed JSON fields.
            if (!json.readTree(row.getContent()).equals(json.valueToTree(content))) {
                throw new IllegalArgumentException();
            }
            if (!RoleBaselineFlow.hash(encode(content)).equals(row.getContentHash())) {
                throw new IllegalArgumentException();
            }
            if (!Objects.equals(row.getFlowVersion(), content.flowVersion())) {
                throw new IllegalArgumentException();
            }
            return content.plan();
        } catch (Exception invalid) {
            throw new Failure(503, "PATHWAY_REVISION_INTEGRITY_FAILURE");
        }
    }

    public void event(
        RequirementPathwayJpaRepository.Row row,
        long revision,
        String type,
        UUID actor,
        Map<String, Object> detail
    ) {
        event(row, revision, type, actor, detail, row.getRequestId());
    }

    /** Several submissions/decisions may share one pathway revision; each submission owns its event identity. */
    public void certificateEvent(
        RequirementPathwayJpaRepository.Row row,
        long revision,
        String type,
        UUID actor,
        UUID submission,
        Map<String, Object> detail
    ) {
        if (!Set.of("CERTIFICATE_EVIDENCE_SUBMITTED", "CERTIFICATE_APPROVED", "CERTIFICATE_REJECTED").contains(type)
                || !submission.equals(detail.get("submissionId"))) {
            throw new IllegalArgumentException("Exact certificate submission event required");
        }
        event(row, revision, type, actor, detail, submission);
    }

    private void event(
        RequirementPathwayJpaRepository.Row row,
        long revision,
        String type,
        UUID actor,
        Map<String, Object> detail,
        UUID aggregate
    ) {
        var payload = new LinkedHashMap<String, Object>(detail);
        payload.put("organizationId", row.getOrganizationId());
        payload.put("learnerId", row.getLearnerId());
        payload.put("requestId", row.getRequestId());
        payload.put("sourceRevision", revision);
        var now = clock.clock();
        data.outbox().insert(new OutboxEventEntity(UUID.randomUUID(), type, aggregate, revision, payload, row.getRequestId(),
            now));
        data.audit().insert(new AuditEventEntity(UUID.randomUUID(), actor, "pathway", type, aggregate, Long.toString(revision),
            now, "ACCEPTED", row.getRequestId()));
        notifications.event(row, revision, type, detail, actor);
    }

    public String encode(Object value) {
        try {
            return json.writeValueAsString(value);
        } catch (Exception invalid) {
            throw new Failure(503, "PATHWAY_SNAPSHOT_INVALID");
        }
    }

    public RequirementPathway.Requirement requirement(String value) {
        try {
            return json.readValue(value, RequirementPathway.Requirement.class);
        } catch (Exception invalid) {
            throw new Failure(503, "BYPASS_SNAPSHOT_INVALID");
        }
    }
}
