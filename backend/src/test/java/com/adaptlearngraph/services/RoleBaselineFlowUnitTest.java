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
class RoleBaselineFlowUnitTest {
    @TestFactory Stream<DynamicTest> ut05(){return IntStream.range(0,3).mapToObj(i->DynamicTest.dynamicTest(id(5,i),()->{
        var f=new RoleBaselineFlowTest();f.setup();
        if(i==0)assertThat(f.flow.roles("  ROLE-A  ")).containsExactly(f.role);
        if(i==1)assertThat(f.flow.roles("no-matching-role")).isEmpty();
        if(i==2)assertThatThrownBy(()->f.flow.roles("x".repeat(101))).hasMessage("INVALID_REQUEST");
    }));}
    @TestFactory Stream<DynamicTest> ut06(){return IntStream.range(0,3).mapToObj(i->DynamicTest.dynamicTest(id(6,i),()->{
        var f=new RoleBaselineFlowTest();f.setup();String role=i==1?"missing":"role-b";
        if(i==0){var target=f.catalog.roles(f.actor.organizationId()).get(1);var selected=new RoleBaselineFlow.Selection(UUID.randomUUID(),target,2,Instant.EPOCH,true,"level-role-b");
            when(f.store.select(eq(f.actor),eq(target),eq("level-role-b"),eq("key"),anyString())).thenReturn(selected);
            assertThat(f.flow.choose(role,"level-role-b",f.selected.selectionId(),"key")).isEqualTo(selected);
        }else{when(f.store.assessmentActive(f.actor)).thenReturn(i==2);
            assertThatThrownBy(()->f.flow.choose(role,"level-role-b",f.selected.selectionId(),"key")).hasMessage(i==1?"ROLE_NOT_AVAILABLE":"ASSESSMENT_IN_PROGRESS");
            verify(f.store,never()).select(any(),any(),any(),anyString(),anyString());}
    }));}
    @TestFactory Stream<DynamicTest> ut07(){return IntStream.range(0,3).mapToObj(i->DynamicTest.dynamicTest(id(7,i),()->{
        var role=timingRole();var placement=new RoleBaselineFlow.Placement(i==1?"other":"role",i==1?"OTHER":"ROLE","Role",i==2?"Senior":"Junior");
        if(i==2)assertThatThrownBy(()->RoleBaselineFlow.pathwayDuration(role,"target",placement)).hasMessage("TARGET_LEVEL_NOT_HIGHER");
        else assertThat(RoleBaselineFlow.pathwayDuration(role,"target",placement)).isEqualTo(i==0?6:12);
    }));}
}
