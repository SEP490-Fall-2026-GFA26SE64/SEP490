package com.adaptlearngraph.services;

import com.adaptlearngraph.apis.*;
import com.adaptlearngraph.entities.domain.RuleAssessment.Purpose;
import com.adaptlearngraph.entities.domain.SubscriptionAccessPolicy;
import com.adaptlearngraph.repository.*;
import com.adaptlearngraph.repository.InitialPathwayPorts.Actor;
import com.adaptlearngraph.repository.InitialPathwayPorts.Role;
import com.fasterxml.jackson.databind.JsonNode;
import org.junit.jupiter.api.*;
import org.springframework.transaction.support.TransactionTemplate;

import java.util.*;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

class Report5Wf05ApiIntegrationTest extends Report5Wf05HttpFixture {
    @BeforeAll static void start() { ScopedAssessmentPolicyPersistenceTest.start(); }
    @AfterAll static void stop() { ScopedAssessmentPolicyPersistenceTest.stop(); }

    @Test @DisplayName("TC-WF05-IT01")
    void rejectsOptionOutsideFrozenPaper() throws Exception {
        var f = assessmentFixture();
        var started = attempt(mutation(post(BASE), f.command));
        var question = started.questions().getFirst();
        var before = attemptState(f, started.attemptId());
        var bad = new RuleAssessmentAttemptService.Answer(started.revision(), question.position(),
                question.itemVersionId(), "missing-option");
        error(mutation(post(BASE + "/{id}/answers", started.attemptId()), bad), 400, "INVALID_OPTION");
        assertThat(attemptState(f, started.attemptId())).isEqualTo(before);
        mvc.perform(get(BASE + "/{id}", started.attemptId())).andExpect(status().isOk())
                .andExpect(jsonPath("$.questions[0].correctOptionId").doesNotExist())
                .andExpect(jsonPath("$.questions[0].protectedKey").doesNotExist());
    }

    @Test @DisplayName("TC-WF05-IT02")
    void restrictsFrozenPaperToItsOwner() throws Exception {
        var f = assessmentFixture();
        var started = attempt(mutation(post(BASE), f.command));
        var question = started.questions().getFirst();
        var before = attemptState(f, started.attemptId());
        var answer = new RuleAssessmentAttemptService.Answer(started.revision(), question.position(),
                question.itemVersionId(), "A");

        var foreign = new ScopedAssessmentPolicyPersistenceTest();
        foreign.setup();
        for (var peer : List.of(new RoleBaselineFlow.Actor(f.f.org, f.f.otherActor),
                new RoleBaselineFlow.Actor(foreign.org, foreign.actor))) {
            employee(f, peer.organizationId(), peer.learnerId());
            error(mvc.perform(get(BASE + "/{id}", started.attemptId()))
                    .andExpect(jsonPath("$.questions").doesNotExist()), 404, "NOT_FOUND");
            error(mutation(post(BASE + "/{id}/answers", started.attemptId()), answer), 404, "NOT_FOUND");
        }
        assertThat(attemptState(f, started.attemptId())).isEqualTo(before);
    }

    @Test @DisplayName("TC-WF05-IT03")
    void refusesLevelFromAnotherRole() throws Exception {
        var f = assessmentFixture();
        var before = selectionState(f);
        error(mutation(put(TARGET), target(f, "R1", "L2")), 404, "LEVEL_NOT_AVAILABLE");
        assertThat(selectionState(f)).isEqualTo(before);
    }

    @Test @DisplayName("TC-WF05-IT04")
    void requiresEmployeeSessionForTargetMutation() throws Exception {
        var f = assessmentFixture();
        var before = selectionState(f);
        identity = f.f.as(f.f.otherActor, SubscriptionAccessPolicy.Role.LD_MANAGER);
        error(mutation(put(TARGET), target(f, "R2", "L2")), 403, "FORBIDDEN");
        identity = null;
        error(mutation(put(TARGET), target(f, "R2", "L2")), 401, "UNAUTHENTICATED");
        assertThat(selectionState(f)).isEqualTo(before);
    }

