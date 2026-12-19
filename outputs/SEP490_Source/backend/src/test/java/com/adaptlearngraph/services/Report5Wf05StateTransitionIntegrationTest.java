package com.adaptlearngraph.services;

import com.adaptlearngraph.apis.*;
import com.adaptlearngraph.entities.domain.LearningResources.Asset;
import com.adaptlearngraph.entities.domain.RequirementPathway;
import com.adaptlearngraph.entities.domain.RuleAssessment;
import com.adaptlearngraph.entities.domain.SubscriptionAccessPolicy;
import com.adaptlearngraph.repository.*;
import com.adaptlearngraph.repository.InitialPathwayPorts.Actor;
import com.adaptlearngraph.repository.InitialPathwayPorts.Role;
import com.fasterxml.jackson.databind.JsonNode;
import org.junit.jupiter.api.*;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.transaction.support.TransactionTemplate;

import java.time.Duration;
import java.util.*;

import static org.assertj.core.api.Assertions.*;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;

class Report5Wf05StateTransitionIntegrationTest extends Report5Wf05HttpFixture {
    @BeforeAll static void start() { ScopedAssessmentPolicyPersistenceTest.start(); }
    @AfterAll static void stop() { ScopedAssessmentPolicyPersistenceTest.stop(); }

    @Test @DisplayName("TC-WF05-STT01")
    void onlyReadyBaselineDraftReplacesActivePolicy() throws Exception {
        var a = new RuleAssessmentAttemptPersistenceTest();
        a.setup();
        var f = a.f;
        employee(a);
        connect(() -> new Actor(f.org, f.actor, Role.EMPLOYEE),
                new AssessmentPolicyController(f.service, json), assessments(a.service));
        var frozen = attempt(mutation(post(BASE), a.command));
        String policy = "/api/v1/assessment-policies/BASELINE/scopes/" + f.baseline.key();
        var active = body(mvc.perform(get(policy)), 200);
        UUID old = UUID.fromString(active.path("active").path("id").asText());
        long revision = active.path("activationRevision").asLong();
        var draft = body(mutation(post(policy + "/draft"), new ScopedAssessmentPolicyService.Create(
                UUID.randomUUID(), revision)), 200).path("draft");
        UUID id = UUID.fromString(draft.path("id").asText());
        var activation = new ScopedAssessmentPolicyService.Activate(UUID.randomUUID(), id,
                draft.path("revision").asLong(), revision, f.baseline.catalogHash());
        // A newly created draft inherits the active settings. Save explicit incomplete editor progress first.
        var partial = new BaselinePolicyEditor.Progress(1, false,
                List.of(new BaselinePolicyEditor.LevelRule(com.adaptlearngraph.entities.domain.KnowledgeLevel.FOUNDATION, null, null)),
                null, null, null);
        var partialCommand = json.<com.fasterxml.jackson.databind.node.ObjectNode>valueToTree(
                new ScopedAssessmentPolicyService.SaveEditor(UUID.randomUUID(), id,
                        activation.expectedRevision(), f.baseline.catalogHash(), partial, revision));
        ((com.fasterxml.jackson.databind.node.ObjectNode) partialCommand.path("editorState")).putNull("timePerQuestionSeconds");
        var incomplete = body(mutation(put(policy + "/draft/editor"), partialCommand), 200)
                .path("draft");
        var blocked = new ScopedAssessmentPolicyService.Activate(UUID.randomUUID(), id,
                incomplete.path("revision").asLong(), revision, f.baseline.catalogHash());
        error(mutation(post(policy + "/activation"), blocked), 422, "POLICY_CONFIGURATION_REQUIRED");
        var saved = body(mutation(put(policy + "/draft"), new ScopedAssessmentPolicyService.Save(
                UUID.randomUUID(), id, blocked.expectedRevision(), f.baseline.catalogHash(), f.config(RuleAssessment.Purpose.BASELINE))), 200)
                .path("draft");
        var ready = new ScopedAssessmentPolicyService.Activate(UUID.randomUUID(), id,
                saved.path("revision").asLong(), revision, f.baseline.catalogHash());
        when(f.bank.availableCount(any(), anyString(), anyString(), anyString())).thenReturn(0);
        error(mutation(post(policy + "/activation"), ready), 422, "REQUIRED_GROUP_BANK_EMPTY");
        assertThat(body(mvc.perform(get(policy)), 200).path("active").path("id").asText()).isEqualTo(old.toString());

        when(f.bank.availableCount(any(), anyString(), anyString(), anyString())).thenReturn(2);
        var activated = body(mutation(post(policy + "/activation"), ready), 200);
        assertThat(activated.path("draft").isNull()).isTrue();
        assertThat(activated.path("active").path("id").asText()).isNotEqualTo(old.toString());
        assertThat(activated.path("activationRevision").asLong()).isEqualTo(revision + 1);
        var reopened = attempt(mvc.perform(get(BASE + "/{id}", frozen.attemptId())));
        assertThat(reopened.questions()).isEqualTo(frozen.questions());
        assertThat(reopened.deadlineAt()).isEqualTo(frozen.deadlineAt());
        assertThat(sql().queryForObject("SELECT policy_id FROM platform.rule_assessment_attempt WHERE id=?",
                UUID.class, frozen.attemptId())).isEqualTo(old);
    }

