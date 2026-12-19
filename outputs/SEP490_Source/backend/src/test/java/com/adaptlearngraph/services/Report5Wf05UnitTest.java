package com.adaptlearngraph.services;

import com.adaptlearngraph.entities.domain.AssessmentPolicyScope;
import com.adaptlearngraph.entities.domain.RequirementPathway;
import com.adaptlearngraph.entities.domain.RiasecRules;
import com.adaptlearngraph.entities.domain.RuleAssessment;
import com.adaptlearngraph.entities.domain.RuleAssessmentDecision;
import com.adaptlearngraph.repository.AssessmentItemKnowledgeMappingJpaRepository;
import com.adaptlearngraph.repository.RiasecCatalog;
import com.adaptlearngraph.repository.RulePathwayCatalog;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.util.*;

import static com.adaptlearngraph.entities.domain.RequirementPathway.Kind.REQUIRED;
import static com.adaptlearngraph.entities.domain.RequirementPathway.Provision.*;
import static com.adaptlearngraph.entities.domain.RequirementPathway.State.*;
import static com.adaptlearngraph.entities.domain.RuleAssessment.GroupRole.*;
import static com.adaptlearngraph.entities.domain.RuleAssessment.Purpose.*;
import static com.adaptlearngraph.services.RuleAssessmentDomainTest.*;
import static com.adaptlearngraph.services.ServiceUnitTestSupport.groupSpec;
import static com.adaptlearngraph.services.ServiceUnitTestSupport.question;
import static com.adaptlearngraph.services.ServiceUnitTestSupport.req;
import static org.assertj.core.api.Assertions.*;
import static org.mockito.Mockito.*;

class Report5Wf05UnitTest {
    private final UUID organization = UUID.randomUUID();
    private final AssessmentItemKnowledgeMappingJpaRepository bank =
            mock(AssessmentItemKnowledgeMappingJpaRepository.class);
    private final BaselinePolicyEditor editor = new BaselinePolicyEditor(bank, 100);
    private final UUID request = UUID.randomUUID();

    @Test @DisplayName("TC-WF05-UT01")
    void baselineBuildsExactGroupRules() {
        var policy = baseline(5, 5, 3, 2);
        assertThat(policy.groups()).containsExactly(
                new RuleAssessment.GroupRule("A", LEVEL, 3, 2, false, false),
                new RuleAssessment.GroupRule("B", LEVEL, 3, 2, false, false));
        assertThat(policy.timeLimitSeconds()).isNull();
        assertThat(policy.durationSeconds(6)).isEqualTo(360);
        assertThat(policy.retakeWaitSeconds()).isEqualTo(60);
        assertThat(policy.maxAttempts()).isEqualTo(3);
    }

    @Test @DisplayName("TC-WF05-UT02")
    void baselineCountHonorsSmallestBankBoundary() {
        assertThat(baseline(5, 3, 3, 2).groups()).allMatch(rule -> rule.totalCount() == 3);
        assertPolicyFailure("QUESTION_COUNT_OUT_OF_RANGE", () -> baseline(5, 3, 4, 2));
    }

    @Test @DisplayName("TC-WF05-UT03")
    void baselineRejectsPassingCountAboveTotal() {
        assertPolicyFailure("INVALID_CORRECT_COUNT", () -> baseline(5, 5, 3, 4));
    }

    private RuleAssessment.Policy baseline(int a, int b, int total, int pass) {
        when(bank.availableCount(organization, "A", "FOUNDATION", "v1")).thenReturn(a);
        when(bank.availableCount(organization, "B", "FOUNDATION", "v1")).thenReturn(b);
        var groups = List.of(groupSpec("A"), groupSpec("B"));
        var scope = new AssessmentPolicyScope.Scope(
                AssessmentPolicyScope.roleKey("R1"), BASELINE, "R1", "Role", "ALL_ROLE_LEVELS",
                "All levels", "ALL_ROLE_LEVELS", 0, "a".repeat(64), groups, true, List.of(), null,
                List.of(new AssessmentPolicyScope.MemberLevel("L1", "Level", 1, groups, List.of())));
        return editor.validate(organization, scope, new BaselinePolicyEditor.Progress(
                3, true, List.of(new BaselinePolicyEditor.LevelRule(LEVEL, total, pass)), null, 60, 3, 60));
    }

    private static void assertPolicyFailure(String code, Runnable action) {
        assertThatThrownBy(action::run).isInstanceOfSatisfying(com.adaptlearngraph.exception.AssessmentFailure.class, failure -> {
            assertThat(failure.status).isEqualTo(422);
            assertThat(failure).hasMessage(code);
        });
    }