    @Test @DisplayName("TC-WF05-IT05")
    void staleApprovalCannotChangeSavedProposal() throws Exception {
        var f = pathwayFixture();
        f.expert();
        var stale = f.expected();
        var step = f.revisions.read(f.row()).steps().getFirst();
        var module = new RequirementPathwayReviewService.ModuleKey(f.m1.moduleId(), f.m1.moduleRevision(), f.m1.contentVersion());
        var change = new RequirementPathwayReviewService.Selection(stale,
                List.of(new RequirementPathwayReviewService.StepSelection(step.id(), List.of(module))), null);
        body(mutation(post(REVIEW + f.request + "/module-selection"), change), 200);
        assertThat(f.expected()).isNotEqualTo(stale);
        var before = pathwayState(f);
        error(mutation(post(REVIEW + f.request + "/confirmation"), stale), 409, "STALE_PATHWAY_REVISION");
        assertThat(pathwayState(f)).isEqualTo(before);
        assertThat(f.row().getReviewStatus()).isEqualTo("AWAITING_EXPERT_REVIEW");
    }

    @Test @DisplayName("TC-WF05-IT06")
    void hidesProposalFromUnassignedAndForeignExperts() throws Exception {
        var f = pathwayFixture();
        var expected = f.expected();
        var before = pathwayState(f);
        for (var expert : List.of(new Actor(f.a.f.org, f.a.f.actor, Role.DOMAIN_EXPERT),
                new Actor(UUID.randomUUID(), f.a.f.otherActor, Role.DOMAIN_EXPERT))) {
            f.actor = expert;
            error(mvc.perform(get(REVIEW + f.request)).andExpect(jsonPath("$.plan").doesNotExist()),
                    404, "PATHWAY_NOT_FOUND");
            error(mutation(post(REVIEW + f.request + "/confirmation"), expected), 404, "PATHWAY_NOT_FOUND");
        }
        assertThat(pathwayState(f)).isEqualTo(before);
    }

    @Test @DisplayName("TC-WF05-IT07")
    void anotherCompletedAlternativeCannotAdmitSkillAssessment() throws Exception {
        var f = new RuleAssessmentOutcomePersistenceTest();
        f.setup();
        f.completed(f.moduleA, "S-A");
        var p = f.p;
        pathwayEmployee(p);
        var db = database();
        var evidence = db.bean(RuleAssessmentContextJpaRepository.class);
        var contexts = new CurrentRoleKnowledgeCatalog(p.a.selections, org -> p.a.roles, mock(Neo4jCypher.class),
                evidence, json, 1000, ignored -> {});
        var attempts = new RuleAssessmentAttemptService(() -> p.a.current, p.a.selections, contexts,
                db.bean(RuleAssessmentAttemptJpaRepository.class), db.bean(AssessmentRulePolicyJpaRepository.class),
                db.bean(ScopedAssessmentPolicyJpaRepository.class), p.a.f.catalog,
                db.bean(AssessmentItemKnowledgeMappingJpaRepository.class), db.bean(OutboxEventJpaRepository.class),
                db.bean(ProcessingJobJpaRepository.class), new PostgresAdvisoryLocks(db.bean(jakarta.persistence.EntityManager.class)),
                new TransactionTemplate(db.transactionManager()), json, 1000, db.bean(AuditEventJpaRepository.class));
        connect(() -> p.actor, assessments(attempts));
        var root = p.revisions.read(p.row()).steps().getFirst();
        assertThat(evidence.completedOption(p.a.f.org, p.a.f.actor, p.a.selection.selectionId(),
                p.a.selection.revision(), root.id(), f.moduleA, 1)).isPresent();
        var command = new RuleAssessmentAttemptService.Start(Purpose.SKILL_ASSESSMENT,
                p.a.selection.selectionId(), p.a.selection.revision(), null, root.id(), f.moduleA2, 1);
        var before = learningState(p);
        error(mutation(post(BASE), command), 409, "EXACT_LEARNING_COMPLETION_REQUIRED");
        assertThat(learningState(p)).isEqualTo(before);
    }