    @Test @DisplayName("TC-WF05-STT02")
    void submitAndDeadlineFinalizeOnce() throws Exception {
        var f = new RuleAssessmentAttemptPersistenceTest();
        f.setup();
        employee(f);
        connect(() -> new Actor(f.f.org, f.f.actor, Role.EMPLOYEE), assessments(f.service));
        var started = attempt(mutation(post(BASE), f.command));
        assertThat(started.state()).isEqualTo("IN_PROGRESS");
        assertThat(started.finishedAt()).isNull();
        var question = started.questions().getFirst();
        var saved = attempt(mutation(post(BASE + "/{id}/answers", started.attemptId()),
                new RuleAssessmentAttemptService.Answer(started.revision(), question.position(), question.itemVersionId(), "A")));
        UUID key = UUID.randomUUID();
        var submit = new RuleAssessmentController.Submit(saved.revision());
        var finished = attempt(mutation(post(BASE + "/{id}/submit", started.attemptId()), submit, key));
        assertThat(attempt(mutation(post(BASE + "/{id}/submit", started.attemptId()), submit, key))).isEqualTo(finished);
        assertFinalized(finished, "SUBMITTED", 1);

        var expiry = new RuleAssessmentAttemptPersistenceTest();
        expiry.setup();
        employee(expiry);
        ServicePersistenceTestSupport.configure(expiry, 2, 1, 0, 3);
        connect(() -> new Actor(expiry.f.org, expiry.f.actor, Role.EMPLOYEE), assessments(expiry.service));
        var pending = attempt(mutation(post(BASE), expiry.command));
        var ended = pending;
        long limit = System.nanoTime() + Duration.ofSeconds(10).toNanos();
        while ("IN_PROGRESS".equals(ended.state()) && System.nanoTime() < limit) {
            Thread.sleep(100);
            ended = attempt(mvc.perform(get(BASE + "/{id}", pending.attemptId())));
        }
        assertFinalized(ended, "DEADLINE", 0);
        var item = pending.questions().getFirst();
        var late = attempt(mutation(post(BASE + "/{id}/answers", pending.attemptId()),
                new RuleAssessmentAttemptService.Answer(pending.revision(), item.position(), item.itemVersionId(), "A")));
        assertThat(late.results()).isEqualTo(ended.results());
        assertThat(late.finishedAt()).isEqualTo(ended.finishedAt());
        assertFinalized(late, "DEADLINE", 0);
    }

