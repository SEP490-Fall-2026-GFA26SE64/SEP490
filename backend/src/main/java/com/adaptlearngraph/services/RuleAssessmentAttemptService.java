package com.adaptlearngraph.services;

import com.adaptlearngraph.entities.AssessmentRulePolicyEntity;
import com.adaptlearngraph.entities.AuditEventEntity;
import com.adaptlearngraph.entities.OutboxEventEntity;
import com.adaptlearngraph.entities.ProcessingJobEntity;
import com.adaptlearngraph.entities.RuleAssessmentAttemptEntity;
import com.adaptlearngraph.entities.domain.AssessmentPolicyScope;
import com.adaptlearngraph.entities.domain.KnowledgeLevel;
import com.adaptlearngraph.entities.domain.RuleAssessment.Candidate;
import com.adaptlearngraph.entities.domain.RuleAssessment.Group;
import com.adaptlearngraph.entities.domain.RuleAssessment.GroupResult;
import com.adaptlearngraph.entities.domain.RuleAssessment.GroupRole;
import com.adaptlearngraph.entities.domain.RuleAssessment.GroupRule;
import com.adaptlearngraph.entities.domain.RuleAssessment.Option;
import com.adaptlearngraph.entities.domain.RuleAssessment.Paper;
import com.adaptlearngraph.entities.domain.RuleAssessment.Policy;
import com.adaptlearngraph.entities.domain.RuleAssessment.Purpose;
import com.adaptlearngraph.entities.domain.RuleAssessment.Requirement;
import com.adaptlearngraph.entities.domain.RuleAssessment;
import com.adaptlearngraph.entities.domain.SkillAssessmentScope;
import com.adaptlearngraph.exception.AssessmentFailure;
import com.adaptlearngraph.repository.AssessmentItemKnowledgeMappingJpaRepository;
import com.adaptlearngraph.repository.AssessmentPolicyCatalog;
import com.adaptlearngraph.repository.AssessmentRulePolicyJpaRepository;
import com.adaptlearngraph.repository.AuditEventJpaRepository;
import com.adaptlearngraph.repository.CurrentRoleSelectionStore;
import com.adaptlearngraph.repository.OutboxEventJpaRepository;
import com.adaptlearngraph.repository.PostgresAdvisoryLocks;
import com.adaptlearngraph.repository.ProcessingJobJpaRepository;
import com.adaptlearngraph.repository.RuleAssessmentAttemptJpaRepository;
import com.adaptlearngraph.repository.RuleAssessmentOutcomeJpaRepository;
import com.adaptlearngraph.repository.ScopedAssessmentPolicyJpaRepository;
import com.adaptlearngraph.services.AssessmentDemoAnswers.FillMode;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.security.SecureRandom;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import java.util.function.Predicate;
import java.util.function.Supplier;
import org.neo4j.driver.exceptions.Neo4jException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataAccessException;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.PageRequest;
import org.springframework.transaction.support.TransactionTemplate;

/** One shared persisted paper lifecycle for both separately configured purposes. */
public final class RuleAssessmentAttemptService {
    private static final Logger LOG = LoggerFactory.getLogger(RuleAssessmentAttemptService.class);

    public record Start(
        Purpose purpose,
        UUID expectedSelectionId,
        long expectedSelectionRevision,
        UUID previousAttemptId,
        UUID stepId,
        String moduleId,
        Integer moduleRevision,
        @com.fasterxml.jackson.annotation.JsonInclude(com.fasterxml.jackson.annotation.JsonInclude.Include.NON_NULL)
        UUID certificateSubmissionId
    ) {
        public Start(Purpose purpose, UUID expectedSelectionId, long expectedSelectionRevision, UUID previousAttemptId,
            UUID stepId, String moduleId, Integer moduleRevision) {
            this(purpose, expectedSelectionId, expectedSelectionRevision, previousAttemptId, stepId, moduleId, moduleRevision, null);
        }

        public boolean independent() {
            return purpose == Purpose.SKILL_ASSESSMENT && expectedSelectionId == null && expectedSelectionRevision == 0
                && certificateSubmissionId == null && stepId == null && moduleId != null && !moduleId.isBlank() && moduleRevision != null && moduleRevision > 0;
        }
        public boolean validContext() {
            return independent() || expectedSelectionId != null && expectedSelectionRevision > 0;
        }
    }

    public record Answer(long expectedRevision, int position, UUID itemVersionId, String selectedOptionId) {}

    public record Need(Requirement requirement, GroupRole role) {}

    public record Context(
        UUID selectionId,
        long selectionRevision,
        String contextKey,
        String snapshot,
        List<Need> groups
    ) {
        public Context {
            groups = List.copyOf(groups);
        }
    }

    public interface Contexts {
        Context resolve(RoleBaselineFlow.Actor actor, Start command);
        void assertCurrent(RoleBaselineFlow.Actor actor, Context context);
        default void assertAccessible(RoleBaselineFlow.Actor actor, String frozenContext) {}
        default String admissionIssue(RoleBaselineFlow.Actor actor, SkillAssessmentScope scope) {
            return null;
        }
        default SkillAssessmentScope scopeForModule(RoleBaselineFlow.Actor actor, String moduleId, int revision) {
            throw new AssessmentFailure(503, "SKILL_SCOPE_UNAVAILABLE");
        }
    }

    public record Question(
        int position,
        UUID itemVersionId,
        UUID groupId,
        String prompt,
        List<Option> options,
        String selectedOptionId,
        boolean mandatory
    ) {}

    public record GroupView(
        UUID id,
        String skillName,
        Requirement requirement,
        GroupRole role,
        int totalCount,
        int requiredCorrectCount,
        boolean mandatoryRequired
    ) {}

    public record Target(
        UUID selectionId,
        long selectionRevision,
        String roleId,
        String roleName,
        String levelId,
        String levelName,
        String jobPositionId,
        String jobPositionName,
        UUID stepId,
        String moduleId,
        Integer moduleRevision,
        UUID certificateSubmissionId
    ) {}