    @Test @DisplayName("TC-WF05-UT04")
    void selectsPublishedRoleAndItsMemberLevel() {
        var fixture = new RoleBaselineFlowTest();
        fixture.setup();
        var role = fixture.catalog.roles(fixture.actor.organizationId()).get(1);
        var result = new RoleBaselineFlow.Selection(UUID.randomUUID(), role, 2, Instant.EPOCH, true, "level-role-b");
        String hash = RoleBaselineFlow.hash("ROLE-LEVEL-V1:6:role-b:12:level-role-b:" + fixture.selected.selectionId());
        when(fixture.store.select(fixture.actor, role, "level-role-b", "new-target", hash)).thenReturn(result);

        assertThat(fixture.flow.choose("role-b", "level-role-b", fixture.selected.selectionId(), "new-target"))
                .isEqualTo(result);
        verify(fixture.store).select(fixture.actor, role, "level-role-b", "new-target", hash);
    }

    @Test @DisplayName("TC-WF05-UT05")
    void targetDurationRequiresPositiveIncrease() {
        var placement = new RoleBaselineFlow.Placement("role", "ROLE", "Role", "Assigned");
        assertThat(RoleBaselineFlow.pathwayDuration(timingRole(7), "target", placement)).isEqualTo(1);
        RoleBaselineFlowTest.failure(409, "TARGET_DURATION_NOT_HIGHER",
                () -> RoleBaselineFlow.pathwayDuration(timingRole(6), "target", placement));
    }

    private static RoleBaselineFlow.Role timingRole(int targetMonths) {
        return new RoleBaselineFlow.Role("role", "ROLE", "Role", "scope", "job", "Job", "v1", "hash", List.of(
                new RoleBaselineFlow.Level("target", "T", "Target", 1, "", "ALL", List.of(), targetMonths + " months"),
                new RoleBaselineFlow.Level("assigned", "A", "Assigned", 2, "", "ALL", List.of(), "6 months")));
    }

    @Test @DisplayName("TC-WF05-UT06")
    void activeAssessmentRejectsChangedTargetBeforeWrite() {
        var fixture = new RoleBaselineFlowTest();
        fixture.setup();
        var otherLevel = new RoleBaselineFlow.Level("other", "O", "Other", 2, "", "ALL", List.of());
        var original = fixture.role;
        var role = new RoleBaselineFlow.Role(original.id(), original.code(), original.name(), original.scope(),
                original.jobPositionId(), original.jobPositionName(), original.catalogVersion(), original.fingerprint(),
                List.of(original.levels().getFirst(), otherLevel));
        var otherRole = RoleBaselineFlowTest.role("role-b", 5, 10);
        when(fixture.catalog.roles(fixture.actor.organizationId())).thenReturn(List.of(role, otherRole));
        when(fixture.store.assessmentActive(fixture.actor)).thenReturn(true);

        RoleBaselineFlowTest.failure(409, "ASSESSMENT_IN_PROGRESS", () ->
                fixture.flow.choose("role-b", "level-role-b", fixture.selected.selectionId(), "role-change"));
        RoleBaselineFlowTest.failure(409, "ASSESSMENT_IN_PROGRESS", () ->
                fixture.flow.choose("role-a", "other", fixture.selected.selectionId(), "level-change"));
        verify(fixture.store, never()).select(any(), any(), anyString(), anyString());
        verify(fixture.store, never()).select(any(), any(), anyString(), anyString(), anyString());
        assertThat(fixture.store.current(fixture.actor)).contains(fixture.selected);
    }

    @Test @DisplayName("TC-WF05-UT07")
    void generationRetainsAllModuleChoicesAndCertificateRoute() {
        var module = need("A", MODULE_ONLY);
        var certificate = need("C", CERTIFICATE_ONLY);
        var definition = new RulePathwayCatalog.Certificate("C1", "v1", "Certificate",
                "https://example.test/c", List.of("OUT-1"));
        var catalog = new RulePathwayCatalog.Snapshot("catalog", List.of(module, certificate),
                Map.of(module.key(), List.of(module("A1"), module("A2"))), Map.of(certificate.key(), definition));

        var learning = RequirementPathwayGenerationService.step(request, module, REQUIRED, null, catalog, null);
        assertThat(learning.options()).extracting(RequirementPathway.Option::moduleId).containsExactly("A1", "A2");
        assertThat(learning.certificate()).isNull();
        assertThat(learning.fulfilledEvidenceId()).isNull();

        var external = RequirementPathwayGenerationService.step(request, certificate, REQUIRED, null, catalog, null);
        assertThat(external.options()).isEmpty();
        assertThat(external.certificate().id()).isEqualTo("C1");
        assertThat(external.state()).isEqualTo(NEEDS_SUPPLEMENTATION);
        assertThat(external.fulfilledEvidenceId()).isNull();
    }

