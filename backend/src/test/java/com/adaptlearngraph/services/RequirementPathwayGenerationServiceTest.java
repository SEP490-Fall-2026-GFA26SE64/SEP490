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
class RequirementPathwayGenerationServiceTest {
    @TestFactory Stream<DynamicTest> ut09Plan(){return IntStream.range(0,3).mapToObj(i->DynamicTest.dynamicTest(id(9,i),()->{
        var need=pathwayNeed("main","v1");var extra=pathwayNeed("extra","v1");
        var catalog=new RulePathwayCatalog.Snapshot("catalog",List.of(need,extra),i==1?Map.of():Map.of(need.key(),List.of(module())),Map.of());
        var input=new RequirementPathwayAdmissionService.Input(null,null,catalog,List.of(need),List.of(need),Map.of(),null,i==2?List.of(new RequirementPathwayAdmissionService.Carried(UUID.randomUUID(),extra,"Retained requirement")):List.of());
        var plan=RequirementPathwayGenerationService.initialPlan(UUID.randomUUID(),input);
        assertThat(plan.steps()).hasSize(1);var step=plan.steps().getFirst();assertThat(step.requirement()).isEqualTo(need);
        assertThat(step.state()).isEqualTo(i==1?com.adaptlearngraph.entities.domain.RequirementPathway.State.NEEDS_EXPERT_ACTION:com.adaptlearngraph.entities.domain.RequirementPathway.State.NEEDS_SUPPLEMENTATION);
        assertThat(step.options()).hasSize(i==1?0:1);
    }));}
}