    public record View(
        UUID attemptId,
        Purpose purpose,
        Target target,
        String state,
        long revision,
        Instant startedAt,
        Instant deadlineAt,
        Instant observedAt,
        Instant finishedAt,
        String finishReason,
        UUID previousAttemptId,
        List<GroupView> groups,
        List<Question> questions,
        List<GroupResult> results
    ) {}

    public record AttemptSummary(
        UUID attemptId,
        Target target,
        String state,
        Instant startedAt,
        Instant deadlineAt,
        Instant finishedAt,
        String finishReason,
        UUID previousAttemptId
    ) {}

    public record SkillHistory(
        SkillAssessmentScope scope,
        List<AttemptSummary> items,
        List<AttemptSummary> activeAttempts,
        long totalAttempts,
        long unresolvedAttempts,
        int page,
        int pageSize,
        boolean hasMore,
        UUID previousAttemptId,
        Integer maxAttempts,
        Instant retakeAvailableAt,
        String policyIssue,
        Instant observedAt
    ) {}

    private final RoleBaselineFlow.Identity identity;
    private final CurrentRoleSelectionStore selections;
    private final Contexts contexts;
    private final RuleAssessmentAttemptJpaRepository attempts;
    private final AssessmentRulePolicyJpaRepository policies;
    private final ScopedAssessmentPolicyJpaRepository scopedPolicies;
    private final AssessmentPolicyCatalog policyCatalog;
    private final AssessmentItemKnowledgeMappingJpaRepository bank;
    private final OutboxEventJpaRepository outbox;
    private final ProcessingJobJpaRepository jobs;
    private final PostgresAdvisoryLocks locks;
    private final TransactionTemplate tx;
    private final ObjectMapper json;
    private final int maximum;
    private final AuditEventJpaRepository audit;
    private final RuleAssessmentPaperService papers;
    private SharedSkillAssessmentService sharedSkills;

    public RuleAssessmentAttemptService sharedSkills(SharedSkillAssessmentService value) {
        sharedSkills = value;
        return this;
    }

    private AssessmentRulePolicyEntity activePolicy(UUID org, AssessmentPolicyScope.Scope scope, Purpose purpose,
        String role, boolean persist) {
        var shared = purpose == Purpose.SKILL_ASSESSMENT && sharedSkills != null ? sharedSkills.resolve(org, scope,
            role, persist) : Optional.<AssessmentRulePolicyEntity> empty();
        return shared.or(() -> scopedPolicies.active(org, purpose.name(), scope.key())).orElseThrow(() -> new AssessmentFailure(422,
            "ASSESSMENT_POLICY_REQUIRED"));
    }

    public RuleAssessmentAttemptService(
        RoleBaselineFlow.Identity identity,
        CurrentRoleSelectionStore selections,
        Contexts contexts,
        RuleAssessmentAttemptJpaRepository attempts,
        AssessmentRulePolicyJpaRepository policies,
        ScopedAssessmentPolicyJpaRepository scopedPolicies,
        AssessmentPolicyCatalog policyCatalog,
        AssessmentItemKnowledgeMappingJpaRepository bank,
        OutboxEventJpaRepository outbox,
        ProcessingJobJpaRepository jobs,
        PostgresAdvisoryLocks locks,
        TransactionTemplate tx,
        ObjectMapper json,
        int maximum,
        AuditEventJpaRepository audit
    ) {
        if (maximum < 1 || maximum > 10000) {
            throw new IllegalArgumentException("Invalid paper capacity");
        }
        this.identity = identity;
        this.selections = selections;
        this.contexts = contexts;
        this.attempts = attempts;
        this.scopedPolicies = scopedPolicies;
        this.policyCatalog = policyCatalog;
        this.policies = policies;
        this.bank = bank;
        this.outbox = outbox;
        this.jobs = jobs;
        this.locks = locks;
        this.tx = tx;
        this.json = json;
        this.maximum = maximum;
        this.audit = audit;
        this.papers = new RuleAssessmentPaperService(attempts, json);
    }

    private RoleBaselineFlow.Actor actor() {
        return identity.requireEmployee();
    }

    public View latestHttp(
        String purpose,
        UUID selectionId,
        long selectionRevision,
        UUID stepId,
        String moduleId,
        Integer moduleRevision
    ) {
        return latestHttp(purpose, selectionId, selectionRevision, stepId, moduleId, moduleRevision, null);
    }

    public View latestHttp(String purpose, UUID selectionId, long selectionRevision, UUID stepId,
        String moduleId, Integer moduleRevision, UUID certificateSubmissionId) {
        return latest(new Start(Purpose.valueOf(purpose), selectionId, selectionRevision, null, stepId, moduleId,
            moduleRevision, certificateSubmissionId));
    }

    public void authorize() {
        actor();
    }

    public boolean autoFillAllowed(Predicate<RoleBaselineFlow.Actor> allowed) {
        return allowed.test(actor());
    }

    public boolean lotusAutoFillAllowed(UUID attempt, Predicate<RoleBaselineFlow.Actor> allowed) {
        var actor = actor();
        if (!allowed.test(actor)) {
            return false;
        }
        return interactive(actor, () -> {
            var row = owned(actor, attempt);
            return "IN_PROGRESS".equals(row.getState()) && attempts.clock().isBefore(row.getDeadlineAt())
                && AssessmentDemoAnswers.lotusPaper(actor, papers.view(actor, row, papers.read(actor, row)));
        });
    }

    /** Answers the real frozen paper through ordinary answer commands; never submits or awards results. */
    public View autoFill(UUID id, long expected, UUID key, Predicate<RoleBaselineFlow.Actor> allowed) {
        return autoFill(id, expected, key, allowed, actor -> false);
    }

    public View autoFill(
        UUID id,
        long expected,
        UUID key,
        Predicate<RoleBaselineFlow.Actor> allowed,
        Predicate<RoleBaselineFlow.Actor> lotusAllowed
    ) {
        var actor = actor();
        // The shared Employee permission also matches Lotus; retain its existing answer preset.
        if (lotusAllowed.test(actor)) {
            return fillAnswers(id, expected, key, actor, lotusAllowed, FillMode.LOTUS);
        }
        if (allowed.test(actor)) {
            return fillAnswers(id, expected, key, actor, allowed, FillMode.BRIGHTPATH);
        }
        throw new AssessmentFailure(403, "FORBIDDEN");
    }

