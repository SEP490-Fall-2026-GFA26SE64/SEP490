package com.adaptlearngraph.services;

import static org.assertj.core.api.Assertions.*;
import static org.mockito.Mockito.*;
import com.adaptlearngraph.entities.RuleAssessmentAttemptEntity;
import com.adaptlearngraph.entities.domain.*;
import com.adaptlearngraph.entities.domain.RuleAssessment.*;
import com.adaptlearngraph.repository.*;
import com.adaptlearngraph.repository.InitialPathwayPorts.*;
import jakarta.persistence.EntityManager;
import java.util.*;
import org.junit.jupiter.api.*;
import org.springframework.transaction.support.TransactionTemplate;

/** Outcome/recalculation integration with real bank, attempts, jobs, evidence and revisions.
 * Completed-learning records and catalog ports are explicit synthetic preconditions; this is not UI E01. */
class RuleAssessmentOutcomePersistenceTest {
    RequirementPathwayPersistenceTest p;RuleAssessmentAttemptService assessments;RuleAssessmentOutcomeService outcomes;
    RequirementPathwayRecalculationService recalculation;RequirementPathwayPlanningService planning;
    RequirementPathway.Requirement b;String moduleA,moduleA2,moduleB;SharedSkillAssessmentService sharedSkills;
    @BeforeAll static void start(){ScopedAssessmentPolicyPersistenceTest.start();}
    @AfterAll static void stop(){ScopedAssessmentPolicyPersistenceTest.stop();}
    @BeforeEach void setup() throws Exception {
        p=new RequirementPathwayPersistenceTest();p.setup();var f=p.a.f;var db=ScopedAssessmentPolicyPersistenceTest.db;var sql=ScopedAssessmentPolicyPersistenceTest.sql;
        moduleA="WF05-A-"+f.org;moduleA2="WF05-A2-"+f.org;moduleB="WF05-B-"+f.org;
        var a1=new RequirementPathway.Option(moduleA,1,"content-v1","Module A",List.of("OUT-1"),"v1");
        var b1=new RequirementPathway.Option(moduleB,1,"content-v1","Module B",List.of(),"v1");
        b=new RequirementPathway.Requirement("B","Skill B",KnowledgeLevel.FOUNDATION,"v1",List.of(),RequirementPathway.Provision.MODULE_ONLY);
        var a2=new RequirementPathway.Option(moduleA2,1,"content-v1","Module A2",List.of("OUT-1"),"v1");
        p.snapshot=new RulePathwayCatalog.Snapshot("skills-v1",List.of(p.need,b),Map.of(p.need.key(),List.of(a1,a2),b.key(),List.of(b1)),Map.of());
        // The selected Role initially requires A only. B is discovered by the actual failed assessment,
        // not added to the initial baseline requirements by an over-broad catalog stub.
        var initial=new RulePathwayCatalog.Snapshot("skills-v1",List.of(p.need),Map.of(p.need.key(),List.of(a1,a2)),Map.of());
        when(p.catalog.resolve(any(),any(),anyString(),anyList())).thenReturn(initial);
        p.generated();p.expert();p.review.approve(p.request,UUID.randomUUID().toString(),p.expected());
        UUID bank=UUID.randomUUID();sql.update("INSERT INTO platform.question_bank(question_bank_id,name,created_by) VALUES (?,'WF05 B bank',?)",bank,f.actor);
        sql.update("INSERT INTO platform.question_bank_scope(organization_id,question_bank_id) VALUES (?,?)",f.org,bank);
        for(int i=0;i<2;i++){UUID id=UUID.randomUUID();
            sql.update("INSERT INTO platform.item_version(item_version_id,item_id,version,question_bank_id,prompt,response_schema,protected_key,publication_state,content_hash,micro_skill_id,micro_skill_name_snapshot,difficulty) VALUES (?,?,1,?,'WF05 B','{\"options\":[{\"id\":\"A\",\"text\":\"Correct\"},{\"id\":\"B\",\"text\":\"Wrong\"}]}'::jsonb,'{\"correctOptionId\":\"A\"}'::jsonb,'PUBLISHED',?,'B','Skill B','EASY')",id,id,bank,"c".repeat(64));
            sql.update("INSERT INTO platform.assessment_item_knowledge_mapping(item_version_id,organization_id,question_bank_id,skill_id,knowledge_level,outcome_code,mandatory,mapping_version,mapping_hash) VALUES (?,?,?,'B','FOUNDATION','OUT-1',false,1,?)",id,f.org,bank,"d".repeat(64));
            sql.update("INSERT INTO platform.assessment_item_skill_scope(item_version_id,skill_version,source) VALUES (?,'v1','PUBLICATION')",id);}
        var scopes=new ArrayList<AssessmentPolicyScope.Scope>();
        for(String main:List.of("S-A","B")){
            var specs=new ArrayList<AssessmentPolicyScope.GroupSpec>();
            for(String id:main.equals("S-A")?List.of("S-A","B"):List.of("B")){
                specs.add(new AssessmentPolicyScope.GroupSpec(new AssessmentPolicyScope.ConfigurationRequirement(id,KnowledgeLevel.FOUNDATION,List.of()),"Skill "+id,"v1",SkillProvisionMode.MODULE_ONLY,List.of()));}
            var scope=new AssessmentPolicyScope.Scope(AssessmentPolicyScope.key(Purpose.SKILL_ASSESSMENT,main,"FOUNDATION"),Purpose.SKILL_ASSESSMENT,main,main,"FOUNDATION","Foundation","FOUNDATION",1,"a".repeat(64),specs,true,List.of());
            scopes.add(scope);}
        when(f.catalog.scopes(f.org,Purpose.SKILL_ASSESSMENT)).thenReturn(scopes);
        when(f.catalog.roleSkills(f.org,f.otherActor)).thenReturn(Map.of("R1",Set.of("S-A")));
        when(f.catalog.roleSkills(f.org,null)).thenReturn(Map.of("R1",Set.of("S-A")));
        f.current=f.as(f.otherActor,SubscriptionAccessPolicy.Role.DOMAIN_EXPERT);
        sharedSkills=SharedSkillAssessmentPolicyPersistenceTest.shared(f,db.bean(AssessmentItemKnowledgeMappingJpaRepository.class));
        var configuration=SharedSkillAssessmentPolicyPersistenceTest.configuration("Outcome fixture Role R1",2);
        SharedSkillAssessmentPolicyPersistenceTest.activate(sharedSkills,new SharedSkillAssessmentService.Configuration(configuration.name(),configuration.levels(),configuration.prerequisite(),30,5,0));
        var tx=new TransactionTemplate(db.transactionManager());var clock=db.bean(RuleAssessmentAttemptJpaRepository.class);
        var contexts=new RuleAssessmentAttemptService.Contexts(){
            public RuleAssessmentAttemptService.Context resolve(RoleBaselineFlow.Actor actor,RuleAssessmentAttemptService.Start start){
                var row=p.row();var root=p.revisions.read(row).steps().stream().filter(s->s.id().equals(start.stepId())).findFirst().orElseThrow();
                var needs=new ArrayList<RuleAssessmentAttemptService.Need>();var definitions=new ArrayList<Map<String,Object>>();
                for(String id:root.requirement().skillId().equals("S-A")?List.of("S-A","B"):List.of("B")){
                    var requirement=new RuleAssessment.Requirement(id,KnowledgeLevel.FOUNDATION,List.of());var role=id.equals(root.requirement().skillId())?GroupRole.MAIN:GroupRole.PREREQUISITE;
                    needs.add(new RuleAssessmentAttemptService.Need(requirement,role));definitions.add(Map.of("requirement",requirement,"skillName","Skill "+id,"skillVersion","v1","mode","MODULE_ONLY"));}
                var data=new LinkedHashMap<String,Object>();data.put("roleId","R1");data.put("roleName","R1");data.put("levelId","L1");data.put("levelName","L1");data.put("jobPositionId","J1");data.put("jobPositionName","Job");
                data.put("selectionId",p.a.selection.selectionId());data.put("selectionRevision",p.a.selection.revision());data.put("requestId",p.request);data.put("pathwayRevision",row.getCurrentRevision());data.put("stepId",root.id());data.put("stepKind","REQUIRED");
                data.put("start",start);data.put("moduleId",start.moduleId());data.put("moduleRevision",1);data.put("contentVersion","content-v1");data.put("requirements",definitions);
                return new RuleAssessmentAttemptService.Context(p.a.selection.selectionId(),p.a.selection.revision(),"skill:"+p.request+":"+start.moduleId(),p.revisions.encode(data),needs);}
            public void assertCurrent(RoleBaselineFlow.Actor actor,RuleAssessmentAttemptService.Context context){}
        };
        assessments=new RuleAssessmentAttemptService(()->p.a.current,p.a.selections,contexts,clock,db.bean(AssessmentRulePolicyJpaRepository.class),db.bean(ScopedAssessmentPolicyJpaRepository.class),f.catalog,
            db.bean(AssessmentItemKnowledgeMappingJpaRepository.class),db.bean(OutboxEventJpaRepository.class),db.bean(ProcessingJobJpaRepository.class),new PostgresAdvisoryLocks(db.bean(EntityManager.class)),tx,f.json,1000,db.bean(AuditEventJpaRepository.class)).sharedSkills(sharedSkills);
        planning=new RequirementPathwayPlanningService(p.catalog,p.rules,p.admission,p.revisions,f.json).history(db.bean(RuleAssessmentContextJpaRepository.class));
        recalculation=new RequirementPathwayRecalculationService(p.rules,p.revisions,planning,p.review,f.json);
        var effects=new RuleAssessmentOutcomeService.PathwayEffects(){
            public void apply(RuleAssessmentAttemptEntity attempt,UUID event,List<RuleAssessmentOutcomeJpaRepository.GroupRow> groups){recalculation.assessed(attempt,event,groups);}
            public Optional<RuleAssessmentOutcomeService.PathwayBefore> before(RuleAssessmentAttemptEntity a){return recalculation.before(a);}
            public void notify(RuleAssessmentAttemptEntity a,UUID event,Optional<RuleAssessmentOutcomeService.PathwayBefore> before){recalculation.notify(a,event,before);}
        };
        outcomes=new RuleAssessmentOutcomeService(db.bean(RuleAssessmentOutcomeJpaRepository.class),clock,p.a.selections,db.bean(OutboxEventJpaRepository.class),tx,f.json,effects,db.bean(AuditEventJpaRepository.class));
    }
    void completed(String module,String skill) throws Exception {var sql=ScopedAssessmentPolicyPersistenceTest.sql;var org=p.a.f.org.toString();var learner=p.a.f.actor.toString();
        // Explicit precondition record, never a claim that the UI completed its lessons.
        sql.update("INSERT INTO platform.module_authoring(organization_id,module_id,document) VALUES (?,?,'{}'::jsonb) ON CONFLICT DO NOTHING",org,module);
        sql.update("INSERT INTO platform.learning_module_completion(organization_id,learner_id,module_id,revision,skill_id,content_version,completed_at) VALUES (?,?,?,1,?,'content-v1',clock_timestamp())",org,learner,module,skill);
        sql.update("INSERT INTO platform.learning_completion_requirement(organization_id,learner_id,module_id,revision,knowledge_level,requirement_snapshot) VALUES (?,?,?,1,'FOUNDATION',CAST(? AS jsonb))",org,learner,module,p.revisions.encode(Map.of("skillVersion","v1")));}
    RuleAssessmentAttemptService.View assess(String skill,String module,UUID previous,boolean failB) {
        return assess(skill,module,previous,failB,false);
    }
    RuleAssessmentAttemptService.View assess(String skill,String module,UUID previous,boolean failB,boolean allWrong) {
        var root=p.revisions.read(p.row()).steps().stream().filter(s->s.requirement().skillId().equals(skill)).findFirst().orElseThrow();
        var command=new RuleAssessmentAttemptService.Start(Purpose.SKILL_ASSESSMENT,p.a.selection.selectionId(),p.a.selection.revision(),previous,root.id(),module,1);
        var attempt=assessments.start(command,UUID.randomUUID());boolean wrong=false;
        for(var q:attempt.questions()){var group=attempt.groups().stream().filter(g->g.id().equals(q.groupId())).findFirst().orElseThrow();
            boolean incorrect=failB&&group.role()==GroupRole.PREREQUISITE&&(allWrong||!wrong);if(incorrect)wrong=true;
            attempt=assessments.answer(attempt.attemptId(),new RuleAssessmentAttemptService.Answer(attempt.revision(),q.position(),q.itemVersionId(),incorrect?"B":"A"),UUID.randomUUID());}
        return assessments.submit(attempt.attemptId(),attempt.revision(),UUID.randomUUID());}
    void mandatoryFixture() {
        var sql=ScopedAssessmentPolicyPersistenceTest.sql;var f=p.a.f;
        for(String skill:List.of("S-A","B")) {
            UUID bank=sql.queryForObject("SELECT question_bank_id FROM platform.assessment_item_knowledge_mapping WHERE organization_id=? AND skill_id=? LIMIT 1",UUID.class,f.org,skill);
            UUID item=UUID.randomUUID();
            sql.update("INSERT INTO platform.item_version(item_version_id,item_id,version,question_bank_id,prompt,response_schema,protected_key,publication_state,content_hash,micro_skill_id,micro_skill_name_snapshot,difficulty) VALUES (?,?,1,?,'Mandatory fixture','{\"options\":[{\"id\":\"A\",\"text\":\"Correct\"},{\"id\":\"B\",\"text\":\"Wrong\"}]}'::jsonb,'{\"correctOptionId\":\"A\"}'::jsonb,'PUBLISHED',?,?,?,'EASY')",item,item,bank,"c".repeat(64),skill,"Skill "+skill);
            sql.update("INSERT INTO platform.assessment_item_knowledge_mapping(item_version_id,organization_id,question_bank_id,skill_id,knowledge_level,outcome_code,mandatory,mapping_version,mapping_hash) VALUES (?,?,?,?,'FOUNDATION','OUT-1',true,1,?)",item,f.org,bank,skill,"d".repeat(64));
            sql.update("INSERT INTO platform.assessment_item_skill_scope(item_version_id,skill_version,source) VALUES (?,'v1','PUBLICATION')",item);
        }
        var rule=new SharedSkillAssessmentService.Rule(2,1,1,false);
        var prerequisite=new SharedSkillAssessmentService.Rule(2,2,1,true);
        SharedSkillAssessmentPolicyPersistenceTest.activate(sharedSkills,new SharedSkillAssessmentService.Configuration("Mandatory assessment fixture",Map.of("FOUNDATION",rule,"INTERMEDIATE",rule,"ADVANCED",rule),prerequisite,30,5,0));
    }
    RuleAssessmentAttemptService.View mandatoryAttempt(boolean failMandatory) throws Exception {
        var root=p.revisions.read(p.row()).steps().getFirst();
        var attempt=assessments.start(new RuleAssessmentAttemptService.Start(Purpose.SKILL_ASSESSMENT,p.a.selection.selectionId(),p.a.selection.revision(),null,root.id(),moduleA,1),UUID.randomUUID());
        var groups=attempt.groups();
        assertThat(attempt.questions().stream().filter(q->q.mandatory() && attemptGroupIsMain(q,root.requirement().skillId(),groups))).hasSize(1);
        for(var q:attempt.questions()) {
            boolean wrong=failMandatory && q.mandatory() && attempt.groups().stream().anyMatch(g->g.id().equals(q.groupId()) && g.role()==GroupRole.MAIN);
            attempt=assessments.answer(attempt.attemptId(),new RuleAssessmentAttemptService.Answer(attempt.revision(),q.position(),q.itemVersionId(),wrong?"B":"A"),UUID.randomUUID());
        }
        UUID key=UUID.randomUUID();long revision=attempt.revision();
        var result=assessments.submit(attempt.attemptId(),revision,key);
        assertThat(assessments.submit(attempt.attemptId(),revision,key)).isEqualTo(result);
        return result;
    }
    boolean attemptGroupIsMain(RuleAssessmentAttemptService.Question question,String skill,List<RuleAssessmentAttemptService.GroupView> groups) {
        return groups.stream().anyMatch(g->g.id().equals(question.groupId()) && g.role()==GroupRole.MAIN && g.requirement().skillId().equals(skill));
    }
    @Test @Tag("bm04-wf05") @DisplayName("TC-WF05-F14 - Complete learning and pass a Skill Assessment including mandatory questions")
    void passSkillAssessmentWithMandatoryQuestions() throws Exception {
        mandatoryFixture();completed(moduleA,"S-A");
        var sql=ScopedAssessmentPolicyPersistenceTest.sql;
        assertThat(sql.queryForObject("SELECT count(*) FROM platform.skill_knowledge_evidence WHERE organization_id=? AND learner_id=?",Integer.class,p.a.f.org,p.a.f.actor)).isZero();
        var result=mandatoryAttempt(false);assertThat(result.results()).allMatch(g->g.passed() && g.mandatorySatisfied());
        for(int i=0;i<10;i++)outcomes.runBatch();
        assertThat(sql.queryForObject("SELECT count(*) FROM platform.skill_knowledge_evidence WHERE organization_id=? AND learner_id=? AND skill_id='S-A' AND source_id=?",Integer.class,p.a.f.org,p.a.f.actor,result.attemptId())).isEqualTo(1);
        assertThat(p.revisions.read(p.row()).steps().getFirst().state()).isEqualTo(RequirementPathway.State.FULFILLED);
        assertThat(assessments.resume(result.attemptId()).results()).isEqualTo(result.results());
    }
    @Test @Tag("bm04-wf05") @DisplayName("TC-WF05-F15 - A wrong mandatory answer fails despite reaching the passing score")
    void mandatoryFailureOverridesPassingScore() throws Exception {
        mandatoryFixture();completed(moduleA,"S-A");
        var sql=ScopedAssessmentPolicyPersistenceTest.sql;UUID old=UUID.randomUUID();
        sql.update("INSERT INTO platform.skill_knowledge_evidence(id,organization_id,learner_id,skill_id,knowledge_level,requirement_snapshot,source_kind,source_id,source_version,achieved_at) VALUES (?,?,?,'B','FOUNDATION','{\"skillVersion\":\"v1\"}'::jsonb,'CERTIFICATE',?,1,clock_timestamp())",old,p.a.f.org,p.a.f.actor,UUID.randomUUID());
        String before=sql.queryForObject("SELECT row_to_json(e)::text FROM platform.skill_knowledge_evidence e WHERE id=?",String.class,old);
        var result=mandatoryAttempt(true);var main=result.results().stream().filter(g->g.role()==GroupRole.MAIN).findFirst().orElseThrow();
        assertThat(main.correctCount()).isEqualTo(1);assertThat(main.mandatorySatisfied()).isFalse();assertThat(main.passed()).isFalse();
        assertThat(main.reasons()).contains("MANDATORY_NOT_SATISFIED");
        assertThat(result.groups().stream().filter(g->g.role()==GroupRole.MAIN).findFirst().orElseThrow().requiredCorrectCount()).isEqualTo(1);
        assertThat(result.results().stream().filter(g->g.role()==GroupRole.PREREQUISITE)).allMatch(GroupResult::passed);
        for(int i=0;i<10;i++)outcomes.runBatch();
        assertThat(sql.queryForObject("SELECT count(*) FROM platform.skill_knowledge_evidence WHERE source_id=?",Integer.class,result.attemptId())).isZero();
        assertThat(sql.queryForObject("SELECT row_to_json(e)::text FROM platform.skill_knowledge_evidence e WHERE id=?",String.class,old)).isEqualTo(before);
        assertThat(p.revisions.read(p.row()).steps().getFirst().state()).isNotEqualTo(RequirementPathway.State.FULFILLED);
        assertThat(assessments.resume(result.attemptId()).results()).isEqualTo(result.results());
    }
    @Test @org.junit.jupiter.api.Tag("bm04-wf05") @DisplayName("TC-WF05-F11 - Failed prerequisite assigns learning retained after retake")
    void supplementationSurvivesRetake() throws Exception {
        completed(moduleA,"S-A");var first=assess("S-A",moduleA,null,true);
        for(int i=0;i<30&&p.revisions.read(p.row()).steps().size()<2;i++)outcomes.runBatch();
        var plan=p.revisions.read(p.row());assertThat(plan.steps()).hasSize(2);assertThat(plan.dependencies()).hasSize(1);
        var supplement=plan.steps().stream().filter(s->s.requirement().skillId().equals("B")).findFirst().orElseThrow();assertThat(supplement.assessedSources()).hasSize(1);
        assertThat(supplement.assessedSources().getFirst().attemptId()).isEqualTo(first.attemptId());assertThat(plan.targetReleased()).isFalse();
        // Check the real admission query instead of using the permissive context fixture to retake early.
        assertThat(ScopedAssessmentPolicyPersistenceTest.db.bean(RuleAssessmentContextJpaRepository.class).foundationsPending(p.a.f.org,p.a.f.actor,"S-A","FOUNDATION","v1")).isTrue();
        assertThat(assessments.resume(first.attemptId()).results()).isEqualTo(first.results());
        completed(moduleB,"B");var bAttempt=assess("B",moduleB,null,false);
        for(int i=0;i<30;i++)outcomes.runBatch();
        assertThat(p.revisions.read(p.row()).steps().stream().filter(s->s.requirement().skillId().equals("B")).findFirst().orElseThrow().state()).isEqualTo(RequirementPathway.State.FULFILLED);
        // Later B evidence enables a fresh A paper; it does not replay a previously blocked score.
        assertThat(ScopedAssessmentPolicyPersistenceTest.sql.queryForObject("SELECT count(*) FROM platform.skill_knowledge_evidence WHERE organization_id=? AND learner_id=? AND skill_id='S-A'",Integer.class,p.a.f.org,p.a.f.actor)).isZero();
        var qualified=assess("S-A",moduleA,first.attemptId(),false);assertThat(qualified.results()).allMatch(GroupResult::passed);
        long end=System.nanoTime()+java.time.Duration.ofSeconds(40).toNanos();
        while(!p.revisions.read(p.row()).targetReleased()&&System.nanoTime()<end){outcomes.runBatch();Thread.sleep(200);}
        var resolved=p.revisions.read(p.row());assertThat(resolved.targetReleased()).isTrue();assertThat(resolved.steps()).hasSize(2);
        assertThat(resolved.steps()).allMatch(s->s.state()==RequirementPathway.State.FULFILLED);assertThat(resolved.dependencies()).hasSize(1);
        assertThat(ScopedAssessmentPolicyPersistenceTest.sql.queryForObject("SELECT count(*) FROM platform.skill_knowledge_evidence WHERE organization_id=? AND learner_id=? AND skill_id='B' AND source_id=?",Integer.class,p.a.f.org,p.a.f.actor,bAttempt.attemptId())).isEqualTo(1);
        assertThat(p.a.selections.targetLocked(p.a.current)).isFalse();outcomes.runBatch();
        assertThat(ScopedAssessmentPolicyPersistenceTest.sql.queryForObject("SELECT count(*) FROM platform.rule_assessment_attempt WHERE organization_id=? AND learner_id=? AND purpose='SKILL_ASSESSMENT'",Integer.class,p.a.f.org,p.a.f.actor)).isEqualTo(3);
    }
    @Test @Tag("bm04-wf05") @DisplayName("TC-WF05-F12 - All-wrong prerequisite blocks new achievement and preserves prior evidence")
    void allWrongPrerequisitePreservesEvidence() throws Exception {
        var config=sharedSkills.read(0,"","latest").active().configuration();
        var veto=new SharedSkillAssessmentService.Rule(config.prerequisite().totalCount(),config.prerequisite().requiredCorrectCount(),config.prerequisite().mandatoryCount(),true);
        SharedSkillAssessmentPolicyPersistenceTest.activate(sharedSkills,new SharedSkillAssessmentService.Configuration(config.name(),config.levels(),veto,config.secondsPerQuestion(),config.maxAttempts(),config.retakeWaitSeconds()));
        assertThat(sharedSkills.read(0,"","latest").active().configuration().prerequisite().allWrongVeto()).isTrue();
        completed(moduleA,"S-A");var first=assess("S-A",moduleA,null,true,true);
        assertThat(first.results().stream().filter(g->g.role()==GroupRole.MAIN)).allMatch(GroupResult::passed);
        assertThat(first.results().stream().filter(g->g.role()==GroupRole.PREREQUISITE)).allMatch(g->g.correctCount()==0&&!g.passed());
        for(int i=0;i<10;i++)outcomes.runBatch();
        var sql=ScopedAssessmentPolicyPersistenceTest.sql;
        assertThat(sql.queryForObject("SELECT count(*) FROM platform.skill_knowledge_evidence WHERE organization_id=? AND learner_id=?",Integer.class,p.a.f.org,p.a.f.actor)).isZero();
        assertThat(p.revisions.read(p.row()).steps()).anyMatch(g->g.requirement().skillId().equals("B"));
        completed(moduleB,"B");assess("B",moduleB,null,false);for(int i=0;i<10;i++)outcomes.runBatch();
        var passed=assess("S-A",moduleA,first.attemptId(),false);for(int i=0;i<10;i++)outcomes.runBatch();
        String before=sql.queryForObject("SELECT json_agg(e ORDER BY id)::text FROM platform.skill_knowledge_evidence e WHERE organization_id=? AND learner_id=?",String.class,p.a.f.org,p.a.f.actor);
        assertThat(before).isNotNull();
        var failed=assess("S-A",moduleA,passed.attemptId(),true,true);for(int i=0;i<10;i++)outcomes.runBatch();
        assertThat(failed.results().stream().filter(g->g.role()==GroupRole.PREREQUISITE)).allMatch(g->g.correctCount()==0&&!g.passed());
        assertThat(sql.queryForObject("SELECT json_agg(e ORDER BY id)::text FROM platform.skill_knowledge_evidence e WHERE organization_id=? AND learner_id=?",String.class,p.a.f.org,p.a.f.actor)).isEqualTo(before);
        assertThat(assessments.resume(passed.attemptId()).results()).isEqualTo(passed.results());
    }
    @Test @Tag("bm04-wf05") @DisplayName("TC-WF05-F10 - Separate module progress and results share Skill attempts and waiting limits")
    void sharedSkillRetryBudgetCannotBeBypassedThroughAnotherModule() throws Exception {
        var config=sharedSkills.read(0,"","latest").active().configuration();
        SharedSkillAssessmentPolicyPersistenceTest.activate(sharedSkills,new SharedSkillAssessmentService.Configuration(config.name(),config.levels(),config.prerequisite(),config.secondsPerQuestion(),1,3600));
        var context=new RuleAssessmentContextTest();context.setup();context.exactOption();
        completed(moduleA,"S-A");
        assertThat(ScopedAssessmentPolicyPersistenceTest.sql.queryForObject("SELECT count(*) FROM platform.learning_module_completion WHERE organization_id=? AND learner_id=? AND module_id=?",Integer.class,p.a.f.org.toString(),p.a.f.actor.toString(),moduleA2)).isZero();
        assertThat(assessments.skillHistory("S-A","FOUNDATION","v1",0,20).totalAttempts()).isZero();
        var first=assess("S-A",moduleA,null,false);completed(moduleA2,"S-A");
        // Badges use exact module history; the shared context endpoint intentionally returns the Skill's last attempt.
        assertThat(assessments.history(0,20,moduleA2,1)).isEmpty();
        assertThat(assessments.history(0,20,moduleA,1)).extracting(RuleAssessmentAttemptService.View::attemptId).containsExactly(first.attemptId());
        for(int i=0;i<30&&!p.revisions.read(p.row()).targetReleased();i++)outcomes.runBatch();
        assertThat(p.revisions.read(p.row()).targetReleased()).isTrue();
        assertThatThrownBy(()->assess("S-A",moduleA,first.attemptId(),false)).hasMessageContaining("RETAKE_LIMIT_REACHED");
        assertThatThrownBy(()->assess("S-A",moduleA2,null,false)).hasMessageContaining("RETAKE_CONTEXT_CHANGED");
        assertThatThrownBy(()->assess("S-A",moduleA2,first.attemptId(),false)).hasMessageContaining("RETAKE_LIMIT_REACHED");
        assertThat(assessments.skillHistory("S-A","FOUNDATION","v1",0,20).items()).extracting(RuleAssessmentAttemptService.AttemptSummary::attemptId).containsExactly(first.attemptId());
        SharedSkillAssessmentPolicyPersistenceTest.activate(sharedSkills,new SharedSkillAssessmentService.Configuration(config.name(),config.levels(),config.prerequisite(),config.secondsPerQuestion(),2,3600));
        assertThatThrownBy(()->assess("S-A",moduleA2,first.attemptId(),false)).hasMessageContaining("RETAKE_NOT_YET_AVAILABLE");
        assertThat(assessments.resume(first.attemptId()).results()).isEqualTo(first.results());
    }
    @Test @org.junit.jupiter.api.Tag("bm04-wf05") @DisplayName("TC-WF05-S05 - Supplementary learning is fulfilled before a fresh main assessment passes")
    void supplementaryRequirementFulfilled() throws Exception {supplementationSurvivesRetake();}
    @Test @DisplayName("WF05 regression: prior-official failure needs review without revocation")
    void priorOfficialPrerequisiteNeedsReview() throws Exception {
        var sql=ScopedAssessmentPolicyPersistenceTest.sql;UUID oldEvidence=UUID.randomUUID(),source=UUID.randomUUID();
        // Explicit historical official-evidence precondition; no assertion that this test produced its original certificate.
        sql.update("INSERT INTO platform.skill_knowledge_evidence(id,organization_id,learner_id,skill_id,knowledge_level,requirement_snapshot,source_kind,source_id,source_version,achieved_at) VALUES (?,?,?,'B','FOUNDATION','{\"skillVersion\":\"v1\"}'::jsonb,'CERTIFICATE',?,1,clock_timestamp())",oldEvidence,p.a.f.org,p.a.f.actor,source);
        String before=sql.queryForObject("SELECT row_to_json(e)::text FROM platform.skill_knowledge_evidence e WHERE id=?",String.class,oldEvidence);
        completed(moduleA,"S-A");var attempt=assess("S-A",moduleA,null,true);
        for(int i=0;i<30&&sql.queryForObject("SELECT count(*) FROM platform.skill_knowledge_review WHERE attempt_id=?",Integer.class,attempt.attemptId())==0;i++)outcomes.runBatch();
        assertThat(sql.queryForObject("SELECT state FROM platform.skill_knowledge_review WHERE attempt_id=? AND skill_id='B'",String.class,attempt.attemptId())).isEqualTo("NEED_REVIEW");
        assertThat(sql.queryForObject("SELECT row_to_json(e)::text FROM platform.skill_knowledge_evidence e WHERE id=?",String.class,oldEvidence)).isEqualTo(before);
        // Existing compatible B proof still qualifies MAIN; NEED_REVIEW is not revocation or a new business blocker.
        assertThat(sql.queryForObject("SELECT count(*) FROM platform.skill_knowledge_evidence WHERE source_id=? AND skill_id='S-A'",Integer.class,attempt.attemptId())).isEqualTo(1);
        assertThat(sql.queryForObject("SELECT count(*) FROM platform.outbox_event WHERE event_type='SKILL_KNOWLEDGE_NEED_REVIEW' AND payload->>'attemptId'=?",Integer.class,attempt.attemptId().toString())).isEqualTo(1);
    }
}