    @Test @DisplayName("TC-WF05-UT08")
    void lastEligibleOptionControlsApprovalReadiness() {
        var requirement = need("A", MODULE_ONLY);
        var available = new RulePathwayCatalog.Snapshot("catalog", List.of(requirement),
                Map.of(requirement.key(), List.of(module("A1"))), Map.of());
        var missing = new RulePathwayCatalog.Snapshot("catalog", List.of(requirement), Map.of(), Map.of());
        var ready = RequirementPathwayGenerationService.step(request, requirement, REQUIRED, null, available, null);
        var blocked = RequirementPathwayGenerationService.step(request, requirement, REQUIRED, null, missing, null);

        assertThat(new RequirementPathway.Plan(List.of(ready), List.of()).readyForInitialApproval()).isTrue();
        assertThat(blocked.id()).isEqualTo(ready.id());
        assertThat(blocked.state()).isEqualTo(NEEDS_EXPERT_ACTION);
        assertThat(blocked.kind()).isEqualTo(REQUIRED);
        assertThat(blocked.options()).isEmpty();
        var blockedPlan = new RequirementPathway.Plan(List.of(blocked), List.of());
        assertThat(blockedPlan.readyForInitialApproval()).isFalse();
        assertThat(blockedPlan.targetReleased()).isFalse();
    }

    @Test @DisplayName("TC-WF05-UT09")
    void rejectsMixedModuleAndCertificateProvision() {
        var certificate = new RequirementPathway.CertificateReference("C1", "v1", "Certificate", "https://example.test/c");
        assertThatThrownBy(() -> new RequirementPathway.Step(UUID.randomUUID(), need("A", MODULE_ONLY), REQUIRED,
                null, NEEDS_SUPPLEMENTATION, "Fixture", null, List.of(module("A1")), certificate))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessage("Module and certificate alternatives are exclusive");
    }

    @Test @DisplayName("TC-WF05-UT10")
    void failedPrerequisiteCreatesTraceableSupplement() {
        var main = group("A", MAIN, false);
        var prerequisite = group("B", PREREQUISITE, false);
        var decision = RuleAssessmentDecision.decide(SKILL_ASSESSMENT, score(main, prerequisite, 2, 1),
                Set.of(), Set.of(), false);
        assertThat(decision.state()).isEqualTo(RuleAssessmentDecision.State.WAITING_SUPPLEMENT);
        assertThat(decision.supplements()).extracting(RuleAssessment.GroupResult::groupId).containsExactly(prerequisite.id());

        var parent = step(need("A", MODULE_ONLY), REQUIRED, NEEDS_SUPPLEMENTATION);
        var original = new RequirementPathway.Plan(List.of(parent), List.of());
        UUID attempt = UUID.randomUUID();
        var required = need("B", MODULE_ONLY);
        var plan = RequirementPathwayRecalculationService.supplement(request, original, parent, attempt,
                List.of(new RequirementPathwayRecalculationService.FailedPrerequisite(prerequisite.id(), required)));
        assertThat(plan.steps()).extracting(RequirementPathway.Step::requirement).containsExactly(parent.requirement(), required);
        var supplement = plan.steps().get(1);
        assertThat(plan.dependencies()).containsExactly(
                new RequirementPathway.Dependency(supplement.id(), parent.id(), attempt, prerequisite.id()));
        assertThat(plan.targetReleased()).isFalse();
    }

    @Test @DisplayName("TC-WF05-UT11")
    void lastRequiredBlockerControlsTargetRelease() {
        var required = need("A", MODULE_ONLY);
        var parallel = step(need("B", MODULE_ONLY), RequirementPathway.Kind.PARALLEL_SUPPLEMENT, NEEDS_SUPPLEMENTATION);
        var pending = step(required, REQUIRED, NEEDS_SUPPLEMENTATION);
        UUID evidence = UUID.randomUUID();
        var resolved = new RequirementPathway.Step(pending.id(), required, REQUIRED, null, FULFILLED,
                "OFFICIAL_EVIDENCE_ACCEPTED", evidence, pending.options(), null);
        assertThat(new RequirementPathway.Plan(List.of(pending, parallel), List.of()).targetReleased()).isFalse();
        assertThat(new RequirementPathway.Plan(List.of(resolved, parallel), List.of()).targetReleased()).isTrue();
    }