    public View completeAnswers(UUID id, long expected, UUID key, Predicate<RoleBaselineFlow.Actor> allowed) {
        var actor = actor();
        if (!allowed.test(actor)) {
            throw new AssessmentFailure(403, "FORBIDDEN");
        }
        return fillAnswers(id, expected, key, actor, allowed, FillMode.ALL_CORRECT);
    }

    private View fillAnswers(
        UUID id,
        long expected,
        UUID key,
        RoleBaselineFlow.Actor a,
        Predicate<RoleBaselineFlow.Actor> allowed,
        FillMode mode
    ) {
        if (key == null || expected < 1) {
            throw new AssessmentFailure(400, "INVALID_REQUEST");
        }
        var command = AssessmentDemoAnswers.command(mode, id, expected);
        String hash = RoleBaselineFlow.hash(write(command));
        return interactive(a, () -> {
            var replay = receipt(a, "RULE_AUTO_FILL", id.toString(), key, hash);
            if (replay.isPresent()) {
                return replay.get();
            }
            var row = owned(a, id);
            if (!"IN_PROGRESS".equals(row.getState()) || !attempts.clock().isBefore(row.getDeadlineAt())) {
                throw new AssessmentFailure(409, "ATTEMPT_NOT_IN_PROGRESS");
            }
            if (row.getRevision() != expected) {
                throw new AssessmentFailure(409, "STALE_ATTEMPT_REVISION");
            }
            contexts.assertAccessible(a, row.getContextSnapshot());
            var frozen = papers.read(a, row);
            var current = readLocked(a, id);
            var strategy = AssessmentDemoAnswers.forPaper(mode, a, current, "BASELINE".equals(row.getPurpose()), row.getPreviousAttemptId());
            for (var group : frozen.paper().groups()) {
                int quota = strategy.correctQuota(group);
                var ordered = new ArrayList<>(group.items());
                ordered.sort(Comparator.comparing(Candidate::mandatory).reversed().thenComparing(c -> c.itemVersionId().toString()));
                for (var item : ordered) {
                    if (!allowed.test(a)) {
                        throw new AssessmentFailure(403, "FORBIDDEN");
                    }
                    String choice = quota-- > 0 ? item.correctOptionId() : item.options().stream().map(Option::id)
                        .filter(option -> !option.equals(item.correctOptionId())).findFirst().orElseThrow(this::integrity);
                    var shown = current.questions().stream().filter(q -> q.itemVersionId().equals(item.itemVersionId()))
                        .findFirst().orElseThrow(this::integrity);
                    if (!Objects.equals(shown.selectedOptionId(), choice)) {
                        current = answer(id, new Answer(current.revision(), shown.position(), item.itemVersionId(),
                            choice), UUID.nameUUIDFromBytes((key + ":" + shown.position()).getBytes(StandardCharsets.UTF_8)));
                    }
                    if (!"IN_PROGRESS".equals(current.state())) {
                        throw new AssessmentFailure(409, "ATTEMPT_NOT_IN_PROGRESS");
                    }
                }
            }
            retain(a, "RULE_AUTO_FILL", id.toString(), key, hash, current, UUID.randomUUID());
            return current;
        });
    }

    private void reauthorize(RoleBaselineFlow.Actor a) {
        if (!a.equals(actor())) {
            throw new AssessmentFailure(403, "FORBIDDEN");
        }
    }

    public View latest(Start command) {
        var a = actor();
        if (command == null || command.purpose() == null || !command.validContext()) {
            throw new AssessmentFailure(400, "INVALID_REQUEST");
        }
        var context = contexts.resolve(a, command);
        var id = selections.transaction(a, () -> {
            reauthorize(a);
            contexts.assertCurrent(a, context);
            if (command.purpose() == Purpose.SKILL_ASSESSMENT) {
                var scope = skillScope(context);
                ensureResolved(a, scope);
                var active = activeSkill(a, scope, true);
                if (active.size() > 1) {
                    throw new AssessmentFailure(409, "MULTIPLE_ACTIVE_SKILL_ASSESSMENTS");
                }
                if (!active.isEmpty() && !sameSkillRole(active.getFirst(), context)) {
                    throw new AssessmentFailure(409, "ASSESSMENT_IN_PROGRESS");
                }
                return active.isEmpty() ? latestSkill(a, scope).filter(row -> sameSkillRole(row, context))
                    .map(RuleAssessmentAttemptEntity::getId) : Optional.of(active.getFirst().getId());
            }
            return attempts.contextHistory(a.organizationId(), a.learnerId(), command.purpose().name(), context.contextKey(),
                PageRequest.of(0, 1)).stream()
                .map(RuleAssessmentAttemptEntity::getId).findFirst();
        });
        return id.map(this::resume).orElse(null);
    }