    @Test @DisplayName("TC-WF05-STT03")
    void targetChangesOnlyAfterBoundWorkIsDone() throws Exception {
        var a = new RuleAssessmentAttemptPersistenceTest();
        a.setup();
        employee(a);
        connect(() -> new Actor(a.f.org, a.f.actor, Role.EMPLOYEE),
                new CurrentRoleFlowController(a.flow, json), assessments(a.service));
        attempt(mutation(post(BASE), a.command));
        error(mutation(put(TARGET), Report5Wf05ApiIntegrationTest.target(a, "R2", "L2")), 409, "ASSESSMENT_IN_PROGRESS");

        var pending = new RequirementPathwayPersistenceTest();
        pending.setup();
        pathwayEmployee(pending);
        connect(() -> pending.actor, pathway(pending), new CurrentRoleFlowController(pending.a.flow, json));
        confirm(pending);
        blockedTarget(pending);
        pending.generation.runOne();
        assertThat(pending.row().getReviewStatus()).isEqualTo("AWAITING_EXPERT_REVIEW");
        blockedTarget(pending);

        var certificate = certificateFixture();
        var p = certificate.p;
        blockedTarget(p);
        var submission = submitCertificate(certificate, "https://example.test/credential", null, null);
        p.expert();
        decide(submission, "APPROVED", null, UUID.randomUUID(), 200);
        pathwayEmployee(p);
        assertThat(certificate.evidence()).isZero();
        blockedTarget(p);
        certificate.passAssessment(uuid(submission));
        var old = p.a.selection.selectionId();
        var history = rows("rule_assessment_attempt", "organization_id", p.a.f.org);
        var evidence = rows("skill_knowledge_evidence", "organization_id", p.a.f.org);
        assertThat(certificate.evidence()).isEqualTo(1);
        var changed = body(mutation(put(TARGET), Report5Wf05ApiIntegrationTest.target(p.a, "R2", "L2")), 200);
        assertThat(changed.path("levelId").asText()).isEqualTo("L2");
        assertThat(changed.path("selectionId").asText()).isNotEqualTo(old.toString());
        assertThat(sql().queryForObject("SELECT ended_at IS NOT NULL FROM platform.employee_role_selection WHERE selection_id=?",
                Boolean.class, old)).isTrue();
        var selection = Map.of("roleId", "R2", "levelId", "L2",
                "expectedCurrentSelectionId", changed.path("selectionId").asText());
        assertThat(body(mutation(put(TARGET), selection), 200).path("selectionId")).isEqualTo(changed.path("selectionId"));
        assertThat(rows("rule_assessment_attempt", "organization_id", p.a.f.org)).isEqualTo(history);
        assertThat(rows("skill_knowledge_evidence", "organization_id", p.a.f.org)).isEqualTo(evidence);
    }

