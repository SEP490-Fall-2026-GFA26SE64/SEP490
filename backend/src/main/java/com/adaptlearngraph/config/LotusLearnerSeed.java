package com.adaptlearngraph.config;

import com.adaptlearngraph.config.DemoOrganizationsSeedBootstrap.Person;
import com.adaptlearngraph.constants.TransactionManagers;
import com.adaptlearngraph.entities.domain.KnowledgeLevel;
import com.adaptlearngraph.entities.domain.ModuleAuthoring;
import com.adaptlearngraph.entities.domain.QuestionBank;
import com.adaptlearngraph.entities.domain.RuleAssessment.Purpose;
import com.adaptlearngraph.entities.domain.SubscriptionAccessPolicy;
import com.adaptlearngraph.repository.*;
import com.adaptlearngraph.repository.InitialPathwayPorts.Actor;
import com.adaptlearngraph.repository.InitialPathwayPorts.Actors;
import com.adaptlearngraph.repository.InitialPathwayPorts.Receipts;
import com.adaptlearngraph.repository.InitialPathwayPorts.ReviewAssignments;
import com.adaptlearngraph.repository.InitialPathwayPorts.Role;
import com.adaptlearngraph.services.*;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.time.Instant;
import java.util.*;
import org.springframework.beans.factory.BeanFactory;
import org.springframework.data.neo4j.core.Neo4jClient;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

import static com.adaptlearngraph.config.LotusLearningSeed.id;
import static com.adaptlearngraph.config.LotusLearningSeed.require;

/** Creates synthetic histories through the same use cases as the workspace. The actor exists only in this loader. */
final class LotusLearnerSeed {
    private static final UUID ORG = DemoOrganizationsSeedData.organizationId(1);
    private enum Stage {
        CLEAN(5), LEARNING(22), COMPLETED(9), BASELINE_READY(4), AWAITING_REVIEW(3);
        final int count;
        Stage(int count) { this.count = count; }
    }

    private final BeanFactory beans;
    private final ObjectMapper json;
    private final RoleBaselineFlow.Catalog roles;
    private final RoleBaselineFlow roleFlow;
    private final RuleAssessmentAttemptService attempts;
    private final RuleAssessmentOutcomeService results;
    private final RequirementPathwayAdmissionService admission;
    private final RequirementPathwayGenerationService generation;
    private final RequirementPathwayReviewService review;
    private final RequirementPathwayJpaRepository pathways;
    private final RequirementPathwayRevisions revisions;
    private final LearningContentService learning;
    private Actor actor;

    LotusLearnerSeed(BeanFactory beans, ObjectMapper json, Neo4jCypher graph, TransactionTemplate tx) {
        this.beans = beans;
        this.json = json;
        roles = bean(RoleBaselineFlow.Catalog.class);
        var selections = bean(CurrentRoleSelectionStore.class);
        roleFlow = new RoleBaselineFlow(this::employee, roles, selections, null);
        results = bean(RuleAssessmentOutcomeService.class);
        generation = bean(RequirementPathwayGenerationService.class);
        revisions = bean(RequirementPathwayRevisions.class);
        pathways = bean(RequirementPathwayJpaRepository.class);
        var catalog = bean(RulePathwayCatalog.class);
        var data = bean(InitialPathwayRepositories.class);
        var assignments = bean(ReviewAssignments.class);
        var receipts = bean(Receipts.class);
        var clock = bean(RuleAssessmentAttemptJpaRepository.class);
        var history = bean(RuleAssessmentContextJpaRepository.class);
        Actors identity = this::trustedActor;
        admission = new RequirementPathwayAdmissionService(identity, roles, selections, catalog, pathways, data,
                bean(PathwayRequirementSnapshotJpaRepository.class), clock, bean(RuleAssessmentOutcomeJpaRepository.class),
                receipts, revisions, json).history(history);
        var validation = new RequirementPathwayValidationService(admission, revisions, pathways, catalog);
        var planning = new RequirementPathwayPlanningService(catalog, pathways, admission, revisions, json).history(history);
        review = new RequirementPathwayReviewService(identity, assignments, selections, pathways, data, admission,
                revisions, validation, catalog, receipts, clock, planning);

        var modules = new JpaModuleAuthoringAdapter(ModuleAuthoringRepositories.from(beans::getBean, bean(PostgresAdvisoryLocks.class)),
                tx, json, new Neo4jModuleCatalogGraph(bean(LearningModuleNodeRepository.class), bean(Neo4jClient.class),
                        beans.getBean(TransactionManagers.NEO4J, PlatformTransactionManager.class)), ORG.toString(), () -> {
                    var employee = employee();
                    return new ModuleAuthoring.Actor(employee.learnerId().toString(), ORG.toString(), Set.of("EMPLOYEE"));
                });
        var access = new RequirementPathwayAccess(identity, selections, pathways, revisions, admission, assignments, data,
                catalog, modules, json).assessmentEvidence(history);
        var content = new JpaLearningContentAdapter(LearningContentRepositories.from(beans::getBean), json,
                (org, learner, module, revision) -> ORG.toString().equals(org)
                        && employee().learnerId().toString().equals(learner) && access.permits(module, revision), true);
        learning = new LearningContentService(modules, content,
                new ModuleAuthoringService(modules, content, bean(ReviewSubmissionNotifications.class)));
        var contexts = new CurrentRoleKnowledgeCatalog(selections, roles, graph, history, json, 1000, access::requireAssessment);
        attempts = new RuleAssessmentAttemptService(this::employee, selections, contexts, clock,
                bean(AssessmentRulePolicyJpaRepository.class), bean(ScopedAssessmentPolicyJpaRepository.class),
                bean(AssessmentPolicyCatalog.class), bean(AssessmentItemKnowledgeMappingJpaRepository.class),
                bean(OutboxEventJpaRepository.class), bean(ProcessingJobJpaRepository.class), bean(PostgresAdvisoryLocks.class),
                tx, json, 1000, bean(AuditEventJpaRepository.class)).sharedSkills(bean(SharedSkillAssessmentService.class));
    }