    @Test @DisplayName("TC-WF05-IT08")
    void hidesPathwayFromOtherEmployees() throws Exception {
        var f = pathwayFixture();
        var before = learningState(f);
        for (var peer : List.of(new Actor(f.a.f.org, f.a.f.otherActor, Role.EMPLOYEE),
                new Actor(UUID.randomUUID(), f.a.f.actor, Role.EMPLOYEE))) {
            f.actor = peer;
            error(mvc.perform(get("/api/v1/employee/pathways/{id}", f.request))
                    .andExpect(jsonPath("$.steps").doesNotExist()), 404, "PATHWAY_NOT_FOUND");
        }
        assertThat(learningState(f)).isEqualTo(before);
    }

    @Test @DisplayName("TC-WF05-IT09")
    void invalidSkillPolicyRetainsActiveVersions() throws Exception {
        var f = skillFixture();
        var current = body(mvc.perform(get(SKILL)), 200);
        assertThat(current.path("active").isObject()).isTrue();
        var valid = SharedSkillAssessmentPolicyPersistenceTest.configuration("Invalid passing mark fixture", 3);
        var levels = new HashMap<>(valid.levels());
        levels.put("FOUNDATION", new SharedSkillAssessmentService.Rule(3, 4, 0, false));
        var invalid = new SharedSkillAssessmentService.Configuration(valid.name(), levels,
                valid.prerequisite(), 30, 3, 0);
        var before = policyState(f);
        error(mutation(post(SKILL + "/commands"), skillCommand(current, invalid)),
                422, "POLICY_CONFIGURATION_REQUIRED");
        assertThat(policyState(f)).isEqualTo(before);
    }

    @Test @DisplayName("TC-WF05-IT10")
    void onlyExpertWithAssignmentCanChangeSkillPolicy() throws Exception {
        var f = skillFixture();
        var current = body(mvc.perform(get(SKILL)), 200);
        var command = skillCommand(current, SharedSkillAssessmentPolicyPersistenceTest.configuration("Denied", 2));
        var before = policyState(f);
        f.current = f.as(f.actor, SubscriptionAccessPolicy.Role.EMPLOYEE);
        error(mutation(post(SKILL + "/commands"), command), 403, "FORBIDDEN");
        f.current = f.as(f.actor, SubscriptionAccessPolicy.Role.DOMAIN_EXPERT);
        error(mutation(post(SKILL + "/commands"), command), 403, "FORBIDDEN");
        assertThat(policyState(f)).isEqualTo(before);
    }

    @Test @DisplayName("TC-WF05-IT11")
    void rejectsInvalidOrIncompleteRiasecWithoutChangingDraft() throws Exception {
        var f = assessmentFixture();
        var store = connectRiasec(f);
        var owner = new RiasecStore.Owner(f.f.org, f.f.actor);
        UUID editor = UUID.randomUUID();
        var draft = body(mutation(post(RIASEC + "/draft"), Map.of("editorId", editor)), 200);
        var answers = RiasecWorkflowTest.answers(2);
        answers.remove("C10");
        var saved = body(mutation(put(RIASEC + "/draft"), edit(editor, draft, answers)), 200);
        var before = store.read(owner);
        error(mutation(put(RIASEC + "/draft"), edit(editor, saved, Map.of("R01", 5))), 400, "INVALID_ANSWERS");
        error(mutation(put(RIASEC + "/draft"), edit(editor, saved, Map.of("R01", 2.5))), 400, "INVALID_REQUEST");
        error(mutation(post(RIASEC + "/submit"), edit(editor, saved, Map.of())), 400, "INCOMPLETE_ANSWERS");
        assertThat(store.read(owner)).isEqualTo(before);
        assertThat(store.results(owner)).isEmpty();
        assertThat(rows("skill_knowledge_evidence", "organization_id", f.f.org)).isEqualTo("[]");
    }