    @Test @DisplayName("TC-WF05-STT04")
    void failedGenerationRetriesWithoutReplacingRequest() throws Exception {
        var p = new RequirementPathwayPersistenceTest();
        p.setup();
        pathwayEmployee(p);
        connect(() -> p.actor, pathway(p));
        confirm(p);
        assertThat(p.row().getGenerationStatus()).isEqualTo("PENDING");
        error(mutation(post(PATH + "/{id}/retry", p.request), null), 409, "GENERATION_RETRY_NOT_AVAILABLE");
        assertThat(p.row().getGenerationStatus()).isEqualTo("PENDING");
        String frozen = p.row().getFrozenInput();
        var failing = spy(p.revisions);
        var seenGenerating = new java.util.concurrent.atomic.AtomicBoolean();
        doAnswer(call -> {
            RequirementPathwayJpaRepository.Row row = call.getArgument(0);
            if (!row.getRequestId().equals(p.request)) return call.callRealMethod();
            seenGenerating.set("GENERATING".equals(row.getGenerationStatus()));
            throw new IllegalStateException("Report 5 simulated revision write failure");
        }).when(failing).publish(any(), any(), any(), eq("INITIAL"), isNull(), isNull(), anyString(), isNull());
        var db = database();
        var worker = new RequirementPathwayGenerationService(p.data, p.rules, p.admission, failing, p.a.selections,
                db.bean(RuleAssessmentAttemptJpaRepository.class), new TransactionTemplate(db.transactionManager()),
                new RequirementPathwayGenerationService.Settings(Duration.ofSeconds(10), 3, Duration.ofMillis(100)));
        assertThatThrownBy(() -> worker.generateSubmitted(p.a.current, p.request))
                .hasMessage("Report 5 simulated revision write failure");
        assertThat(seenGenerating).isTrue();
        assertThat(p.row().getGenerationStatus()).isEqualTo("FAILED_RETRYABLE");
        assertThat(p.row().getCurrentRevision()).isNull();
        var retry = body(mutation(post(PATH + "/{id}/retry", p.request), null), 202);
        assertThat(retry.path("requestId").asText()).isEqualTo(p.request.toString());
        assertThat(p.row().getGenerationStatus()).isEqualTo("PENDING");
        for (int i = 0; i < 100 && p.row().getCurrentRevision() == null; i++) p.generation.runOne();
        assertThat(p.row().getGenerationStatus()).isEqualTo("SUCCEEDED");
        assertThat(p.row().getFrozenInput()).isEqualTo(frozen);
        assertThat(p.row().getReviewStatus()).isEqualTo("AWAITING_EXPERT_REVIEW");
        assertThat(sql().queryForList("SELECT generation_status FROM platform.initial_pathway_run WHERE request_id=? ORDER BY finished_at",
                String.class, p.request)).containsExactly("FAILED_RETRYABLE", "SUCCEEDED");
        assertThat(p.row().getCurrentRevision()).isEqualTo(1L);
        p.actor = new Actor(p.a.f.org, p.a.f.actor, Role.DOMAIN_EXPERT);
        error(mutation(post(REVIEW + p.request + "/confirmation"), p.expected()), 403, "FORBIDDEN");
        assertThat(p.row().getReviewStatus()).isEqualTo("AWAITING_EXPERT_REVIEW");
        p.expert();
        var stale = new RequirementPathwayReviewService.Expected(2L, p.row().getContentHash());
        error(mutation(post(REVIEW + p.request + "/confirmation"), stale), 409, "STALE_PATHWAY_REVISION");
        body(mutation(post(REVIEW + p.request + "/confirmation"), p.expected()), 200);
        assertThat(p.row().getReviewStatus()).isEqualTo("APPROVED");

        var rejected = new RequirementPathwayPersistenceTest();
        rejected.setup();
        rejected.generated();
        rejected.expert();
        connect(() -> rejected.actor, pathway(rejected));
        body(mutation(post(REVIEW + rejected.request + "/rejection"),
                new RequirementPathwayReviewService.Reject(rejected.expected(), "Change the proposed plan")), 200);
        error(mutation(post(REVIEW + rejected.request + "/confirmation"), rejected.expected()), 409, "PATHWAY_ARCHIVED");
        assertThat(rejected.row().getReviewStatus()).isEqualTo("REJECTED");
    }