    public View start(Start command, UUID key) {
        var a = actor();
        if (command == null || command.purpose() == null || key == null || !command.validContext()) {
            throw new AssessmentFailure(400, "INVALID_REQUEST");
        }
        String resource = "ASSESSMENT_START", hash = RoleBaselineFlow.hash(write(command));
        // Replays hash the client command, never a newly changed catalog/policy/evidence snapshot.
        var retained = selections.transaction(a, () -> {
            reauthorize(a);
            return receipt(a, "RULE_START", resource, key, hash);
        });
        if (retained.isPresent()) {
            return retained.get();
        }
        var context = contexts.resolve(a, command);
        return interactive(a, () -> {
            contexts.assertCurrent(a, context);
            var replay = receipt(a, "RULE_START", resource, key, hash);
            if (replay.isPresent()) {
                return replay.get();
            }
            SkillAssessmentScope skill = command.purpose() == Purpose.SKILL_ASSESSMENT ? skillScope(context) : null;
            List<RuleAssessmentAttemptEntity> history;
            if (skill != null) {
                ensureResolved(a, skill);
                var active = activeSkill(a, skill, true);
                if (active.size() > 1) {
                    throw new AssessmentFailure(409, "MULTIPLE_ACTIVE_SKILL_ASSESSMENTS");
                }
                if (active.size() == 1) {
                    if (!sameSkillRole(active.getFirst(), context)) {
                        throw new AssessmentFailure(409, "ASSESSMENT_IN_PROGRESS");
                    }
                    var result = readLocked(a, active.getFirst().getId());
                    retain(a, "RULE_START", resource, key, hash, result, UUID.randomUUID());
                    return result;
                }
                history = latestSkill(a, skill).stream().toList();
            } else {
                history = attempts.contextHistory(a.organizationId(), a.learnerId(), command.purpose().name(), context.contextKey(),
                    PageRequest.of(0, 1));
                if (!history.isEmpty() && "IN_PROGRESS".equals(history.getFirst().getState())) {
                    var current = history.getFirst();
                    if (command.previousAttemptId() != null) {
                        throw new AssessmentFailure(409, "ASSESSMENT_IN_PROGRESS");
                    }
                    var result = readLocked(a, current.getId());
                    retain(a, "RULE_START", resource, key, hash, result, UUID.randomUUID());
                    return result;
                }
            }
            if (history.isEmpty() != (command.previousAttemptId() == null) || !history.isEmpty() && !history.getFirst().getId().equals(command.previousAttemptId())) {
                throw new AssessmentFailure(409, "RETAKE_CONTEXT_CHANGED");
            }
            if (context.groups().isEmpty()) {
                throw new AssessmentFailure(409, "ASSESSMENT_NOT_REQUIRED");
            }
            ObjectNode policyContext;
            try {
                policyContext = (ObjectNode) json.readTree(context.snapshot());
            } catch (IOException invalid) {
                throw integrity();
            }
            String ownerId = command.purpose() == Purpose.BASELINE ? policyContext.path("roleId").asText() : context.groups().getFirst().requirement().skillId();
            String levelId = command.purpose() == Purpose.BASELINE ? policyContext.path("levelId").asText() : context.groups().getFirst().requirement().knowledgeLevel().name();
            var scope = policyCatalog.scopes(a.organizationId(), command.purpose()).stream()
                .filter(s -> s.ownerId().equals(ownerId) && (command.purpose() == Purpose.BASELINE ? s.sharedBaseline() : s.contextLevelId().equals(levelId)))
                .findFirst().orElseThrow(() -> new AssessmentFailure(422, "ASSESSMENT_POLICY_REQUIRED"));
            if (skill != null && scope.groups().stream().noneMatch(g -> g.requirement().skillId().equals(skill.skillId())
                    && g.requirement().knowledgeLevel() == skill.knowledgeLevel() && skill.skillVersion().equals(g.skillVersion()))) {
                throw new AssessmentFailure(409, "SKILL_VERSION_CHANGED");
            }
            String policyRole = command.purpose() == Purpose.SKILL_ASSESSMENT && !command.independent() ? policyContext.path("roleId").asText() : null;
            if (policyRole != null && policyRole.isBlank()) {
                throw integrity();
            }
            policyContext.put("policyScopeKey", command.purpose() == Purpose.SKILL_ASSESSMENT ? SharedSkillAssessmentService.paperKey(scope,
                policyRole) : scope.key());
            var policy = activePolicy(a.organizationId(), scope, command.purpose(), policyRole, true);
            if (!scope.ready() || !scope.matchesCatalog(policy.getCatalogHash())) {
                throw new AssessmentFailure(422, "ASSESSMENT_POLICY_CATALOG_CHANGED");
            }
            var config = read(policy.getConfiguration(), Policy.class);
            if (command.purpose() == Purpose.BASELINE && config.baselineTiming() == null) {
                throw new AssessmentFailure(422, "ASSESSMENT_POLICY_REQUIRED");
            }
            if (!RoleBaselineFlow.hash(policy.getHashDomain() + "\n" + command.purpose() + "\n" + write(config)).equals(policy.getConfigurationHash())) {
                throw integrity();
            }
            if ((skill == null ? attempts.contextCount(a.organizationId(), a.learnerId(), command.purpose().name(),
                context.contextKey()) : skillCount(a, skill)) >= config.maxAttempts()) {
                throw new AssessmentFailure(409, "RETAKE_LIMIT_REACHED");
            }
            Instant now = attempts.clock();
            if (!history.isEmpty() && now.isBefore(history.getFirst().getFinishedAt().plusSeconds(config.retakeWaitSeconds()))) {
                throw new AssessmentFailure(409, "RETAKE_NOT_YET_AVAILABLE");
            }
            var selected = selectGroups(a, command, context, scope, config, levelId);
            var groups = selected.groups();
            int count = selected.count();
            now = attempts.clock();
            // Start the timer only after a complete paper is available.
            int duration;
            try {
                duration = config.durationSeconds(count);
            } catch (ArithmeticException overflow) {
                throw new AssessmentFailure(422, "ASSESSMENT_DURATION_OUT_OF_RANGE");
            }
            var paper = new Paper(command.purpose(), groups, now, now.plusSeconds(duration));
            if (config.baselineTiming() != null) {
                policyContext.put("timePerQuestionSeconds", config.baselineTiming().secondsPerQuestion());
            }
            String snapshot;
            snapshot = write(Map.of("context", policyContext, "groupCount", groups.size(), "itemCount", count));
            UUID id = UUID.randomUUID();
            attempts.insert(new RuleAssessmentAttemptEntity(id, a.organizationId(), a.learnerId(), command.purpose().name(),
                skill == null ? context.contextKey() : skill.contextKey(),
                context.selectionId(), context.selectionRevision(), policy.getId(), policy.getConfigurationHash(),
                snapshot, now, paper.deadlineAt(), command.previousAttemptId()));
            freezePaper(a, id, paper);
            var result = readLocked(a, id);
            audit.insert(new AuditEventEntity(UUID.randomUUID(), a.learnerId(), "rule-assessment",
                command.previousAttemptId() == null ? "RULE_ASSESSMENT_STARTED" : "RULE_ASSESSMENT_RETAKE_STARTED",
                id, Long.toString(result.revision()), now, "ACCEPTED", id));
            retain(a, "RULE_START", resource, key, hash, result, UUID.randomUUID());
            return result;
        });
    }

