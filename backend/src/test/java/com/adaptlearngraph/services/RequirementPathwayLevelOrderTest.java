package com.adaptlearngraph.services;

import static org.assertj.core.api.Assertions.*;
import com.adaptlearngraph.entities.domain.KnowledgeLevel;
import com.adaptlearngraph.entities.domain.RequirementPathway.*;
import com.adaptlearngraph.repository.RulePathwayCatalog;
import java.util.*;
import org.junit.jupiter.api.Test;

class RequirementPathwayLevelOrderTest {
    private final UUID request=UUID.randomUUID();
    private final UUID attempt=UUID.randomUUID();
    private Requirement need(String skill,KnowledgeLevel level) {
        return new Requirement(skill,skill,level,"v1",List.of(),Provision.MODULE_ONLY);
    }
    private RequirementPathwayAdmissionService.Input input(List<Requirement> required) {
        var options=new HashMap<String,List<Option>>();var passed=new HashMap<String,Boolean>();var groups=new HashMap<String,UUID>();
        for(var need:required) {
            options.put(need.key(),List.of(new Option(need.key(),1,"content-v1",need.key(),List.of(),"v1")));
            passed.put(need.key(),false);groups.put(need.key(),UUID.randomUUID());
        }
        return new RequirementPathwayAdmissionService.Input(null,null,new RulePathwayCatalog.Snapshot("catalog",required,options,Map.of()),
                required,required,Map.of(),new RequirementPathwayAdmissionService.Baseline(attempt,UUID.randomUUID(),"hash","now",passed,groups),List.of());
    }
    private Step at(Plan plan,KnowledgeLevel level) {
        return plan.steps().stream().filter(step->step.requirement().knowledgeLevel()==level).findFirst().orElseThrow();
    }
    @Test void threeFailedLevelsChainEvenWhenInputIsNotSorted() {
        var input=input(List.of(need("A",KnowledgeLevel.ADVANCED),need("A",KnowledgeLevel.FOUNDATION),need("A",KnowledgeLevel.INTERMEDIATE)));
        var plan=RequirementPathwayGenerationService.initialPlan(request,input);
        var f=at(plan,KnowledgeLevel.FOUNDATION);var i=at(plan,KnowledgeLevel.INTERMEDIATE);var a=at(plan,KnowledgeLevel.ADVANCED);
        assertThat(plan.steps()).hasSize(3);assertThat(plan.dependencies()).hasSize(2);
        assertThat(plan.steps()).containsExactly(f,i,a);
        assertThat(plan.unmetPrerequisites(f.id())).isEmpty();
        assertThat(plan.unmetPrerequisites(i.id())).containsExactly(f);
        assertThat(plan.unmetPrerequisites(a.id())).containsExactly(i);
        assertThat(plan.dependencies()).allSatisfy(edge->{
            assertThat(edge.attemptId()).isEqualTo(attempt);
            var lower=plan.steps().stream().filter(step->step.id().equals(edge.prerequisiteStepId())).findFirst().orElseThrow();
            assertThat(edge.groupId()).isEqualTo(input.baseline().groupIds().get(lower.requirement().key()));
        });
    }
    @Test void onlyMissingLevelsAreChained() {
        for(var levels:List.of(List.of(KnowledgeLevel.INTERMEDIATE,KnowledgeLevel.ADVANCED),
                List.of(KnowledgeLevel.FOUNDATION,KnowledgeLevel.ADVANCED))) {
            var plan=RequirementPathwayGenerationService.initialPlan(request,input(levels.stream().map(level->need("A",level)).toList()));
            assertThat(plan.steps()).hasSize(2);assertThat(plan.dependencies()).hasSize(1);
            assertThat(plan.unmetPrerequisites(at(plan,KnowledgeLevel.ADVANCED).id())).containsExactly(at(plan,levels.getFirst()));
        }
        var single=RequirementPathwayGenerationService.initialPlan(request,input(List.of(need("A",KnowledgeLevel.ADVANCED))));
        assertThat(single.dependencies()).isEmpty();
        assertThat(RequirementPathwayGenerationService.initialPlan(request,input(List.of())).steps()).isEmpty();
    }
    @Test void differentSkillsAndParallelWorkDoNotGateEachOther() {
        var base=input(List.of(need("A",KnowledgeLevel.FOUNDATION),need("B",KnowledgeLevel.ADVANCED)));
        var parallel=need("A",KnowledgeLevel.ADVANCED);
        var options=new HashMap<>(base.catalog().options());options.put(parallel.key(),List.of(new Option("parallel",1,"v1","Parallel",List.of(),"v1")));
        var catalog=new RulePathwayCatalog.Snapshot("catalog",List.of(base.required().get(0),base.required().get(1),parallel),options,Map.of());
        var input=new RequirementPathwayAdmissionService.Input(null,null,catalog,base.target(),base.required(),Map.of(),base.baseline(),
                List.of(new RequirementPathwayAdmissionService.Carried(UUID.randomUUID(),parallel,"Historical gap")));
        var plan=RequirementPathwayGenerationService.initialPlan(request,input);
        assertThat(plan.steps()).hasSize(3);assertThat(plan.dependencies()).isEmpty();
    }
    @Test void missingBaselineProvenanceDoesNotCreateInventedAssessmentIds() {
        var base=input(List.of(need("A",KnowledgeLevel.FOUNDATION),need("A",KnowledgeLevel.ADVANCED)));
        var input=new RequirementPathwayAdmissionService.Input(null,null,base.catalog(),base.target(),base.required(),Map.of(),null,List.of());
        assertThatThrownBy(()->RequirementPathwayGenerationService.initialPlan(request,input)).hasMessageContaining("BASELINE_DEPENDENCY_SOURCE_REQUIRED");
    }
    @Test void resolvingLowerStepReleasesItsDependent() {
        var plan=RequirementPathwayGenerationService.initialPlan(request,input(List.of(need("A",KnowledgeLevel.FOUNDATION),need("A",KnowledgeLevel.INTERMEDIATE))));
        var f=at(plan,KnowledgeLevel.FOUNDATION);var i=at(plan,KnowledgeLevel.INTERMEDIATE);
        var fulfilled=new Step(f.id(),f.requirement(),f.kind(),null,State.FULFILLED,"OFFICIAL_EVIDENCE_ACCEPTED",UUID.randomUUID(),f.options(),null);
        var next=new Plan(List.of(fulfilled,i),plan.dependencies());
        assertThat(next.unmetPrerequisites(i.id())).isEmpty();
    }
    @Test void recalculationKeepsInitialEdgesAndDoesNotDuplicateThemOnReplay() {
        var plan=RequirementPathwayGenerationService.initialPlan(request,input(List.of(need("A",KnowledgeLevel.FOUNDATION),need("A",KnowledgeLevel.INTERMEDIATE),need("A",KnowledgeLevel.ADVANCED))));
        var main=at(plan,KnowledgeLevel.ADVANCED);var skillAttempt=UUID.randomUUID();
        var failures=List.of(new RequirementPathwayRecalculationService.FailedPrerequisite(UUID.randomUUID(),at(plan,KnowledgeLevel.FOUNDATION).requirement()),
                new RequirementPathwayRecalculationService.FailedPrerequisite(UUID.randomUUID(),at(plan,KnowledgeLevel.INTERMEDIATE).requirement()));
        var next=RequirementPathwayRecalculationService.supplement(request,plan,main,skillAttempt,failures);
        assertThat(next.dependencies()).containsAll(plan.dependencies());assertThat(next.steps()).hasSize(3);
        assertThat(next.dependencies()).hasSize(3);
        assertThat(RequirementPathwayRecalculationService.supplement(request,next,main,skillAttempt,failures)).isEqualTo(next);
    }
}