    @Test @DisplayName("TC-WF05-STT05")
    void supplementationNeedsNewQualifyingPaper() throws Exception {
        var f = new RuleAssessmentOutcomePersistenceTest();
        f.setup();
        var p = f.p;
        pathwayEmployee(p);
        connect(() -> p.actor, assessments(f.assessments), pathway(p));
        f.completed(f.moduleA, "S-A");
        var first = skillAttempt(f, "S-A", f.moduleA, null, true);
        drainOutcomes(f, () -> p.revisions.read(p.row()).steps().size() == 2);
        var pending = p.revisions.read(p.row());
        assertThat(pending.targetReleased()).isFalse();
        assertThat(pending.dependencies()).hasSize(1);
        var supplement = pending.steps().stream().filter(step -> step.requirement().skillId().equals("B")).findFirst().orElseThrow();
        assertThat(supplement.assessedSources().getFirst().attemptId()).isEqualTo(first.attemptId());
        assertThat(database().bean(RuleAssessmentContextJpaRepository.class)
                .foundationsPending(p.a.f.org, p.a.f.actor, "S-A", "FOUNDATION", "v1")).isTrue();

        f.completed(f.moduleB, "B");
        var accepted = skillAttempt(f, "B", f.moduleB, null, false);
        drainOutcomes(f, () -> p.revisions.read(p.row()).steps().stream().anyMatch(step ->
                step.id().equals(supplement.id()) && step.state() == RequirementPathway.State.FULFILLED));
        var qualified = skillAttempt(f, "S-A", f.moduleA, first.attemptId(), false);
        assertThat(qualified.attemptId()).isNotEqualTo(first.attemptId());
        assertThat(qualified.results()).allMatch(RuleAssessment.GroupResult::passed);
        drainOutcomes(f, () -> p.revisions.read(p.row()).targetReleased());
        f.outcomes.runBatch();
        assertThat(p.revisions.read(p.row()).steps()).hasSize(2)
                .allMatch(step -> step.state() == RequirementPathway.State.FULFILLED);
        assertThat(attempt(mvc.perform(get(BASE + "/{id}", first.attemptId()))).results()).isEqualTo(first.results());
        assertThat(sql().queryForObject("SELECT count(*) FROM platform.skill_knowledge_evidence WHERE source_id=?",
                Integer.class, accepted.attemptId())).isEqualTo(1);
        assertThat(body(mvc.perform(get("/api/v1/employee/pathways/{id}", p.request)), 200)
                .path("timing").path("state").asText()).isEqualTo("COMPLETED");
    }

    @Test @DisplayName("TC-WF05-STT06")
    void certificateReplacementKeepsRejectedDecision() throws Exception {
        var f = certificateFixture();
        var p = f.p;
        String url = submissions(f);
        var expected = f.expected();
        error(mutation(post(url), new CertificateSubmissionService.Submit(expected, "http://example.test/evidence", null, null)),
                400, "INVALID_REQUEST");
        error(mutation(post(url), new CertificateSubmissionService.Submit(expected, "https://example.test/evidence", UUID.randomUUID(), null)),
                400, "EXACTLY_ONE_CERTIFICATE_EVIDENCE_REQUIRED");
        UUID foreign = UUID.randomUUID();
        when(f.content.asset(p.a.f.org.toString(), foreign.toString())).thenReturn(Optional.of(new Asset(
                foreign.toString(), p.a.f.org.toString(), p.a.f.otherActor.toString(),
                p.a.f.org + "/certificate-evidence/foreign", "foreign.pdf", "application/pdf", 100,
                "a".repeat(64), null, "2026-11-16T00:00:00Z")));
        error(mutation(post(url), new CertificateSubmissionService.Submit(expected, null, foreign, null)), 404, "PRIVATE_FILE_NOT_FOUND");

        var first = submitCertificate(f, "https://example.test/unreadable", null, null);
        assertThat(first.path("status").asText()).isEqualTo("PENDING");
        p.expert();
        error(decision(first, "REJECTED", "", UUID.randomUUID()), 400, "DECISION_AND_REASON_REQUIRED");
        decide(first, "REJECTED", "Unreadable", UUID.randomUUID(), 200);
        pathwayEmployee(p);
        error(mutation(post(url), new CertificateSubmissionService.Submit(f.expected(), "https://example.test/other",
                null, UUID.randomUUID())), 404, "SUBMISSION_NOT_FOUND");
        var replacement = submitCertificate(f, "https://example.test/corrected", null, uuid(first));
        assertThat(replacement.path("status").asText()).isEqualTo("PENDING");
        assertThat(replacement.path("replacesSubmissionId")).isEqualTo(first.path("id"));
        var history = body(mvc.perform(get(url).param("stepId", f.step.toString())), 200);
        assertThat(history.get(1).path("status").asText()).isEqualTo("REJECTED");
        assertThat(history.get(1).path("decision").path("reason").asText()).isEqualTo("Unreadable");
        assertThat(f.evidence()).isZero();
    }