    private RuleAssessmentAttemptEntity owned(RoleBaselineFlow.Actor a, UUID id) {
        if (id == null) {
            throw new AssessmentFailure(400, "INVALID_REQUEST");
        }
        return attempts.lock(a.organizationId(), a.learnerId(), id).orElseThrow(() -> new AssessmentFailure(404, "NOT_FOUND"));
    }

    private String write(Object value) {
        try {
            return json.writeValueAsString(value);
        } catch (Exception invalid) {
            throw integrity();
        }
    }

    private <T> T read(String value, Class<T> type) {
        try {
            return json.readValue(value, type);
        } catch (Exception invalid) {
            throw integrity();
        }
    }

    private static final String INTEGRITY = "ASSESSMENT_INTEGRITY_FAILURE";

    private AssessmentFailure integrity() {
        return new AssessmentFailure(503, INTEGRITY);
    }

    private Optional<View> receipt(RoleBaselineFlow.Actor a, String operation, String resource, UUID key, String hash) {
        return policies.receipt(a.organizationId(), a.learnerId(), operation, resource, key).map(r -> {
            if (!r.getHash().equals(hash)) {
                throw new AssessmentFailure(409, "IDEMPOTENCY_CONFLICT");
            }
            return read(r.getOutcome(), View.class);
        });
    }

    private void retain(
        RoleBaselineFlow.Actor a,
        String operation,
        String resource,
        UUID key,
        String hash,
        View result,
        UUID id
    ) {
        policies.retain(id, a.organizationId(), a.learnerId(), operation, resource, key, hash, write(result));
    }

    private <T> T interactive(RoleBaselineFlow.Actor a, Supplier<T> work) {
        return selections.transaction(a, () -> {
            reauthorize(a);
            var result = work.get();
            reauthorize(a);
            return result;
        });
    }

    public View resume(UUID id) {
        var a = actor();
        return interactive(a, () -> readLocked(a, id));
    }

    public List<View> history(int page, int size) {
        return history(page, size, null, null);
    }

    public List<View> history(int page, int size, String moduleId, Integer moduleRevision) {
        return history(page, size, moduleId, moduleRevision, null);
    }

    public List<View> history(int page, int size, String moduleId, Integer moduleRevision, String purpose) {
        var a = actor();
        if (page < 0 || size < 1 || size > 100) {
            throw new AssessmentFailure(400, "INVALID_REQUEST");
        }
        if (purpose != null && !Set.of("BASELINE", "SKILL_ASSESSMENT").contains(purpose)) {
            throw new AssessmentFailure(400, "INVALID_REQUEST");
        }
        if (moduleId != null && "BASELINE".equals(purpose)) {
            throw new AssessmentFailure(400, "INVALID_REQUEST");
        }
        if ((moduleId == null) != (moduleRevision == null) || moduleId != null
                && (moduleId.isBlank() || moduleId.length() > 200 || moduleRevision < 1)) {
            throw new AssessmentFailure(400, "INVALID_REQUEST");
        }
        return selections.transaction(a, () -> {
            reauthorize(a);
            var rows = moduleId == null ? (purpose == null ? attempts.history(a.organizationId(), a.learnerId(), PageRequest.of(page,
                size)) :
                attempts.purposeHistory(a.organizationId(), a.learnerId(), purpose, PageRequest.of(page, size))) :
            attempts.moduleHistory(a.organizationId(), a.learnerId(), moduleId, moduleRevision, PageRequest.of(page,
                size));
            var result = rows.stream()
                .map(row -> readLocked(a, row.getId())).toList();
            reauthorize(a);
            return result;
        });
    }

    public SkillHistory skillHistory(String skillId, String level, String version, int page, int size) {
        var a = actor();
        SkillAssessmentScope scope;
        try {
            scope = new SkillAssessmentScope(skillId, KnowledgeLevel.valueOf(level), version);
        } catch (RuntimeException invalid) {
            throw new AssessmentFailure(400, "INVALID_REQUEST");
        }
        return skillHistory(a, scope, page, size, selections.current(a).map(selection -> selection.role().id())
                .orElse(null));
    }

    public SkillHistory moduleSkillHistory(String moduleId, int revision, int page, int size, String learningContext) {
        var a = actor();
        if (moduleId == null || moduleId.isBlank() || moduleId.length() > 200 || revision < 1) {
            throw new AssessmentFailure(400, "INVALID_REQUEST");
        }
        if (!Set.of("ROLE", "INDEPENDENT").contains(learningContext)) {
            throw new AssessmentFailure(400, "INVALID_REQUEST");
        }
        var role = "ROLE".equals(learningContext) ? selections.current(a).orElseThrow(() -> new AssessmentFailure(409,
            "SELECTION_REQUIRED")).role().id() : null;
        return skillHistory(a, contexts.scopeForModule(a, moduleId, revision), page, size, role);
    }

