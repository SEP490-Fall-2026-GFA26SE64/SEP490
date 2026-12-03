package com.adaptlearngraph.services;

import static org.assertj.core.api.Assertions.*;
import static org.mockito.Mockito.*;
import com.adaptlearngraph.entities.domain.KnowledgeLevel;
import com.adaptlearngraph.entities.RuleAssessmentAttemptEntity;
import com.adaptlearngraph.entities.domain.ModuleAuthoring;
import com.adaptlearngraph.entities.domain.RequirementPathway.*;
import com.adaptlearngraph.repository.*;
import com.adaptlearngraph.repository.InitialPathwayPorts.*;
import com.fasterxml.jackson.databind.node.ObjectNode;
import java.util.*;
import java.time.Instant;
import org.junit.jupiter.api.*;

/** Real PG admission, revision projection and Expert approval; controlled catalog and evidence ports. */
class RequirementPathwayLevelOrderPersistenceTest {
    @BeforeAll static void start(){ScopedAssessmentPolicyPersistenceTest.start();}
    @AfterAll static void stop(){ScopedAssessmentPolicyPersistenceTest.stop();}

    @Test void baselineFailuresPersistApprovedDependenciesAndGuardLearningAndAssessment() throws Exception {
        var p=new RequirementPathwayPersistenceTest();p.setup();var f=p.a.f;
        var db=ScopedAssessmentPolicyPersistenceTest.db;var sql=ScopedAssessmentPolicyPersistenceTest.sql;
        // Seed a separate immutable three-level Baseline fixture; never rewrite a finalized paper.
        UUID original=sql.queryForObject("SELECT id FROM platform.rule_assessment_attempt WHERE organization_id=? AND learner_id=?",UUID.class,f.org,f.actor);
        UUID attempt=UUID.randomUUID();
        var requirements=new ArrayList<Requirement>();var options=new HashMap<String,List<Option>>();
        var definitions=f.json.createArrayNode();
        var attempts=db.bean(RuleAssessmentAttemptJpaRepository.class);
        for(var level:KnowledgeLevel.values()) {
            var need=new Requirement("S-A","Skill A",level,"v1",List.of("OUT-1"),Provision.MODULE_ONLY);
            requirements.add(need);options.put(need.key(),List.of(new Option("module-"+level+"-"+f.org,1,"content-v1",level.name(),List.of("OUT-1"),"v1")));
            definitions.add(f.json.valueToTree(Map.of("requirement",new com.adaptlearngraph.entities.domain.RuleAssessment.Requirement("S-A",level,List.of("OUT-1")),
                    "skillVersion","v1","skillName","Skill A")));
        }
        var role=new RoleBaselineFlow.Role("R1","R1","Role R1","Scope","J1","Job","v1","a".repeat(64),
                List.of(new RoleBaselineFlow.Level("L1","L1","Senior",1,"Context","All",
                        List.of(new RoleBaselineFlow.Skill("S-A","S-A","Skill A",List.of("ADVANCED"),true)),"3 months")),"role-v1");
        p.a.roles=List.of(role);
        var frozen=(ObjectNode)f.json.readTree(sql.queryForObject("SELECT context_snapshot::text FROM platform.rule_assessment_attempt WHERE id=?",String.class,original));
        ((ObjectNode)frozen.path("context")).set("requirements",definitions);
        ((ObjectNode)frozen.path("context")).put("catalogFingerprint",role.fingerprint());
        frozen.put("groupCount",3);frozen.put("itemCount",6);
        var policy=sql.queryForMap("SELECT policy_id,policy_hash FROM platform.rule_assessment_attempt WHERE id=?",original);
        var now=Instant.now();
        attempts.insert(new RuleAssessmentAttemptEntity(attempt,f.org,f.actor,"BASELINE","three-level-"+attempt,p.a.selection.selectionId(),
                p.a.selection.revision(),(UUID)policy.get("policy_id"),(String)policy.get("policy_hash"),f.json.writeValueAsString(frozen),now,now.plusSeconds(180),null));
        for(var level:KnowledgeLevel.values()) {
            var group=UUID.randomUUID();
            attempts.freezeGroup(attempt,group,f.org,f.actor,"S-A",level.name(),"[\"OUT-1\"]","TARGET",2,2,false,false,null);
            attempts.result(f.org,f.actor,attempt,group,0,2,true,false,false,"[\"CORRECT_COUNT_BELOW_RULE\"]");
        }
        assertThat(attempts.finish(f.org,f.actor,attempt,1)).isEqualTo(1);
        p.snapshot=new RulePathwayCatalog.Snapshot("three-levels",requirements,options,Map.of());
        p.generated();var row=p.row();var plan=p.revisions.read(row);
        assertThat(plan.steps()).hasSize(3);assertThat(plan.dependencies()).hasSize(2);
        assertThat(plan.steps()).extracting(step->step.requirement().knowledgeLevel())
                .containsExactly(KnowledgeLevel.FOUNDATION,KnowledgeLevel.INTERMEDIATE,KnowledgeLevel.ADVANCED);
        assertThat(p.admission.decode(row).input().baseline().groupIds()).hasSize(3);
        assertThat(sql.queryForObject("SELECT count(*) FROM platform.pathway_requirement_dependency WHERE request_id=? AND revision=?",Integer.class,p.request,row.getCurrentRevision())).isEqualTo(2);
        p.expert();assertThat(p.review.detail(p.request).validation().valid()).isTrue();
        assertThat(p.review.detail(p.request).reorderableStepIds()).isEmpty();
        var validation=new RequirementPathwayValidationService(p.admission,p.revisions,p.rules,p.catalog);
        assertThat(validation.check(row,new Plan(plan.steps(),List.of())).issues()).extracting(RequirementPathwayValidationService.Issue::reason)
                .contains("INITIAL_LEVEL_DEPENDENCY_MISSING");
        var altered=new ArrayList<>(plan.dependencies());var edge=altered.getFirst();
        altered.set(0,new Dependency(edge.prerequisiteStepId(),edge.dependentStepId(),edge.attemptId(),UUID.randomUUID()));
        assertThat(validation.check(row,new Plan(plan.steps(),altered)).issues()).extracting(RequirementPathwayValidationService.Issue::reason)
                .contains("INITIAL_LEVEL_DEPENDENCY_MISSING","ASSESSED_SUPPLEMENT_SOURCE_INVALID");
        p.review.approve(p.request,UUID.randomUUID().toString(),p.expected());
        p.actor=new Actor(f.org,f.actor,Role.EMPLOYEE);
        var modules=mock(ModuleAuthoringPort.class);var evidence=mock(RuleAssessmentContextJpaRepository.class);
        var access=new RequirementPathwayAccess(()->p.actor,p.a.selections,p.rules,p.revisions,p.admission,p.assignments,p.data,p.catalog,modules,f.json).assessmentEvidence(evidence);
        var steps=new EnumMap<KnowledgeLevel,Step>(KnowledgeLevel.class);
        for(var step:plan.steps()) {
            steps.put(step.requirement().knowledgeLevel(),step);
            var option=step.options().getFirst();when(modules.lock(f.org.toString(),option.moduleId())).thenReturn(Optional.of(document(f,step)));
        }
        var foundation=steps.get(KnowledgeLevel.FOUNDATION);var intermediate=steps.get(KnowledgeLevel.INTERMEDIATE);var advanced=steps.get(KnowledgeLevel.ADVANCED);
        assertThat(access.permits(foundation.options().getFirst().moduleId(),1)).isTrue();
        for(var step:List.of(intermediate,advanced)) {
            assertThat(access.permits(step.options().getFirst().moduleId(),1)).isFalse();
            assertThatThrownBy(()->access.requireAssessment(step.id())).hasMessageContaining("REQUIRED_SUPPLEMENT_NOT_READY");
        }
        var view=new RequirementPathwayView(()->p.actor,p.rules,p.revisions,p.admission,access).own(p.request);
        assertThat(view.steps().stream().filter(step->step.requirement().knowledgeLevel()!=KnowledgeLevel.FOUNDATION))
                .allSatisfy(step->{assertThat(step.learningLocked()).isTrue();assertThat(step.assessmentLocked()).isTrue();});
        // Drive the existing trusted evidence port to check each gate independently of the outcome worker.
        when(evidence.assessed(f.org,f.actor,"S-A","FOUNDATION","v1")).thenReturn(Optional.of(true));
        assertThat(access.permits(intermediate.options().getFirst().moduleId(),1)).isTrue();access.requireAssessment(intermediate.id());
        assertThatThrownBy(()->access.requireAssessment(advanced.id())).hasMessageContaining("REQUIRED_SUPPLEMENT_NOT_READY");
        when(evidence.assessed(f.org,f.actor,"S-A","INTERMEDIATE","v1")).thenReturn(Optional.of(true));
        assertThat(access.permits(advanced.options().getFirst().moduleId(),1)).isTrue();access.requireAssessment(advanced.id());
    }
    private static ModuleAuthoring.Document document(ScopedAssessmentPolicyPersistenceTest f,Step step) {
        var option=step.options().getFirst();String now="2026-12-03T00:00:00Z";
        var metadata=new ModuleAuthoring.Metadata(option.moduleId(),"v1","ACTIVE","APPROVED",f.otherActor.toString(),now);
        var content=new ModuleAuthoring.Content(option.moduleId()+"-content",option.title(),"Lesson","text/markdown",option.contentVersion(),List.of(),f.otherActor.toString(),now);
        var payload=new ModuleAuthoring.Package(metadata,option.title(),"LESSON_AND_PRACTICE","content/module","text/markdown",option.contentVersion(),60,
                List.of(new ModuleAuthoring.Teaching(metadata,"S-A","Skill A")),content,step.requirement().knowledgeLevel(),List.of("OUT-1"),"v1");
        var revision=new ModuleAuthoring.Revision(1,"RELEASED",payload,f.otherActor.toString(),now,f.otherActor.toString(),now,null);
        return new ModuleAuthoring.Document(option.moduleId(),f.org.toString(),List.of(),f.otherActor.toString(),now,1,true,false,1,List.of(revision),List.of());
    }
}