    void apply(List<Person> people, Map<String, UUID> experts, Map<String, QuestionBank.Content> answers) {
        var employees = people.stream().filter(p -> p.active() && p.role().equals("EMPLOYEE"))
                .sorted(Comparator.comparing(p -> id("cohort", p.id()))).toList();
        require(employees.size() == Arrays.stream(Stage.values()).mapToInt(stage -> stage.count).sum(),
                "Lotus employee cohort size changed");
        var byId = new HashMap<String, RoleBaselineFlow.Role>();
        roles.roles(ORG).forEach(role -> byId.put(role.id(), role));
        require(byId.keySet().equals(experts.keySet()), "Published Lotus Roles do not match the seed");
        int i = 0;
        for (var stage : Stage.values()) for (int entry = 0; entry < stage.count; entry++) {
            var person = employees.get(i++);
            if (stage == Stage.CLEAN) continue;
            try {
                var roleId = Neo4jWorkspaceCatalogWriter.importedId(ORG.toString(), "TargetRole", person.target().code());
                var role = Objects.requireNonNull(byId.get(roleId));
                var gap = id("skill", person.target().skills().getFirst()).toString();
                seed(person.id(), role, experts.get(roleId), gap, stage, answers);
            } catch (RuntimeException problem) {
                throw new IllegalStateException("Lotus employee seed failed for " + person.id() + " at " + stage + ": " + problem.getMessage(), problem);
            }
        }
    }