    private SkillHistory skillHistory(RoleBaselineFlow.Actor a, SkillAssessmentScope scope, int page, int size, String policyRole) {
        if (page < 0 || page > 10000 || size < 1 || size > 100) {
            throw new AssessmentFailure(400, "INVALID_REQUEST");
        }
        return selections.transaction(a, () -> {
            reauthorize(a);
            var rows = attempts.skillHistory(a.organizationId(), a.learnerId(), scope.skillId(), scope.knowledgeLevel().name(),
                scope.skillVersion(), size + 1, page * size);
            var active = activeSkill(a, scope, false);
            var latest = latestSkill(a, scope);
            long unresolved = attempts.unresolvedSkillCount(a.organizationId(), a.learnerId(), scope.skillId(), scope.knowledgeLevel().name());
            Integer max = null;
            Instant available = null;
            String issue = null;
            try {
                var catalog = policyCatalog.scopes(a.organizationId(), Purpose.SKILL_ASSESSMENT).stream()
                    .filter(c -> c.ownerId().equals(scope.skillId()) && c.contextLevelId().equals(scope.knowledgeLevel().name()))
                    .findFirst()
                    .orElseThrow(() -> new AssessmentFailure(422, "ASSESSMENT_POLICY_REQUIRED"));
                if (catalog.groups().stream().noneMatch(g -> g.requirement().skillId().equals(scope.skillId()) && g.requirement().knowledgeLevel() == scope.knowledgeLevel()
                        && scope.skillVersion().equals(g.skillVersion()))) {
                    throw new AssessmentFailure(409, "SKILL_VERSION_CHANGED");
                }
                var policy = activePolicy(a.organizationId(), catalog, Purpose.SKILL_ASSESSMENT, policyRole, false);
                if (!catalog.ready() || !catalog.matchesCatalog(policy.getCatalogHash())) {
                    throw new AssessmentFailure(422, "ASSESSMENT_POLICY_CATALOG_CHANGED");
                }
                var config = read(policy.getConfiguration(), Policy.class);
                if (!RoleBaselineFlow.hash(policy.getHashDomain() + "\n" + Purpose.SKILL_ASSESSMENT + "\n" + write(config)).equals(policy.getConfigurationHash())) {
                    throw integrity();
                }
                max = config.maxAttempts();
                if (latest.isPresent()) {
                    available = latest.get().getFinishedAt().plusSeconds(config.retakeWaitSeconds());
                }
            } catch (AssessmentFailure missing) {
                issue = missing.code;
            } catch (DataAccessException | Neo4jException unavailable) {
                issue = "DEPENDENCY_UNAVAILABLE";
            }
            var admission = contexts.admissionIssue(a, scope);
            if (admission != null) {
                issue = admission;
            }
            var result = new SkillHistory(scope, rows.stream().limit(size).map(papers::summary).toList(), active.stream()
                    .map(papers::summary).toList(),
                skillCount(a, scope), unresolved, page, size, rows.size() > size, latest.map(RuleAssessmentAttemptEntity::getId)
                    .orElse(null), max, available, issue, attempts.clock());
            reauthorize(a);
            return result;
        });
    }

    /** Until Role-specific admission is migrated, never reuse another Role's frozen paper as this Role's new start. */
    private boolean sameSkillRole(RuleAssessmentAttemptEntity row, Context context) {
        try {
            var frozen = json.readTree(row.getContextSnapshot()).path("context");
            var current = json.readTree(context.snapshot());
            boolean oldIndependent = "INDEPENDENT_SKILL".equals(frozen.path("learningContext").asText());
            boolean newIndependent = "INDEPENDENT_SKILL".equals(current.path("learningContext").asText());
            return oldIndependent == newIndependent && (oldIndependent || !current.path("roleId").asText().isBlank()
                    && current.path("roleId").asText().equals(frozen.path("roleId").asText()));
        } catch (IOException invalid) {
            throw integrity();
        }
    }

    private SkillAssessmentScope skillScope(Context context) {
        try {
            var mains = context.groups().stream().filter(g -> g.role() == GroupRole.MAIN).toList();
            if (mains.size() != 1) {
                throw new IllegalArgumentException();
            }
            var main = mains.getFirst().requirement();
            return SkillAssessmentScope.fromDefinitions(json.readTree(context.snapshot()).get("requirements"), main.skillId(),
                main.knowledgeLevel());
        } catch (Exception invalid) {
            throw new AssessmentFailure(409, "SKILL_SCOPE_RECONCILIATION_REQUIRED");
        }
    }

    private void ensureResolved(RoleBaselineFlow.Actor a, SkillAssessmentScope s) {
        if (attempts.unresolvedSkillCount(a.organizationId(), a.learnerId(), s.skillId(), s.knowledgeLevel().name()) > 0) {
            throw new AssessmentFailure(409, "SKILL_SCOPE_RECONCILIATION_REQUIRED");
        }
    }

    private long skillCount(RoleBaselineFlow.Actor a, SkillAssessmentScope s) {
        return attempts.skillCount(a.organizationId(), a.learnerId(), s.skillId(), s.knowledgeLevel().name(), s.skillVersion());
    }

    private Optional<RuleAssessmentAttemptEntity> latestSkill(RoleBaselineFlow.Actor a, SkillAssessmentScope s) {
        return attempts.skillLatestFinished(a.organizationId(), a.learnerId(), s.skillId(), s.knowledgeLevel().name(),
            s.skillVersion()).stream().findFirst();
    }

    private List<RuleAssessmentAttemptEntity> activeSkill(RoleBaselineFlow.Actor a, SkillAssessmentScope s, boolean finishDue) {
        var rows = attempts.skillActive(a.organizationId(), a.learnerId(), s.skillId(), s.knowledgeLevel().name(),
            s.skillVersion());
        if (rows.size() > 1000) {
            throw new AssessmentFailure(503, "ACTIVE_SKILL_HISTORY_LIMIT");
        }
        if (finishDue) {
            for (var row : rows) {
                if (!attempts.clock().isBefore(row.getDeadlineAt())) {
                    readLocked(a, row.getId());
                }
            }
            return attempts.skillActive(a.organizationId(), a.learnerId(), s.skillId(), s.knowledgeLevel().name(),
                s.skillVersion());
        }
        return rows;
    }

