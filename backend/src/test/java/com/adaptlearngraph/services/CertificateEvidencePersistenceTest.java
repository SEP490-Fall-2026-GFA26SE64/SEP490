package com.adaptlearngraph.services;

import static org.assertj.core.api.Assertions.*;
import static org.mockito.Mockito.*;
import com.adaptlearngraph.entities.domain.RequirementPathway.*;
import com.adaptlearngraph.entities.domain.LearningResources.Asset;
import com.adaptlearngraph.repository.*;
import com.adaptlearngraph.repository.InitialPathwayPorts.*;
import java.util.*;
import org.junit.jupiter.api.*;

/** Real certificate submission/decision/evidence persistence. Private asset metadata uses a controlled port. */
class CertificateEvidencePersistenceTest {
    RequirementPathwayPersistenceTest p;CertificateSubmissionService submissions;CertificateReviewService reviews;UUID step;
    LearningContentPort content; LearningAssetPort files; RequirementPathwayAccess access;
    RuleAssessmentAttemptService certificateAssessments; RuleAssessmentOutcomeService certificateOutcomes;
    @BeforeAll static void start(){ScopedAssessmentPolicyPersistenceTest.start();}
    @AfterAll static void stop(){ScopedAssessmentPolicyPersistenceTest.stop();}
    @BeforeEach void setup() throws Exception {p=new RequirementPathwayPersistenceTest();p.setup();var f=p.a.f;var db=ScopedAssessmentPolicyPersistenceTest.db;
        p.need=new Requirement("S-A","Skill A",com.adaptlearngraph.entities.domain.KnowledgeLevel.FOUNDATION,"v1",List.of("OUT-1"),Provision.CERTIFICATE_ONLY);
        var cert=new RulePathwayCatalog.Certificate("CERT-A","cert-v1","Certificate A","https://example.test/certificate",List.of("OUT-1"));
        p.snapshot=new RulePathwayCatalog.Snapshot("cert-catalog-v1",List.of(p.need),Map.of(),Map.of(p.need.key(),cert));p.generated();p.expert();
        p.review.approve(p.request,UUID.randomUUID().toString(),p.expected());step=p.revisions.read(p.row()).steps().getFirst().id();
        content=mock(LearningContentPort.class);files=mock(LearningAssetPort.class);
        access=new RequirementPathwayAccess(()->p.actor,p.a.selections,p.rules,p.revisions,p.admission,p.assignments,p.data,p.catalog,mock(ModuleAuthoringPort.class),f.json)
                .assessmentEvidence(db.bean(RuleAssessmentContextJpaRepository.class));
        var receipts=new JpaInitialReceipts(db.bean(InitialPathwayReceiptJpaRepository.class));
        submissions=new CertificateSubmissionService(()->p.actor,p.a.selections,p.rules,p.revisions,p.admission,access,p.catalog,db.bean(CertificateSubmissionJpaRepository.class),content,files,receipts,f.json);
        var planning=new RequirementPathwayPlanningService(p.catalog,p.rules,p.admission,p.revisions,f.json).history(db.bean(RuleAssessmentContextJpaRepository.class));
        reviews=new CertificateReviewService(()->p.actor,p.assignments,p.a.selections,db.bean(CertificateSubmissionJpaRepository.class),submissions,p.rules,p.revisions,content,files,receipts,
            db.bean(OutboxEventJpaRepository.class),db.bean(RuleAssessmentAttemptJpaRepository.class),db.bean(RuleAssessmentOutcomeJpaRepository.class),db.bean(AuditEventJpaRepository.class)).recalculateWith(planning,p.review);
        employee();}
    void employee(){p.actor=new Actor(p.a.f.org,p.a.f.actor,Role.EMPLOYEE);}
    CertificateSubmissionService.Expected expected(){var r=p.row();return new CertificateSubmissionService.Expected(r.getCurrentRevision(),r.getContentHash(),step);}
    CertificateSubmissionService.Submission submit(String link,UUID asset,UUID prior) throws Exception {
        var receipt=submissions.submit(p.request,UUID.randomUUID().toString(),new CertificateSubmissionService.Submit(expected(),link,asset,prior));
        return p.a.f.json.readValue(receipt.responseJson(),CertificateSubmissionService.Submission.class);}
    int evidence(){return ScopedAssessmentPolicyPersistenceTest.sql.queryForObject("SELECT count(*) FROM platform.skill_knowledge_evidence WHERE organization_id=? AND learner_id=?",Integer.class,p.a.f.org,p.a.f.actor);}
    /** Real certificate context, paper, outcome and recalculation; only catalog/authorization ports are fixture-controlled. */
    @SuppressWarnings("unchecked")
    RuleAssessmentAttemptService assessments() {
        if(certificateAssessments!=null)return certificateAssessments;
        var f=p.a.f;var db=ScopedAssessmentPolicyPersistenceTest.db;
        var group=new com.adaptlearngraph.entities.domain.AssessmentPolicyScope.GroupSpec(
                new com.adaptlearngraph.entities.domain.AssessmentPolicyScope.ConfigurationRequirement("S-A",com.adaptlearngraph.entities.domain.KnowledgeLevel.FOUNDATION,List.of()),
                "Skill A","v1",com.adaptlearngraph.entities.domain.SkillProvisionMode.CERTIFICATE_ONLY,List.of());
        var scope=new com.adaptlearngraph.entities.domain.AssessmentPolicyScope.Scope(
                com.adaptlearngraph.entities.domain.AssessmentPolicyScope.key(com.adaptlearngraph.entities.domain.RuleAssessment.Purpose.SKILL_ASSESSMENT,"S-A","FOUNDATION"),
                com.adaptlearngraph.entities.domain.RuleAssessment.Purpose.SKILL_ASSESSMENT,"S-A","Skill A","FOUNDATION","Foundation","FOUNDATION",1,"a".repeat(64),List.of(group),true,List.of());
        when(f.catalog.scopes(f.org,com.adaptlearngraph.entities.domain.RuleAssessment.Purpose.SKILL_ASSESSMENT)).thenReturn(List.of(scope));
        when(f.catalog.roleSkills(f.org,f.otherActor)).thenReturn(Map.of("R1",Set.of("S-A")));
        when(f.catalog.roleSkills(f.org,null)).thenReturn(Map.of("R1",Set.of("S-A")));
        var previous=f.current;f.current=f.as(f.otherActor,com.adaptlearngraph.entities.domain.SubscriptionAccessPolicy.Role.DOMAIN_EXPERT);
        var shared=SharedSkillAssessmentPolicyPersistenceTest.shared(f,db.bean(AssessmentItemKnowledgeMappingJpaRepository.class));
        try {SharedSkillAssessmentPolicyPersistenceTest.activate(shared,SharedSkillAssessmentPolicyPersistenceTest.configuration("Certificate fixture Role R1",2));}
        finally {f.current=previous;}
        var graph=mock(Neo4jCypher.class);var txGraph=mock(Neo4jCypher.Statements.class);
        when(graph.read(any())).thenAnswer(i->((java.util.function.Function<Neo4jCypher.Statements,Object>)i.getArgument(0)).apply(txGraph));
        when(txGraph.list(anyString(),anyMap())).thenAnswer(i->{
            String query=i.getArgument(0);
            if(query.contains("HAS_SKILL_PREREQUISITE"))return List.of();
            var row=mock(org.neo4j.driver.Record.class);
            when(row.get("skill")).thenReturn(org.neo4j.driver.Values.value(Map.of("name","Skill A","version","v1","certificateOnlyKnowledgeLevels",List.of("FOUNDATION"))));
            return List.of(row);
        });
        var contexts=new CurrentRoleKnowledgeCatalog(p.a.selections,org->p.a.roles,graph,db.bean(RuleAssessmentContextJpaRepository.class),f.json,1000,access::requireAssessment);
        var clock=db.bean(RuleAssessmentAttemptJpaRepository.class);var tx=new org.springframework.transaction.support.TransactionTemplate(db.transactionManager());
        certificateAssessments=new RuleAssessmentAttemptService(()->p.a.current,p.a.selections,contexts,clock,db.bean(AssessmentRulePolicyJpaRepository.class),
                db.bean(ScopedAssessmentPolicyJpaRepository.class),f.catalog,db.bean(AssessmentItemKnowledgeMappingJpaRepository.class),db.bean(OutboxEventJpaRepository.class),
                db.bean(ProcessingJobJpaRepository.class),new PostgresAdvisoryLocks(db.bean(jakarta.persistence.EntityManager.class)),tx,f.json,1000,db.bean(AuditEventJpaRepository.class)).sharedSkills(shared);
        var planning=new RequirementPathwayPlanningService(p.catalog,p.rules,p.admission,p.revisions,f.json).history(db.bean(RuleAssessmentContextJpaRepository.class));
        var recalculation=new RequirementPathwayRecalculationService(p.rules,p.revisions,planning,p.review,f.json);
        var effects=new RuleAssessmentOutcomeService.PathwayEffects(){
            public void apply(com.adaptlearngraph.entities.RuleAssessmentAttemptEntity attempt,UUID event,List<RuleAssessmentOutcomeJpaRepository.GroupRow> groups){recalculation.assessed(attempt,event,groups);}
            public Optional<RuleAssessmentOutcomeService.PathwayBefore> before(com.adaptlearngraph.entities.RuleAssessmentAttemptEntity attempt){return recalculation.before(attempt);}
            public void notify(com.adaptlearngraph.entities.RuleAssessmentAttemptEntity attempt,UUID event,Optional<RuleAssessmentOutcomeService.PathwayBefore> before){recalculation.notify(attempt,event,before);}
        };
        certificateOutcomes=new RuleAssessmentOutcomeService(db.bean(RuleAssessmentOutcomeJpaRepository.class),clock,p.a.selections,db.bean(OutboxEventJpaRepository.class),tx,f.json,effects,db.bean(AuditEventJpaRepository.class));
        return certificateAssessments;
    }
    RuleAssessmentAttemptService.Start assessment(UUID submission) {
        return assessment(submission,null);
    }
    RuleAssessmentAttemptService.Start assessment(UUID submission,UUID previous) {
        return new RuleAssessmentAttemptService.Start(com.adaptlearngraph.entities.domain.RuleAssessment.Purpose.SKILL_ASSESSMENT,
                p.a.selection.selectionId(),p.a.selection.revision(),previous,step,null,null,submission);
    }
    RuleAssessmentAttemptService.View passAssessment(UUID submission) throws Exception {
        return passAssessment(submission,null);
    }
    RuleAssessmentAttemptService.View passAssessment(UUID submission,UUID previous) throws Exception {
        employee();var service=assessments();var started=service.start(assessment(submission,previous),UUID.randomUUID());
        var attempt=started;
        for(var question:started.questions())attempt=service.answer(attempt.attemptId(),new RuleAssessmentAttemptService.Answer(attempt.revision(),question.position(),question.itemVersionId(),"A"),UUID.randomUUID());
        var finalized=service.submit(attempt.attemptId(),attempt.revision(),UUID.randomUUID());
        assertThat(finalized.results()).allMatch(result->result.passed());
        var snapshot=p.a.f.json.readTree(ScopedAssessmentPolicyPersistenceTest.sql.queryForObject(
                "SELECT context_snapshot::text FROM platform.rule_assessment_attempt WHERE id=?",String.class,finalized.attemptId())).path("context");
        assertThat(snapshot.path("learningSource").asText()).isEqualTo("CERTIFICATE");
        assertThat(snapshot.path("certificateSubmissionId").asText()).isEqualTo(submission.toString());
        assertThat(snapshot.path("certificateDecisionId").asText()).isNotBlank();
        assertThat(snapshot.has("moduleId")).isFalse();assertThat(snapshot.has("moduleRevision")).isFalse();
        long deadline=System.nanoTime()+java.time.Duration.ofSeconds(30).toNanos();
        while(evidence()==0 && System.nanoTime()<deadline){certificateOutcomes.runBatch();Thread.sleep(100);}
        assertThat(evidence()).isEqualTo(1);
        assertThat(ScopedAssessmentPolicyPersistenceTest.sql.queryForObject(
                "SELECT count(*) FROM platform.skill_knowledge_evidence WHERE organization_id=? AND learner_id=? AND source_kind='CERTIFICATE' AND source_id=?",
                Integer.class,p.a.f.org,p.a.f.actor,submission)).isEqualTo(1);
        certificateOutcomes.runBatch();assertThat(evidence()).isEqualTo(1);
        return finalized;
    }
    @Test @DisplayName("WF05 regression: failed certificate assessment preserves approval/history; a fresh pass awards evidence")
    void failedAssessmentPreservesApprovedSubmissionUntilFreshPass() throws Exception {
        var submitted=submit("https://example.test/evidence",null,null);p.expert();
        reviews.decide(submitted.id(),UUID.randomUUID().toString(),new CertificateReviewService.Decide(submitted.revision(),"APPROVED",""));
        employee();var service=assessments();var started=service.start(assessment(submitted.id()),UUID.randomUUID());var current=started;
        for(var question:started.questions())current=service.answer(current.attemptId(),new RuleAssessmentAttemptService.Answer(current.revision(),question.position(),question.itemVersionId(),"B"),UUID.randomUUID());
        var failed=service.submit(current.attemptId(),current.revision(),UUID.randomUUID());
        assertThat(failed.results()).allMatch(result->!result.passed());
        certificateOutcomes.runBatch();assertThat(evidence()).isZero();
        assertThat(p.revisions.read(p.row()).steps().getFirst().state()).isNotEqualTo(State.FULFILLED);
        var approved=submissions.history(p.request,step,0,20).getFirst();assertThat(approved.status()).isEqualTo("APPROVED");
        var frozen=ScopedAssessmentPolicyPersistenceTest.sql.queryForObject("SELECT context_snapshot::text FROM platform.rule_assessment_attempt WHERE id=?",String.class,failed.attemptId());
        var passed=passAssessment(submitted.id(),failed.attemptId());assertThat(passed.attemptId()).isNotEqualTo(failed.attemptId());
        assertThat(submissions.history(p.request,step,0,20)).containsExactly(approved);
        assertThat(ScopedAssessmentPolicyPersistenceTest.sql.queryForObject("SELECT context_snapshot::text FROM platform.rule_assessment_attempt WHERE id=?",String.class,failed.attemptId())).isEqualTo(frozen);
        assertThat(ScopedAssessmentPolicyPersistenceTest.sql.queryForObject("SELECT sum(correct_count) FROM platform.rule_assessment_group_result WHERE attempt_id=?",Integer.class,failed.attemptId())).isZero();
    }
    @Test @org.junit.jupiter.api.Tag("bm04-wf05") @DisplayName("TC-WF05-F19 - Validate evidence and persist pending certificate submission")
    void validAndInvalidLinks() throws Exception {
        assertThatThrownBy(()->submit("http://example.test/evidence",null,null)).isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(()->submit("https://example.test/evidence",UUID.randomUUID(),null)).hasMessageContaining("EXACTLY_ONE_CERTIFICATE_EVIDENCE_REQUIRED");
        UUID foreign=UUID.randomUUID();when(content.asset(p.a.f.org.toString(),foreign.toString())).thenReturn(Optional.of(new Asset(foreign.toString(),p.a.f.org.toString(),p.a.f.otherActor.toString(),
            p.a.f.org+"/certificate-evidence/foreign","foreign.pdf","application/pdf",100,"a".repeat(64),null,"2026-11-16T00:00:00Z")));
        assertThatThrownBy(()->submit(null,foreign,null)).hasMessageContaining("PRIVATE_FILE_NOT_FOUND");
        var s=submit("https://example.test/evidence",null,null);assertThat(s.status()).isEqualTo("PENDING");assertThat(s.stepId()).isEqualTo(step);assertThat(s.requestId()).isEqualTo(p.request);assertThat(s.requirement()).isEqualTo(p.need);assertThat(evidence()).isZero();
        assertThat(submissions.history(p.request,step,0,20).getFirst().id()).isEqualTo(s.id());}
    @Test @Tag("bm04-wf05") @DisplayName("TC-WF05-F20 - Assigned Expert rejects then approves replacement certificate evidence")
    void rejectAndApproveReplacement() throws Exception {
        var first=submit("https://example.test/unreadable",null,null);p.expert();
        assertThatThrownBy(()->reviews.decide(first.id(),UUID.randomUUID().toString(),new CertificateReviewService.Decide(first.revision(),"REJECTED",""))).hasMessageContaining("DECISION_AND_REASON_REQUIRED");
        reviews.decide(first.id(),UUID.randomUUID().toString(),new CertificateReviewService.Decide(first.revision(),"REJECTED","Unreadable evidence"));
        assertThat(evidence()).isZero();
        assertThatThrownBy(()->reviews.decide(first.id(),UUID.randomUUID().toString(),new CertificateReviewService.Decide(first.revision(),"APPROVED",""))).hasMessageContaining("STALE_SUBMISSION");
        employee();var next=submit("https://example.test/replacement",null,first.id());
        p.expert();var command=new CertificateReviewService.Decide(next.revision(),"APPROVED","");String key=UUID.randomUUID().toString();
        reviews.decide(next.id(),key,command);reviews.decide(next.id(),key,command);assertThat(evidence()).isZero();
        employee();var history=submissions.history(p.request,step,0,20);
        assertThat(history).extracting(CertificateSubmissionService.Submission::status).containsExactly("APPROVED","REJECTED");
        assertThat(history.get(1).decision().reason()).isEqualTo("Unreadable evidence");
        passAssessment(next.id());
        assertThat(p.revisions.read(p.row()).steps().getFirst().state()).isEqualTo(State.FULFILLED);
    }
    @Test @DisplayName("WF05 regression: persistence: owned private file creates pending pinned attachment and no achievement")
    void ownedFile() throws Exception {
        UUID id=UUID.randomUUID();var file=new Asset(id.toString(),p.a.f.org.toString(),p.a.f.actor.toString(),p.a.f.org+"/certificate-evidence/owned","proof.pdf","application/pdf",128,"a".repeat(64),null,"2026-11-16T00:00:00Z");
        when(content.asset(p.a.f.org.toString(),id.toString())).thenReturn(Optional.of(file));
        var s=submit(null,id,null);assertThat(s.status()).isEqualTo("PENDING");assertThat(s.filename()).isEqualTo("proof.pdf");assertThat(s.mediaType()).isEqualTo("application/pdf");assertThat(evidence()).isZero();
        assertThatThrownBy(()->submit(null,id,null)).hasMessageContaining("CERTIFICATE_REVIEW_PENDING");
    }
    @Test @org.junit.jupiter.api.Tag("bm04-wf05") @DisplayName("TC-WF05-S06 - Reject with reason and replace latest rejected submission")
    void rejectAndReplace() throws Exception {var first=submit("https://example.test/evidence",null,null);p.expert();
        assertThatThrownBy(()->reviews.decide(first.id(),UUID.randomUUID().toString(),new CertificateReviewService.Decide(first.revision(),"REJECTED",""))).hasMessageContaining("DECISION_AND_REASON_REQUIRED");
        reviews.decide(first.id(),UUID.randomUUID().toString(),new CertificateReviewService.Decide(first.revision(),"REJECTED","Evidence unreadable"));employee();
        var replacement=submit("https://example.test/corrected",null,first.id());assertThat(replacement.status()).isEqualTo("PENDING");assertThat(replacement.replacesSubmissionId()).isEqualTo(first.id());assertThat(evidence()).isZero();
        var history=submissions.history(p.request,step,0,20);assertThat(history).hasSize(2);assertThat(history.get(1).status()).isEqualTo("REJECTED");assertThat(history.get(1).decision().reason()).isEqualTo("Evidence unreadable");
        p.expert();reviews.decide(replacement.id(),UUID.randomUUID().toString(),new CertificateReviewService.Decide(replacement.revision(),"REJECTED","Still unreadable"));employee();
        assertThatThrownBy(()->submit("https://example.test/old-replacement",null,first.id())).hasMessageContaining("STALE_SUBMISSION");}
    @Test @org.junit.jupiter.api.Tag("bm04-wf05") @DisplayName("TC-WF05-S07 - Approved certificate enables assessment; qualifying outcome creates evidence once")
    void approveOnce() throws Exception {var s=submit("https://example.test/evidence",null,null);
        assertThatThrownBy(()->assessments().start(assessment(s.id()),UUID.randomUUID())).hasMessageContaining("APPROVED_CERTIFICATE_REQUIRED");
        p.expert();String key=UUID.randomUUID().toString();var command=new CertificateReviewService.Decide(s.revision(),"APPROVED","");
        var accepted=reviews.decide(s.id(),key,command);var replay=reviews.decide(s.id(),key,command);
        assertThat(p.a.f.json.readTree(replay.responseJson())).isEqualTo(p.a.f.json.readTree(accepted.responseJson()));assertThat(evidence()).isZero();
        assertThatThrownBy(()->reviews.decide(s.id(),UUID.randomUUID().toString(),new CertificateReviewService.Decide(s.revision(),"REJECTED","Stale"))).hasMessageContaining("STALE_SUBMISSION");
        employee();var waiting=p.revisions.read(p.row()).steps().getFirst();
        assertThat(waiting.state()).isNotEqualTo(State.FULFILLED);assertThat(waiting.fulfilledEvidenceId()).isNull();
        assertThat(p.a.selections.targetLocked(p.a.current)).isTrue();
        passAssessment(s.id());
        assertThatThrownBy(()->submit("https://example.test/duplicate",null,null)).hasMessageContaining("REQUIREMENT_ALREADY_ACHIEVED");
        var db=ScopedAssessmentPolicyPersistenceTest.db;var clock=db.bean(RuleAssessmentAttemptJpaRepository.class);
        var planning=new RequirementPathwayPlanningService(p.catalog,p.rules,p.admission,p.revisions,p.a.f.json).history(db.bean(RuleAssessmentContextJpaRepository.class));
        var refresh=new RequirementPathwayRefreshService(db.bean(RequirementPathwayRefreshJpaRepository.class),p.rules,p.revisions,planning,p.review,p.a.selections,
            db.bean(OutboxEventJpaRepository.class),clock,new org.springframework.transaction.support.TransactionTemplate(db.transactionManager()));
        for(int i=0;i<30 && p.revisions.read(p.row()).steps().getFirst().state()!=State.FULFILLED;i++)refresh.runBatch();
        assertThat(p.revisions.read(p.row()).steps().getFirst().state()).isEqualTo(State.FULFILLED);
        assertThat(p.a.selections.targetLocked(p.a.current)).isFalse();assertThat(evidence()).isEqualTo(1);
    }
}