    private void seed(UUID learner, RoleBaselineFlow.Role role, UUID expert, String gap, Stage stage,
            Map<String, QuestionBank.Content> answers) {
        actor = new Actor(ORG, learner, Role.EMPLOYEE);
        var level = role.levels().stream().filter(item -> item.name().equals("Professional")).findFirst().orElseThrow();
        RoleBaselineFlow.requireHigherTarget(role, level.id(), bean(CurrentRoleSelectionStore.class).placement(employee()).orElseThrow());
        var selection = roleFlow.choose(role.id(), level.id(), null, key("target", learner));
        if (stage == Stage.BASELINE_READY) return;

        var baseline = attempts.start(new RuleAssessmentAttemptService.Start(Purpose.BASELINE, selection.selectionId(),
                selection.revision(), null, null, null, null), id("baseline", learner));
        require(baseline.groups().stream().anyMatch(g -> g.requirement().skillId().equals(gap)
                && g.requirement().knowledgeLevel() == KnowledgeLevel.INTERMEDIATE), "Lotus baseline is missing the intended gap");
        var baselineAttempt = submit(baseline, answers, gap);
        results.processSubmitted(employee(), baselineAttempt);

        var preview = admission.preview(role.id(), level.id());
        require(!preview.baselineRequired() && preview.required().size() == 1, "Lotus baseline must produce exactly one learning gap");
        var receipt = admission.confirm(key("request", learner), new RequirementPathwayAdmissionService.Confirm(role.id(),
                level.id(), selection.selectionId(), selection.revision(), preview.inputHash()));
        var request = UUID.fromString(readRequest(receipt.responseJson()));
        generation.generateSubmitted(employee(), request);
        var row = pathways.own(ORG, learner, request).orElseThrow();
        require("AWAITING_EXPERT_REVIEW".equals(row.getReviewStatus()), "Lotus pathway was not generated");
        if (stage == Stage.AWAITING_REVIEW) return;

        actor = new Actor(ORG, expert, Role.DOMAIN_EXPERT);
        review.approve(request, key("approve", learner), new RequirementPathwayReviewService.Expected(row.getCurrentRevision(), row.getContentHash()));
        actor = new Actor(ORG, learner, Role.EMPLOYEE);
        row = pathways.own(ORG, learner, request).orElseThrow();
        var step = revisions.read(row).steps().getFirst();
        var option = step.options().getFirst();
        var view = learning.view(option.moduleId(), true);
        var packageRevision = view.revision();
        require(packageRevision.number() == option.moduleRevision(), "Lotus module revision changed");
        for (var lesson : packageRevision.payload().content().lessons())
            learning.progress(option.moduleId(), lesson.id(), stage == Stage.LEARNING ? 20 : 0, null, null,
                    stage == Stage.COMPLETED, stage == Stage.COMPLETED, packageRevision.number());
        if (stage == Stage.LEARNING) return;

        var assessment = attempts.start(new RuleAssessmentAttemptService.Start(Purpose.SKILL_ASSESSMENT,
                selection.selectionId(), selection.revision(), null, step.id(), option.moduleId(), option.moduleRevision()),
                id("skill-assessment", learner));
        results.processSubmitted(employee(), submit(assessment, answers, null));
        var completed = pathways.own(ORG, learner, request).orElseThrow();
        require(completed.getTimingCompletedAt() != null, "Lotus learning evidence did not complete the pathway");
    }

    private UUID submit(RuleAssessmentAttemptService.View paper, Map<String, QuestionBank.Content> answers, String gap) {
        var failing = paper.groups().stream().filter(group -> group.requirement().skillId().equals(gap)
                && group.requirement().knowledgeLevel() == KnowledgeLevel.INTERMEDIATE)
                .map(RuleAssessmentAttemptService.GroupView::id).collect(java.util.stream.Collectors.toSet());
        var current = paper;
        for (var question : paper.questions()) {
            var source = Objects.requireNonNull(answers.get(question.prompt()), "Unexpected question in Lotus paper");
            var correctText = source.options().get(source.correctAnswer());
            boolean pass = !failing.contains(question.groupId());
            var option = question.options().stream().filter(item -> item.text().equals(correctText) == pass).findFirst().orElseThrow();
            current = attempts.answer(paper.attemptId(), new RuleAssessmentAttemptService.Answer(current.revision(), question.position(),
                    question.itemVersionId(), option.id()), id("answer", paper.attemptId(), question.position()));
        }
        return attempts.submit(current.attemptId(), current.revision(), id("submit", current.attemptId())).attemptId();
    }

    private Actor trustedActor() {
        var members = bean(OrganizationMembershipJpaRepository.class);
        var member = members.actor(actor.accountId()).orElseThrow();
        require(ORG.equals(member.organizationId()) && Boolean.TRUE.equals(member.accountActive())
                && Boolean.TRUE.equals(member.membershipActive()) && member.membershipId() != null, "Inactive Lotus seed member");
        var liveRoles = bean(OrganizationMembershipRoleJpaRepository.class).roleCodesOf(member.membershipId());
        require(liveRoles.size() == 1 && liveRoles.contains(actor.role().name()), "Lotus seed member role changed");
        var identity = new SubscriptionAccessPolicy.Actor(actor.accountId(), ORG, true, true,
                Set.of(SubscriptionAccessPolicy.Role.valueOf(actor.role().name())), false, false);
        bean(SubscriptionWorkspaceStore.class).require(identity, ORG, SubscriptionAccessPolicy.Action.WORKSPACE, Instant.now());
        return actor;
    }

    private RoleBaselineFlow.Actor employee() {
        var current = trustedActor();
        current.require(Role.EMPLOYEE);
        return new RoleBaselineFlow.Actor(ORG, current.accountId());
    }

    private String readRequest(String value) {
        try { return json.readTree(value).path("requestId").asText(); }
        catch (java.io.IOException invalid) { throw new IllegalStateException("Invalid Lotus request receipt", invalid); }
    }

    private static String key(String purpose, UUID learner) { return id(purpose, learner).toString(); }
    private <T> T bean(Class<T> type) { return beans.getBean(type); }
}