    public View answer(UUID id, Answer answer, UUID key) {
        var a = actor();
        if (id == null || answer == null || key == null || answer.expectedRevision() < 1 || answer.itemVersionId() == null
                || answer.position() < 1 || answer.selectedOptionId() == null || answer.selectedOptionId().length() > 200) {
            throw new AssessmentFailure(400, "INVALID_REQUEST");
        }
        String hash = RoleBaselineFlow.hash(write(answer));
        try {
            return interactive(a, () -> {
                var replay = receipt(a, "RULE_ANSWER", id.toString(), key, hash);
                if (replay.isPresent()) {
                    return replay.get();
                }
                var row = owned(a, id);
                if (!"IN_PROGRESS".equals(row.getState()) || !attempts.clock().isBefore(row.getDeadlineAt())) {
                    return finalizeAndRetain(a, row, "RULE_ANSWER", key, hash);
                }
                contexts.assertAccessible(a, row.getContextSnapshot());
                if (row.getRevision() != answer.expectedRevision()) {
                    throw new AssessmentFailure(409, "STALE_ATTEMPT_REVISION");
                }
                var item = attempts.paper(a.organizationId(), a.learnerId(), id).stream()
                    .filter(i -> i.getPosition() == answer.position() && i.getItemVersionId().equals(answer.itemVersionId()))
                    .findFirst()
                    .orElseThrow(() -> new AssessmentFailure(400, "INVALID_PRESENTED_ITEM"));
                if (papers.options(item.getResponseSchema()).stream().noneMatch(o -> o.id().equals(answer.selectedOptionId()))) {
                    throw new AssessmentFailure(400, "INVALID_OPTION");
                }
                UUID command = UUID.randomUUID();
                if (attempts.advance(a.organizationId(), a.learnerId(), id, answer.expectedRevision()) != 1) {
                    return finalizeAndRetain(a, owned(a, id), "RULE_ANSWER", key, hash);
                }
                if (attempts.answer(a.organizationId(), a.learnerId(), id, answer.position(), write(answer.selectedOptionId()),
                    papers.correctOption(item.getProtectedKey()).equals(answer.selectedOptionId()), command) != 1) {
                    throw integrity();
                }
                var result = readLocked(a, id);
                retain(a, "RULE_ANSWER", id.toString(), key, hash, result, command);
                return result;
            });
        } catch (DataIntegrityViolationException failed) {
            // An answer can cross the deadline between revision advance and its DB timestamp.
            // The failed transaction has rolled back. Finalize in a fresh owned transaction; never count the late response.
            return interactive(a, () -> {
                var row = owned(a, id);
                if ("IN_PROGRESS".equals(row.getState()) && attempts.clock().isBefore(row.getDeadlineAt())) {
                    throw failed;
                }
                var replay = receipt(a, "RULE_ANSWER", id.toString(), key, hash);
                if (replay.isPresent()) {
                    return replay.get();
                }
                return finalizeAndRetain(a, row, "RULE_ANSWER", key, hash);
            });
        }
    }

    public View submit(UUID id, long revision, UUID key) {
        var a = actor();
        if (id == null || key == null || revision < 1) {
            throw new AssessmentFailure(400, "INVALID_REQUEST");
        }
        String hash = RoleBaselineFlow.hash("SUBMIT\n" + revision);
        return interactive(a, () -> {
            var replay = receipt(a, "RULE_SUBMIT", id.toString(), key, hash);
            if (replay.isPresent()) {
                return replay.get();
            }
            var row = owned(a, id);
            if ("IN_PROGRESS".equals(row.getState()) && attempts.clock().isBefore(row.getDeadlineAt())) {
                contexts.assertAccessible(a, row.getContextSnapshot());
            }
            if ("IN_PROGRESS".equals(row.getState()) && attempts.clock().isBefore(row.getDeadlineAt()) && row.getRevision() != revision) {
                throw new AssessmentFailure(409, "STALE_ATTEMPT_REVISION");
            }
            return finalizeAndRetain(a, row, "RULE_SUBMIT", key, hash);
        });
    }

    private View finalizeAndRetain(
        RoleBaselineFlow.Actor a,
        RuleAssessmentAttemptEntity row,
        String operation,
        UUID key,
        String hash
    ) {
        var result = finalizeNow(a, row);
        retain(a, operation, row.getId().toString(), key, hash, result, UUID.randomUUID());
        return result;
    }

    private View readLocked(RoleBaselineFlow.Actor a, UUID id) {
        var row = owned(a, id);
        if ("IN_PROGRESS".equals(row.getState()) && !attempts.clock().isBefore(row.getDeadlineAt())) {
            return finalizeNow(a, row);
        }
        if ("IN_PROGRESS".equals(row.getState())) {
            contexts.assertAccessible(a, row.getContextSnapshot());
        }
        return papers.view(a, row, papers.read(a, row));
    }

    private View finalizeNow(RoleBaselineFlow.Actor a, RuleAssessmentAttemptEntity row) {
        var data = papers.read(a, row);
        if ("FINALIZED".equals(row.getState())) {
            return papers.view(a, row, data);
        }
        var results = RuleAssessment.score(data.paper(), data.answers());
        for (var result : results) {
            if (attempts.result(a.organizationId(), a.learnerId(), row.getId(), result.groupId(), result.correctCount(),
                result.totalCount(),
                result.mandatorySatisfied(), result.passed(), result.vetoTriggered(), write(result.reasons())) != 1) {
                throw integrity();
            }
        }
        if (attempts.finish(a.organizationId(), a.learnerId(), row.getId(), row.getRevision()) != 1) {
            throw new AssessmentFailure(409, "STALE_ATTEMPT_REVISION");
        }
        var finished = owned(a, row.getId());
        var payload = new LinkedHashMap<String, Object>();
        payload.put("payloadVersion", 1);
        payload.put("organizationId", a.organizationId());
        payload.put("learnerId", a.learnerId());
        payload.put("attemptId", row.getId());
        payload.put("purpose", row.getPurpose());
        payload.put("selectionId", row.getSelectionId());
        payload.put("results", results);
        payload.put("finishedAt", finished.getFinishedAt());
        UUID event = UUID.randomUUID();
        outbox.insert(new OutboxEventEntity(event, "RULE_ASSESSMENT_FINALIZED", row.getId(), finished.getRevision(),
            json.convertValue(payload, new TypeReference<Map<String, Object>>() {}), row.getId(), finished.getFinishedAt()));
        jobs.insert(new ProcessingJobEntity(UUID.randomUUID(), event, RuleAssessmentOutcomeJpaRepository.HANDLER,
            finished.getFinishedAt(), finished.getFinishedAt()));
        audit.insert(new AuditEventEntity(UUID.randomUUID(), "DEADLINE".equals(finished.getFinishReason()) ? null : a.learnerId(),
            "rule-assessment", "RULE_ASSESSMENT_FINALIZED", row.getId(), Long.toString(finished.getRevision()), finished.getFinishedAt(),
            "ACCEPTED", row.getId()));
        return papers.view(a, finished, data);
    }