    @Test @DisplayName("TC-WF05-STT07")
    void assignedCertificateApprovalThenAssessmentFulfillsExactlyOnce() throws Exception {
        var f = certificateFixture();
        var p = f.p;
        var submission = submitCertificate(f, "https://example.test/evidence", null, null);
        var baseline = rows("rule_assessment_attempt", "organization_id", p.a.f.org);
        p.actor = new Actor(p.a.f.org, p.a.f.actor, Role.DOMAIN_EXPERT);
        error(decision(submission, "APPROVED", null, UUID.randomUUID()), 403, "FORBIDDEN");
        assertThat(f.evidence()).isZero();
        p.expert();
        UUID key = UUID.randomUUID();
        var first = decide(submission, "APPROVED", null, key, 200);
        assertThat(decide(submission, "APPROVED", null, key, 200)).isEqualTo(first);
        error(decision(submission, "REJECTED", "Stale revision", UUID.randomUUID()), 409, "STALE_SUBMISSION");
        assertThat(f.evidence()).isZero();
        pathwayEmployee(p);
        var reopened = body(mvc.perform(get(submissions(f)).param("stepId", f.step.toString())), 200).get(0);
        assertThat(reopened.path("status").asText()).isEqualTo("APPROVED");
        assertThat(reopened.path("decision").path("expertId").asText()).isEqualTo(p.a.f.otherActor.toString());
        assertThat(json.treeToValue(reopened.path("decision"), CertificateSubmissionService.Decision.class).decidedAt())
                .isAfter(java.time.Instant.EPOCH);
        var step = p.revisions.read(p.row()).steps().getFirst();
        assertThat(step.state()).isNotEqualTo(RequirementPathway.State.FULFILLED);
        assertThat(step.fulfilledEvidenceId()).isNull();
        assertThat(p.a.selections.targetLocked(p.a.current)).isTrue();
        assertThat(rows("rule_assessment_attempt", "organization_id", p.a.f.org)).isEqualTo(baseline);
        f.passAssessment(uuid(submission));
        step = p.revisions.read(p.row()).steps().getFirst();
        assertThat(step.state()).isEqualTo(RequirementPathway.State.FULFILLED);
        assertThat(step.fulfilledEvidenceId()).isNotNull();
        assertThat(rows("rule_assessment_attempt", "organization_id", p.a.f.org)).isNotEqualTo(baseline);
        assertThat(f.evidence()).isEqualTo(1);
    }

    private static void assertFinalized(RuleAssessmentAttemptService.View answer, String reason, int correct) {
        assertThat(answer.state()).isEqualTo("FINALIZED");
        assertThat(answer.finishReason()).isEqualTo(reason);
        assertThat(answer.finishedAt()).isNotNull();
        assertThat(answer.results()).singleElement().satisfies(result -> assertThat(result.correctCount()).isEqualTo(correct));
        assertThat(sql().queryForObject("SELECT count(*) FROM platform.rule_assessment_group_result WHERE attempt_id=?",
                Integer.class, answer.attemptId())).isEqualTo(1);
        assertThat(sql().queryForObject("SELECT count(*) FROM platform.outbox_event WHERE aggregate_id=? AND event_type='RULE_ASSESSMENT_FINALIZED'",
                Integer.class, answer.attemptId())).isEqualTo(1);
        assertThat(sql().queryForObject("SELECT count(*) FROM platform.skill_knowledge_evidence WHERE source_id=?",
                Integer.class, answer.attemptId())).isZero();
    }

    private void confirm(RequirementPathwayPersistenceTest p) throws Exception {
        var preview = body(mvc.perform(get("/api/v1/employee/role-gaps").param("roleId", "R1").param("levelId", "L1")), 200);
        var command = new RequirementPathwayAdmissionService.Confirm("R1", "L1", p.a.selection.selectionId(),
                p.a.selection.revision(), preview.path("inputHash").asText());
        p.request = UUID.fromString(body(mutation(post(PATH), command), 202).path("requestId").asText());
    }

