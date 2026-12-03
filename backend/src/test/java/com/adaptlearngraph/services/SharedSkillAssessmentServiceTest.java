package com.adaptlearngraph.services;
import static org.assertj.core.api.Assertions.*;
import static org.mockito.Mockito.*;
import com.adaptlearngraph.entities.domain.RuleAssessment.Purpose;
import com.adaptlearngraph.entities.domain.SubscriptionAccessPolicy;
import com.adaptlearngraph.repository.*;
import java.util.*;
import java.util.stream.*;
import org.junit.jupiter.api.*;
@Tag("bm04-wf05")
@Tag("report5")
class SharedSkillAssessmentServiceTest extends ServicePersistenceTestSupport {
    @TestFactory Stream<DynamicTest> ut15Skill(){return cases(15,3,i->{
        var f=new ScopedAssessmentPolicyPersistenceTest();f.setup();f.current=f.as(f.actor,SubscriptionAccessPolicy.Role.DOMAIN_EXPERT);
        when(f.catalog.scopes(f.org,Purpose.SKILL_ASSESSMENT)).thenReturn(List.of(f.skill));when(f.catalog.roleSkills(f.org,f.actor)).thenReturn(Map.of("R1",Set.of("S-A")));when(f.catalog.roleSkills(f.org,null)).thenReturn(Map.of("R1",Set.of("S-A")));
        var pool=mock(AssessmentItemKnowledgeMappingJpaRepository.PoolCounts.class);when(pool.getTotal()).thenReturn(5L);when(f.bank.poolCounts(eq(f.org),anyString(),anyString(),eq("v1"))).thenReturn(pool);
        var service=SharedSkillAssessmentPolicyPersistenceTest.shared(f,f.bank);var w=service.read(0,"","latest");
        if(i==2)SharedSkillAssessmentPolicyPersistenceTest.activate(service,SharedSkillAssessmentPolicyPersistenceTest.configuration("Current settings",3));
        var config=SharedSkillAssessmentPolicyPersistenceTest.configuration("Settings",i==1?6:3);
        var command=new SharedSkillAssessmentService.Command(UUID.randomUUID(),"SAVE_ACTIVATE",null,0,w.activationRevision(),w.capacityHash(),config);
        if(i==0){var first=service.command(command);assertThat(first.active()).isNotNull();var next=SharedSkillAssessmentPolicyPersistenceTest.activate(service,config);assertThat(next.active().id()).isNotEqualTo(first.active().id());assertThat(next.versions()).extracting(SharedSkillAssessmentService.Version::id).contains(first.active().id());}
        else assertThatThrownBy(()->service.command(command)).hasMessage(i==1?"QUESTION_COUNT_OUT_OF_RANGE":"STALE_POLICY_DRAFT");
    });}
}
