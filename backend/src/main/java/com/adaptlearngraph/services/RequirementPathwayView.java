package com.adaptlearngraph.services;

import com.adaptlearngraph.entities.domain.RequirementPathway.CertificateReference;
import com.adaptlearngraph.entities.domain.RequirementPathway.Dependency;
import com.adaptlearngraph.entities.domain.RequirementPathway.Kind;
import com.adaptlearngraph.entities.domain.RequirementPathway.Plan;
import com.adaptlearngraph.entities.domain.RequirementPathway.Requirement;
import com.adaptlearngraph.entities.domain.RequirementPathway.State;
import com.adaptlearngraph.entities.domain.RequirementPathway.Step;
import com.adaptlearngraph.exception.InitialPathwayFailure;
import com.adaptlearngraph.repository.InitialPathwayPorts.Actor;
import com.adaptlearngraph.repository.InitialPathwayPorts.Actors;
import com.adaptlearngraph.repository.InitialPathwayPorts.Failure;
import com.adaptlearngraph.repository.InitialPathwayPorts.Role;
import com.adaptlearngraph.repository.RequirementPathwayJpaRepository;
import com.adaptlearngraph.repository.RequirementPathwayRevisions;
import java.time.Instant;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;

/** Own immutable requirement view with original per-option learning progress; proposals remain hidden until accepted. */
public final class RequirementPathwayView {
    public record ModuleOption(
        String moduleId,
        int moduleRevision,
        String contentVersion,
        String title,
        Instant startedAt,
        Instant completedAt
    ) {}

    public record BypassOrigin(UUID requestId, String roleName, String levelName) {}

    public record CertificateProgress(UUID submissionId, String status) {}

    public record RequirementStep(
        UUID id,
        Requirement requirement,
        Kind kind,
        State state,
        String reason,
        UUID fulfilledEvidenceId,
        List<ModuleOption> options,
        CertificateReference certificate,
        boolean learningLocked,
        boolean assessmentLocked,
        UUID sourceBypassId,
        BypassOrigin bypassOrigin,
        CertificateProgress certificateProgress
    ) {
        public RequirementStep(UUID id, Requirement requirement, Kind kind, State state, String reason,
            UUID fulfilledEvidenceId, List<ModuleOption> options, CertificateReference certificate,
            boolean learningLocked, boolean assessmentLocked, UUID sourceBypassId, BypassOrigin bypassOrigin) {
            this(id, requirement, kind, state, reason, fulfilledEvidenceId, options, certificate, learningLocked,
                assessmentLocked, sourceBypassId, bypassOrigin, null);
        }
    }

    public record View(
        UUID requestId,
        UUID selectionId,
        long selectionRevision,
        String roleId,
        String roleName,
        String levelId,
        String levelName,
        String generationStatus,
        String reviewStatus,
        String reasonCode,
        Long revision,
        String contentHash,
        boolean archived,
        boolean targetReleased,
        List<RequirementStep> steps,
        List<Dependency> dependencies,
        PathwayTiming.View timing
    ) {}

    private final Actors actors;
    private final RequirementPathwayJpaRepository rules;
    private final RequirementPathwayRevisions revisions;
    private final RequirementPathwayAdmissionService admission;
    private final RequirementPathwayAccess access;

    public RequirementPathwayView(
        Actors actors,
        RequirementPathwayJpaRepository rules,
        RequirementPathwayRevisions revisions,
        RequirementPathwayAdmissionService admission,
        RequirementPathwayAccess access
    ) {
        this.actors = actors;
        this.rules = rules;
        this.revisions = revisions;
        this.admission = admission;
        this.access = access;
    }

    private Actor employee() {
        var actor = actors.require();
        actor.require(Role.EMPLOYEE);
        return actor;
    }

    public record HistoryItem(
        UUID requestId,
        String roleName,
        String levelName,
        String jobPositionName,
        String state,
        Instant endedAt,
        PathwayTiming.View timing
    ) {}

    public record HistoryPage(List<HistoryItem> items, long total) {}

    public HistoryPage history(int offset, int limit) {
        var actor = employee();
        if (offset < 0 || offset > 100000 || limit < 1 || limit > 100) {
            throw new Failure(400, "INVALID_PAGINATION");
        }
        var items = rules.history(actor.organizationId(), actor.accountId(), offset, limit).stream().map(row -> {
            var input = admission.decode(row).input();
            var binding = input.binding();
            boolean completed = row.getTimingCompletedAt() != null;
            return new HistoryItem(row.getRequestId(), binding.roleName(), binding.levelName(), input.roleSnapshot().jobPositionName(),
                completed ? "COMPLETED" : "CANCELLED", completed ? row.getTimingCompletedAt() : row.getArchivedAt(),
                revisions.timing(row));
        }).toList();
        long total = rules.historyCount(actor.organizationId(), actor.accountId());
        if (!actor.equals(employee())) {
            throw new Failure(403, "FORBIDDEN");
        }
        return new HistoryPage(items, total);
    }

    public Optional<View> current() {
        var actor = employee();
        var rows = rules.current(actor.organizationId(), actor.accountId());
        if (rows.size() > 1) {
            throw new Failure(503, "CURRENT_PATHWAY_INTEGRITY_FAILURE");
        }
        return rows.stream().findFirst().map(row -> owned(actor, row));
    }