    private void blockedTarget(RequirementPathwayPersistenceTest p) throws Exception {
        for (var target : List.of(Report5Wf05ApiIntegrationTest.target(p.a, "R2", "L2"),
                Report5Wf05ApiIntegrationTest.target(p.a, "R1", "L1-other"))) {
            error(mutation(put(TARGET), target), 409, "TARGET_ROLE_LEVEL_LOCKED");
        }
        assertThat(p.a.selections.current(p.a.current)).contains(p.a.selection);
    }

    private RuleAssessmentAttemptService.View skillAttempt(RuleAssessmentOutcomePersistenceTest f, String skill,
            String module, UUID prior, boolean failPrerequisite) throws Exception {
        var p = f.p;
        var root = p.revisions.read(p.row()).steps().stream().filter(step -> step.requirement().skillId().equals(skill))
                .findFirst().orElseThrow();
        var command = new RuleAssessmentAttemptService.Start(RuleAssessment.Purpose.SKILL_ASSESSMENT,
                p.a.selection.selectionId(), p.a.selection.revision(), prior, root.id(), module, 1);
        var current = attempt(mutation(post(BASE), command));
        if (prior != null) assertThat(current.questions()).allMatch(question -> question.selectedOptionId() == null);
        var paper = current;
        for (var question : paper.questions()) {
            boolean fail = failPrerequisite && question.equals(paper.questions().stream()
                    .filter(q -> paper.groups().stream().anyMatch(g -> g.id().equals(q.groupId())
                            && g.role() == RuleAssessment.GroupRole.PREREQUISITE)).findFirst().orElseThrow());
            var answer = new RuleAssessmentAttemptService.Answer(current.revision(), question.position(),
                    question.itemVersionId(), fail ? "B" : "A");
            current = attempt(mutation(post(BASE + "/{id}/answers", current.attemptId()), answer));
        }
        return attempt(mutation(post(BASE + "/{id}/submit", current.attemptId()),
                new RuleAssessmentController.Submit(current.revision())));
    }

    private static void drainOutcomes(RuleAssessmentOutcomePersistenceTest fixture,
            java.util.function.BooleanSupplier complete) throws InterruptedException {
        long deadline = System.nanoTime() + Duration.ofSeconds(30).toNanos();
        while (!complete.getAsBoolean() && System.nanoTime() < deadline) {
            fixture.outcomes.runBatch();
            Thread.sleep(100);
        }
        assertThat(complete.getAsBoolean()).as("saved pathway reflects processed assessment").isTrue();
    }

    private CertificateEvidencePersistenceTest certificateFixture() throws Exception {
        var f = new CertificateEvidencePersistenceTest();
        f.setup();
        pathwayEmployee(f.p);
        connect(() -> f.p.actor, pathway(f.p), new CurrentRoleFlowController(f.p.a.flow, json),
                new CertificateController(null, f.submissions, f.reviews, json, null));
        return f;
    }

    private static String submissions(CertificateEvidencePersistenceTest fixture) {
        return "/api/v1/employee/pathways/" + fixture.p.request + "/certificate-submissions";
    }

    private JsonNode submitCertificate(CertificateEvidencePersistenceTest fixture, String link, UUID asset, UUID prior)
            throws Exception {
        return body(mutation(post(submissions(fixture)), new CertificateSubmissionService.Submit(
                fixture.expected(), link, asset, prior)), 201);
    }

    private ResultActions decision(JsonNode submission, String outcome, String reason, UUID key) throws Exception {
        return mutation(post("/api/v1/expert/certificate-submissions/{id}/decision", uuid(submission)),
                new CertificateReviewService.Decide(submission.path("revision").asLong(), outcome, reason), key);
    }

    private JsonNode decide(JsonNode submission, String outcome, String reason, UUID key, int status) throws Exception {
        return body(decision(submission, outcome, reason, key), status);
    }

    private static UUID uuid(JsonNode value) {
        return UUID.fromString(value.path("id").asText());
    }
}