    @Test @DisplayName("TC-WF05-IT12")
    void scopesRiasecResultsToAuthenticatedEmployee() throws Exception {
        var f = assessmentFixture();
        var store = connectRiasec(f);
        var owner = new RiasecStore.Owner(f.f.org, f.f.actor);
        UUID editor = UUID.randomUUID();
        var draft = body(mutation(post(RIASEC + "/draft"), Map.of("editorId", editor)), 200);
        var saved = body(mutation(put(RIASEC + "/draft"), edit(editor, draft, RiasecWorkflowTest.answers(2))), 200);
        var id = body(mutation(post(RIASEC + "/submit"), edit(editor, saved, Map.of())), 200).path("id").asText();
        var before = store.results(owner);
        assertThat(before).hasSize(1);
        identity = f.f.as(f.f.otherActor, SubscriptionAccessPolicy.Role.LD_MANAGER);
        error(mvc.perform(get(RIASEC)).andExpect(jsonPath("$.results").doesNotExist()), 403, "FORBIDDEN");
        error(mutation(put(RIASEC + "/draft"), edit(editor, saved, Map.of())), 403, "FORBIDDEN");
        error(mutation(post(RIASEC + "/submit"), edit(editor, saved, Map.of())), 403, "FORBIDDEN");
        identity = null;
        error(mvc.perform(get(RIASEC)), 401, "UNAUTHENTICATED");
        error(mutation(put(RIASEC + "/draft"), edit(editor, saved, Map.of())), 401, "UNAUTHENTICATED");
        error(mutation(post(RIASEC + "/submit"), edit(editor, saved, Map.of())), 401, "UNAUTHENTICATED");
        employee(f, f.f.org, f.f.otherActor);
        error(mutation(post(RIASEC + "/results/{id}/retry", id), null), 404, "RESULT_NOT_FOUND");
        assertThat(store.results(owner)).isEqualTo(before);
        assertThat(store.read(owner).draftId()).isNull();
    }

    RuleAssessmentAttemptPersistenceTest assessmentFixture() throws Exception {
        var fixture = new RuleAssessmentAttemptPersistenceTest();
        fixture.setup();
        employee(fixture);
        connect(() -> new Actor(fixture.current.organizationId(), fixture.current.learnerId(), Role.EMPLOYEE),
                assessments(fixture.service), new CurrentRoleFlowController(fixture.flow, json));
        return fixture;
    }

    RequirementPathwayPersistenceTest pathwayFixture() throws Exception {
        var fixture = new RequirementPathwayPersistenceTest();
        fixture.setup();
        fixture.generated();
        // Assignment is an explicit catalog fixture. Match the real owner-scoped failure contract.
        doAnswer(call -> {
            Actor actor = call.getArgument(0);
            if (!actor.organizationId().equals(fixture.a.f.org) || !actor.accountId().equals(fixture.a.f.otherActor))
                throw new InitialPathwayPorts.Failure(404, "PATHWAY_NOT_FOUND", false);
            return new InitialPathwayPorts.Assignment("ROLE-X1", "v1", actor.accountId());
        }).when(fixture.assignments).require(any(), eq(fixture.request));
        connect(() -> fixture.actor, pathway(fixture));
        return fixture;
    }