    public View own(UUID id) {
        var actor = employee();
        return owned(actor, rules.own(actor.organizationId(), actor.accountId(), id).orElseThrow(() -> new Failure(404,
            "PATHWAY_NOT_FOUND")));
    }

    /** Read-only reporting projection of a learner's current pathway; the caller owns organization authorization. */
    public Optional<View> currentFor(UUID organizationId, UUID learnerId) {
        var rows = rules.current(organizationId, learnerId);
        if (rows.size() > 1) {
            throw new Failure(503, "CURRENT_PATHWAY_INTEGRITY_FAILURE");
        }
        return rows.stream().findFirst().map(row -> view(row, organizationId, learnerId));
    }

    private View owned(Actor actor, RequirementPathwayJpaRepository.Row row) {
        var result = view(row, actor.organizationId(), actor.accountId());
        if (!actor.equals(employee())) {
            throw new Failure(403, "FORBIDDEN");
        }
        return result;
    }

    private View view(RequirementPathwayJpaRepository.Row row, UUID organizationId, UUID learnerId) {
        var binding = admission.decode(row).input().binding();
        var plan = revisions.read(row);
        var progress = rules.progress(organizationId, learnerId, revisions.encode(plan));
        if (progress.size() > 100000) {
            throw new Failure(503, "PATHWAY_PROGRESS_QUERY_LIMIT");
        }
        var certificateProgress = new HashMap<UUID, CertificateProgress>();
        if (row.getCurrentRevision() != null && plan.steps().stream().anyMatch(step -> step.certificate() != null)) {
            rules.certificateProgress(organizationId, learnerId, row.getRequestId(), row.getCurrentRevision())
                .forEach(item -> certificateProgress.put(item.getStepId(), new CertificateProgress(item.getSubmissionId(), item.getStatus())));
        }
        var byOption = new HashMap<String, RequirementPathwayJpaRepository.Progress>();
        progress.forEach(item -> byOption.put(item.getStepId() + "\n" + item.getModuleId() + "\n" + item.getModuleRevision(),
            item));
        Set<UUID> acceptedIds;
        try {
            acceptedIds = access.acceptedSteps(row, plan);
        } catch (InitialPathwayFailure denied) {
            if (denied.status() >= 500) {
                throw denied;
            }
            acceptedIds = Set.of();
        }
        var visible = new ArrayList<RequirementStep>();
        var origins = new HashMap<UUID, BypassOrigin>();
        if (plan.steps().stream().anyMatch(step -> step.sourceBypassId() != null)) {
            var gaps = rules.carried(organizationId, learnerId);
            if (gaps.size() > 1000) {
                throw new Failure(503, "BYPASS_HISTORY_LIMIT");
            }
            gaps.forEach(gap -> origins.put(gap.getBypassId(), new BypassOrigin(gap.getSourceRequestId(), gap.getRoleName(),
                gap.getLevelName())));
        }
        for (var step : plan.steps()) {
            visible.add(stepView(row, plan, step, acceptedIds, byOption, origins, certificateProgress));
        }
        return new View(row.getRequestId(), row.getSelectionId(), row.getSelectionRevision(), binding.roleId(), binding.roleName(),
            binding.levelId(), binding.levelName(),
            row.getGenerationStatus(), row.getReviewStatus(), row.getReasonCode(), row.getCurrentRevision(), row.getContentHash(),
            row.getArchivedAt() != null,
            row.getCurrentRevision() != null && plan.targetReleased() && ("APPROVED".equals(row.getReviewStatus())
                || "NO_LEARNING_REQUIRED".equals(row.getGenerationStatus())),
            List.copyOf(visible), plan.dependencies(), revisions.timing(row));
    }

    private RequirementStep stepView(
        RequirementPathwayJpaRepository.Row row,
        Plan plan,
        Step step,
        Set<UUID> acceptedIds,
        Map<String, RequirementPathwayJpaRepository.Progress> byOption,
        Map<UUID, BypassOrigin> origins,
        Map<UUID, CertificateProgress> certificateProgress
    ) {
        boolean accepted = acceptedIds.contains(step.id());
        var options = new ArrayList<ModuleOption>();
        boolean started = false;
        for (var option : step.options()) {
            var stored = byOption.get(step.id() + "\n" + option.moduleId() + "\n" + option.moduleRevision());
            boolean ongoing = stored != null && stored.getStartedAt() != null;
            started |= ongoing;
            if (accepted) {
                options.add(new ModuleOption(option.moduleId(), option.moduleRevision(), option.contentVersion(),
                    option.title(),
                    stored == null ? null : stored.getStartedAt(), stored == null ? null : stored.getCompletedAt()));
            }
        }
        boolean gated = !plan.unmetPrerequisites(step.id()).isEmpty();
        var state = started && step.state() == State.NEEDS_SUPPLEMENTATION ? State.IN_PROGRESS : step.state();
        var certificate = accepted ? certificateProgress.get(step.id()) : null;
        if (state == State.NEEDS_SUPPLEMENTATION && certificate != null && "APPROVED".equals(certificate.status())) {
            state = State.IN_PROGRESS;
        }
        boolean readOnly = row.getArchivedAt() != null;
        return new RequirementStep(step.id(), step.requirement(), step.kind(), state, step.reason(), step.fulfilledEvidenceId(),
            List.copyOf(options),
            accepted ? step.certificate() : null, readOnly || !accepted || (gated && !started), readOnly || !accepted
                || gated, step.sourceBypassId(), origins.get(step.sourceBypassId()), certificate);
    }
}