    /** Bounded internal queue: authority comes from persisted attempt owners, never a client organization field. */
    public void expireDue() {
        for (var due : attempts.deadlines(10)) {
            try {
                tx.executeWithoutResult(status -> {
                    var owner = new RoleBaselineFlow.Actor(due.getOrganizationId(), due.getLearnerId());
                    locks.lock("AB-ATTEMPT-ACTOR-V1\n" + owner.organizationId() + "\n" + owner.learnerId());
                    var row = owned(owner, due.getId());
                    if ("IN_PROGRESS".equals(row.getState()) && !attempts.clock().isBefore(row.getDeadlineAt())) {
                        finalizeNow(owner, row);
                    }
                });
            } catch (RuntimeException failure) {
                String code = failure instanceof AssessmentFailure known ? known.code : failure.getClass().getSimpleName();
                boolean permanent = INTEGRITY.equals(code);
                if (permanent) {
                    LOG.error("Rule attempt {} in organization {} cannot be finalized ({}): its stored paper is incomplete; parked until repaired",
                        due.getId(), due.getOrganizationId(), code);
                } else {
                    LOG.warn("Rule attempt {} in organization {} needs finalization retry ({})", due.getId(),
                        due.getOrganizationId(), code);
                }
                try {
                    tx.executeWithoutResult(status -> {
                        if (permanent) {
                            attempts.parkFinalization(due.getOrganizationId(), due.getLearnerId(), due.getId(), code);
                        } else {
                            attempts.deferFinalization(due.getOrganizationId(), due.getLearnerId(), due.getId(), code);
                        }
                    });
                } catch (RuntimeException unavailable) {
                    LOG.warn("Could not retain finalization retry for attempt {}", due.getId());
                }
            }
        }
    }

    public SkillHistory skillScopeHistory(
        String skillId,
        String knowledgeLevel,
        String skillVersion,
        String moduleId,
        Integer moduleRevision,
        int page,
        int size,
        String learningContext
    ) {
        authorize();
        boolean bySkill = skillId != null || knowledgeLevel != null || skillVersion != null;
        if (bySkill) {
            if (skillId == null || knowledgeLevel == null || skillVersion == null || moduleId != null || moduleRevision != null) {
                throw new AssessmentFailure(400, "INVALID_REQUEST");
            }
            return skillHistory(skillId, knowledgeLevel, skillVersion, page, size);
        }
        if (moduleId == null || moduleRevision == null) {
            throw new AssessmentFailure(400, "INVALID_REQUEST");
        }
        return moduleSkillHistory(moduleId, moduleRevision, page, size, learningContext);
    }

    private record SelectedGroups(List<Group> groups, int count) {}

    private SelectedGroups selectGroups(
        RoleBaselineFlow.Actor a,
        Start command,
        Context context,
        AssessmentPolicyScope.Scope scope,
        Policy config,
        String levelId
    ) {
        var groups = new ArrayList<Group>();
        int count = 0;
        var random = new SecureRandom();
        locks.lock("question-bank:" + a.organizationId());
        for (var need : context.groups()) {
            GroupRule rule;
            try {
                rule = config.require(need.requirement());
            } catch (IllegalArgumentException missing) {
                throw new AssessmentFailure(422, "GROUP_POLICY_REQUIRED");
            }
            var pool = bank.eligible(a.organizationId(), need.requirement().skillId(), need.requirement().knowledgeLevel().name(),
                scope.groups().stream().filter(g -> g.requirement().key().equals(need.requirement().key()))
                    .findFirst().orElseThrow(() -> new AssessmentFailure(422, "GROUP_POLICY_REQUIRED")).skillVersion(),
                maximum + 1);
            if (pool.size() > maximum) {
                throw new AssessmentFailure(422, "BANK_QUERY_LIMIT_EXCEEDED");
            }
            if (command.purpose() == Purpose.BASELINE) {
                var unique = new LinkedHashMap<UUID, AssessmentItemKnowledgeMappingJpaRepository.Candidate>();
                pool.forEach(candidate -> unique.putIfAbsent(candidate.getItemVersionId(), candidate));
                pool = List.copyOf(unique.values());
                if (pool.isEmpty()) {
                    var member = scope.memberLevels().stream().filter(value -> value.id().equals(levelId))
                        .findFirst();
                    var group = scope.groups().stream().filter(value -> value.requirement().key().equals(need.requirement().key()))
                        .findFirst().orElseThrow();
                    throw new AssessmentFailure(422, "REQUIRED_GROUP_BANK_EMPTY", List.of(new BaselinePolicyEditor.BankIssue(levelId,
                        member.map(AssessmentPolicyScope.MemberLevel::name).orElse(levelId), need.requirement().skillId(),
                        group.skillName(), need.requirement().knowledgeLevel())));
                }
                if (pool.size() < rule.totalCount()) {
                    throw new AssessmentFailure(422, "INSUFFICIENT_APPROVED_GROUP_BANK");
                }
            }
            if ((count += rule.totalCount()) > maximum) {
                throw new AssessmentFailure(422, "PAPER_CAPACITY_EXCEEDED");
            }
            try {
                var candidates = pool.stream().map(c -> new Candidate(c.getItemVersionId(), need.requirement(), c.getOutcomeCode(),
                    c.getMandatory(),
                    c.getPrompt(), papers.options(c.getResponseSchema()), papers.correctOption(c.getProtectedKey()),
                    c.getContentHash(), c.getMappingHash())).toList();
                groups.add(RuleAssessment.select(need.requirement(), need.role(), rule, candidates, random));
            } catch (IllegalArgumentException insufficient) {
                throw new AssessmentFailure(422, "INSUFFICIENT_APPROVED_GROUP_BANK");
            }
        }
        return new SelectedGroups(groups, count);
    }

    private void freezePaper(RoleBaselineFlow.Actor a, UUID id, Paper paper) {
        int position = 0;
        for (var group : paper.groups()) {
            var requirement = group.requirement();
            var rule = group.rule();
            attempts.freezeGroup(id, group.id(), a.organizationId(), a.learnerId(), requirement.skillId(), requirement.knowledgeLevel().name(),
                write(requirement.outcomeCodes()), group.role().name(), rule.totalCount(), rule.requiredCorrectCount(),
                rule.mandatoryRequired(), rule.allWrongVeto(), rule.mandatoryCount());
            for (var item : group.items()) {
                attempts.freezeItem(id, group.id(), ++position, a.organizationId(), item.itemVersionId(),
                    write(Map.of("optionIds", item.options().stream().map(Option::id).toList(), "contentHash", item.contentHash(),
                    "mappingHash", item.mappingHash())), item.mandatory());
            }
        }
    }
}