    @Test @DisplayName("TC-WF05-UT12")
    void allWrongVetoPreservesPriorOfficialEvidence() {
        var main = group("A", MAIN, false);
        var prerequisite = group("B", PREREQUISITE, true);
        var results = score(main, prerequisite, 2, 0);
        var official = new HashSet<>(Set.of(prerequisite.requirement().key()));
        var decision = RuleAssessmentDecision.decide(SKILL_ASSESSMENT, results, official, official, false);
        assertThat(decision.state()).isEqualTo(RuleAssessmentDecision.State.VETO_RETAKE_REQUIRED);
        assertThat(decision.reviews()).extracting(RuleAssessment.GroupResult::groupId).containsExactly(prerequisite.id());
        assertThat(decision.supplements()).isEmpty();
        assertThat(official).containsExactly(prerequisite.requirement().key());
        assertThat(results.get(1).correctCount()).isZero();
        assertThat(results.get(1).passed()).isFalse();
    }

    @Test @DisplayName("TC-WF05-UT13")
    void selectsExactMandatoryAndOrdinaryQuestionQuota() {
        var group = select(List.of(question(true), question(true), question(false), question(false), question(false)));
        assertThat(group.items()).extracting(RuleAssessment.Candidate::itemVersionId).hasSize(3).doesNotHaveDuplicates();
        assertThat(group.items()).filteredOn(RuleAssessment.Candidate::mandatory).hasSize(1);
        assertThat(group.items()).allMatch(item -> item.requirement().equals(req()));
    }

    @Test @DisplayName("TC-WF05-UT14")
    void exactQuestionQuotaAcceptsMinimumAndRejectsOneMissing() {
        var mandatory = question(true);
        var first = question(false);
        var second = question(false);
        assertThat(select(List.of(mandatory, first, second)).items()).containsExactlyInAnyOrder(mandatory, first, second);
        assertThatThrownBy(() -> select(List.of(first, second, question(false))))
                .isInstanceOf(IllegalArgumentException.class).hasMessage("Insufficient mandatory bank");
        assertThatThrownBy(() -> select(List.of(mandatory, first)))
                .isInstanceOf(IllegalArgumentException.class).hasMessage("Insufficient ordinary bank");
    }

    private static RuleAssessment.Group select(List<RuleAssessment.Candidate> available) {
        return RuleAssessment.select(req(), MAIN, new RuleAssessment.GroupRule("skill", LEVEL, 3, 2, true, false, 1),
                available, new Random(17));
    }

    @Test @DisplayName("TC-WF05-UT15")
    void wrongMandatoryAnswerOverridesPassingScore() {
        var mandatory = question(true);
        var first = question(false);
        var second = question(false);
        var paper = new RuleAssessment.Paper(SKILL_ASSESSMENT, List.of(select(List.of(mandatory, first, second))),
                NOW, NOW.plusSeconds(60));
        var result = RuleAssessment.score(paper, Map.of(mandatory.itemVersionId(), "B",
                first.itemVersionId(), "A", second.itemVersionId(), "A")).getFirst();
        assertThat(result.correctCount()).isEqualTo(2);
        assertThat(result.mandatorySatisfied()).isFalse();
        assertThat(result.passed()).isFalse();
        assertThat(result.reasons()).contains("MANDATORY_NOT_SATISFIED");
    }

    @Test @DisplayName("TC-WF05-UT16")
    void scoresSixtyRiasecAnswersExactly() {
        assertThat(RiasecRules.score(RiasecWorkflowTest.answers(2))).containsExactlyInAnyOrderEntriesOf(scores(20));
    }

    @Test @DisplayName("TC-WF05-UT17")
    void riasecAcceptsZeroAndMaximumProfiles() {
        assertThat(RiasecRules.score(RiasecWorkflowTest.answers(0))).containsExactlyInAnyOrderEntriesOf(scores(0));
        assertThat(RiasecRules.score(RiasecWorkflowTest.answers(4))).containsExactlyInAnyOrderEntriesOf(scores(40));
    }

    @Test @DisplayName("TC-WF05-UT18")
    void rejectsAiPositionOutsideTrustedCatalog() throws Exception {
        var output = new ObjectMapper().readTree("""
                {"recommendations":[{"id":"unknown","rank":1,"dimensions":["I","C"],
                "explanation":"Your Investigative interest is similar to this position. Your Conventional interest is less pronounced."}]}
                """);
        var eligible = new RiasecCatalog.Position("JOB-1", "JOB", "Position", "Description", scores(20));
        assertThatThrownBy(() -> RiasecAiClient.validateGrounded(output, List.of(eligible), scores(20)))
                .isInstanceOf(IllegalArgumentException.class).hasMessage("AI_INVALID_POSITION");
    }

    private static Map<String, Integer> scores(int score) {
        return Map.of("R", score, "I", score, "A", score, "S", score, "E", score, "C", score);
    }
}