    private ScopedAssessmentPolicyPersistenceTest skillFixture() {
        var fixture = new ScopedAssessmentPolicyPersistenceTest();
        fixture.setup();
        fixture.current = fixture.as(fixture.otherActor, SubscriptionAccessPolicy.Role.DOMAIN_EXPERT);
        when(fixture.catalog.roleSkills(fixture.org, fixture.otherActor)).thenReturn(Map.of("R1", Set.of("S-A")));
        when(fixture.catalog.scopes(fixture.org, Purpose.SKILL_ASSESSMENT)).thenReturn(List.of(fixture.skill));
        var pool = mock(AssessmentItemKnowledgeMappingJpaRepository.PoolCounts.class);
        when(pool.getTotal()).thenReturn(3L);
        when(fixture.bank.poolCounts(fixture.org, "S-A", "FOUNDATION", "v1")).thenReturn(pool);
        var service = SharedSkillAssessmentPolicyPersistenceTest.shared(fixture, fixture.bank);
        SharedSkillAssessmentPolicyPersistenceTest.activate(service,
                SharedSkillAssessmentPolicyPersistenceTest.configuration("Existing active settings", 2));
        connect(() -> new Actor(fixture.org, fixture.otherActor, Role.DOMAIN_EXPERT),
                new SharedSkillAssessmentController(service, json));
        return fixture;
    }

    private static SharedSkillAssessmentService.Command skillCommand(JsonNode current,
            SharedSkillAssessmentService.Configuration configuration) {
        return new SharedSkillAssessmentService.Command(UUID.randomUUID(), "SAVE_ACTIVATE", null, 0,
                current.path("activationRevision").asLong(), current.path("capacityHash").asText(), configuration);
    }

    private RiasecStore connectRiasec(RuleAssessmentAttemptPersistenceTest fixture) {
        var store = new RiasecStore(sql(), new TransactionTemplate(database().transactionManager()), json);
        var catalog = mock(RiasecCatalog.class);
        when(catalog.positions(any(), eq(true))).thenReturn(List.of());
        connect(() -> new Actor(fixture.current.organizationId(), fixture.current.learnerId(), Role.EMPLOYEE),
                new RiasecController(new RiasecService(() -> fixture.current, store, catalog), json));
        return store;
    }

    private static Map<String, Object> edit(UUID editor, JsonNode draft, Map<String, ?> answers) {
        return Map.of("editorId", editor, "draftId", draft.path("draftId").asText(),
                "revision", draft.path("revision").asLong(), "answers", answers);
    }

    static Map<String, Object> target(RuleAssessmentAttemptPersistenceTest fixture, String role, String level) {
        return Map.of("roleId", role, "levelId", level, "expectedCurrentSelectionId", fixture.selection.selectionId());
    }

    List<String> attemptState(RuleAssessmentAttemptPersistenceTest fixture, UUID id) {
        return List.of(rows("rule_assessment_attempt", "id", id),
                rows("rule_assessment_item", "attempt_id", id), rows("rule_assessment_answer", "attempt_id", id),
                rows("rule_assessment_group_result", "attempt_id", id),
                rows("skill_knowledge_evidence", "organization_id", fixture.f.org));
    }

    List<String> selectionState(RuleAssessmentAttemptPersistenceTest fixture) {
        return List.of(rows("employee_role_selection", "organization_id", fixture.f.org),
                rows("initial_pathway_request", "organization_id", fixture.f.org));
    }

    List<String> pathwayState(RequirementPathwayPersistenceTest fixture) {
        return List.of(rows("initial_pathway_current", "request_id", fixture.request),
                rows("initial_pathway_request", "request_id", fixture.request),
                rows("skill_knowledge_evidence", "organization_id", fixture.a.f.org));
    }

    List<String> learningState(RequirementPathwayPersistenceTest fixture) {
        return List.of(pathwayState(fixture).toString(),
                rows("rule_assessment_attempt", "organization_id", fixture.a.f.org),
                rows("learning_module_completion", "organization_id", fixture.a.f.org.toString()));
    }

    List<String> policyState(ScopedAssessmentPolicyPersistenceTest fixture) {
        return List.of(rows("assessment_rule_policy_version", "organization_id", fixture.org),
                rows("rule_assessment_attempt", "organization_id", fixture.org));
    }
}
