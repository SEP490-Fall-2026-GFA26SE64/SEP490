package com.adaptlearngraph.services;

import static org.assertj.core.api.Assertions.*;
import static org.mockito.Mockito.*;
import com.adaptlearngraph.entities.domain.*;
import com.adaptlearngraph.entities.domain.AssessmentPolicyScope.*;
import com.adaptlearngraph.entities.domain.RuleAssessment.*;
import com.adaptlearngraph.repository.*;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.time.Instant;
import java.util.*;
import java.util.stream.*;
import org.junit.jupiter.api.*;

import static com.adaptlearngraph.services.ServiceUnitTestSupport.*;

@Tag("bm04-wf05")
@Tag("report5")
class RequirementPathwayPlanningServiceTest {
    @TestFactory Stream<DynamicTest> ut14(){return IntStream.range(0,6).mapToObj(i->DynamicTest.dynamicTest(id(14,i),()->{
        var main=pathwayNeed("main","v1");var prerequisite=pathwayNeed("prerequisite","v1");UUID request=UUID.randomUUID(),attempt=UUID.randomUUID(),group=UUID.randomUUID();
        var catalog=new RulePathwayCatalog.Snapshot("catalog",List.of(main,prerequisite),Map.of(main.key(),List.of(module()),prerequisite.key(),List.of(module())),Map.of());
        var parent=RequirementPathwayGenerationService.step(request,main,com.adaptlearngraph.entities.domain.RequirementPathway.Kind.REQUIRED,null,catalog,null);
        var initial=new com.adaptlearngraph.entities.domain.RequirementPathway.Plan(List.of(parent),List.of());
        var failed=List.of(new RequirementPathwayRecalculationService.FailedPrerequisite(group,prerequisite));
        if(i<3){
            var original=i==0?initial:RequirementPathwayRecalculationService.supplement(request,initial,parent,attempt,failed);
            if(i==2){var changed=List.of(new RequirementPathwayRecalculationService.FailedPrerequisite(group,pathwayNeed("prerequisite","v2")));assertThatThrownBy(()->RequirementPathwayRecalculationService.supplement(request,original,parent,attempt,changed)).hasMessage("SUPPLEMENT_SCOPE_CONFLICT");return;}
            var plan=RequirementPathwayRecalculationService.supplement(request,original,parent,attempt,failed);assertThat(plan.steps()).hasSize(2);assertThat(plan.dependencies()).hasSize(1);assertThat(plan.dependencies().getFirst().dependentStepId()).isEqualTo(parent.id());
            if(i==1)assertThat(plan).isEqualTo(original);return;
        }
        var json=new ObjectMapper().findAndRegisterModules();var rules=mock(RequirementPathwayJpaRepository.class);var admission=mock(RequirementPathwayAdmissionService.class);var revisions=mock(RequirementPathwayRevisions.class);var port=mock(RulePathwayCatalog.class);var row=mock(RequirementPathwayJpaRepository.Row.class);
        when(row.getOrganizationId()).thenReturn(UUID.randomUUID());when(row.getLearnerId()).thenReturn(UUID.randomUUID());when(row.getRequestId()).thenReturn(request);when(row.getCurrentRevision()).thenReturn(1L);
        var binding=new RequirementPathwayAdmissionService.Binding("role","Role","level","Level","job","hash");
        var input=new RequirementPathwayAdmissionService.Input(binding,null,catalog,List.of(main),List.of(main),Map.of(),null,List.of());
        when(admission.decode(row)).thenReturn(new RequirementPathwayAdmissionService.Frozen("v1",UUID.randomUUID(),1,"hash",input));
        when(port.providers(any(),isNull(),eq("level"),anyList(),anySet())).thenReturn(catalog);when(port.retainCertificates(any(),eq(catalog),eq(catalog),any())).thenReturn(catalog);
        when(revisions.encode(any())).thenAnswer(a->json.writeValueAsString(a.getArgument(0)));
        UUID prerequisiteEvidence=UUID.randomUUID(),mainEvidence=UUID.randomUUID();
        var p=RequirementPathwayGenerationService.step(request,prerequisite,com.adaptlearngraph.entities.domain.RequirementPathway.Kind.REQUIRED,null,catalog,i>=4?prerequisiteEvidence:null);
        var old=new com.adaptlearngraph.entities.domain.RequirementPathway.Plan(List.of(parent,p),List.of(new com.adaptlearngraph.entities.domain.RequirementPathway.Dependency(p.id(),parent.id(),attempt,group)));
        var proof=mock(RequirementPathwayJpaRepository.Official.class);when(proof.getEvidenceId()).thenReturn(i==5?mainEvidence:prerequisiteEvidence);when(proof.getRequirementSnapshot()).thenReturn(json.writeValueAsString(i==5?main:prerequisite));
        when(rules.official(any(),any(),anyString())).thenReturn(i==4?List.of():List.of(proof));
        var planning=new RequirementPathwayPlanningService(port,rules,admission,revisions,json);var refreshed=planning.refresh(row,old);
        var resultMain=refreshed.steps().getFirst();var resultPrerequisite=refreshed.steps().get(1);
        assertThat(resultPrerequisite.state()).isEqualTo(com.adaptlearngraph.entities.domain.RequirementPathway.State.FULFILLED);assertThat(resultPrerequisite.fulfilledEvidenceId()).isEqualTo(prerequisiteEvidence);assertThat(resultPrerequisite.options()).isEqualTo(p.options());assertThat(refreshed.dependencies()).isEqualTo(old.dependencies());
        assertThat(resultMain.state()).isEqualTo(i==5?com.adaptlearngraph.entities.domain.RequirementPathway.State.FULFILLED:parent.state());
        if(i==5)assertThat(resultMain.fulfilledEvidenceId()).isEqualTo(mainEvidence);
    }));}
}
