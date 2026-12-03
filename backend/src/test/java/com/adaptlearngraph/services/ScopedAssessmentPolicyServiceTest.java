package com.adaptlearngraph.services;
import static org.assertj.core.api.Assertions.*;
import static org.mockito.Mockito.*;
import com.adaptlearngraph.entities.domain.*;
import com.adaptlearngraph.entities.domain.RuleAssessment.*;
import java.util.*;
import java.util.stream.*;
import org.junit.jupiter.api.*;
@Tag("bm04-wf05")
@Tag("report5")
class ScopedAssessmentPolicyServiceTest extends ServicePersistenceTestSupport {
    @TestFactory Stream<DynamicTest> ut15Baseline(){return IntStream.range(3,6).mapToObj(i->DynamicTest.dynamicTest(ServiceUnitTestSupport.id(15,i),()->{
        var f=new ScopedAssessmentPolicyPersistenceTest();f.setup();var first=f.publish(f.baseline,f.save(f.baseline,f.draft(f.baseline)));
        var draft=f.service.create(Purpose.BASELINE,f.baseline.key(),new ScopedAssessmentPolicyService.Create(UUID.randomUUID(),first.activationRevision()));
        if(i==4)draft=f.service.saveEditor(Purpose.BASELINE,f.baseline.key(),new ScopedAssessmentPolicyService.SaveEditor(UUID.randomUUID(),draft.draft().id(),draft.draft().revision(),f.baseline.catalogHash(),new BaselinePolicyEditor.Progress(1,false,List.of(new BaselinePolicyEditor.LevelRule(KnowledgeLevel.FOUNDATION,null,null)),null,null,null)));
        if(i!=4){when(f.bank.availableCount(any(),anyString(),anyString(),anyString())).thenReturn(3);draft=f.service.save(Purpose.BASELINE,f.baseline.key(),new ScopedAssessmentPolicyService.Save(UUID.randomUUID(),draft.draft().id(),draft.draft().revision(),f.baseline.catalogHash(),new Policy(null,0,3,List.of(new GroupRule("S-A",KnowledgeLevel.FOUNDATION,3,2,false,false)),new BaselineTiming(30))));}
        var ready=draft;if(i==5)when(f.bank.availableCount(any(),anyString(),anyString(),anyString())).thenReturn(2);
        if(i==3){var active=f.publish(f.baseline,ready);assertThat(active.active().id()).isNotEqualTo(first.active().id());assertThat(active.draft()).isNull();assertThat(active.totalVersions()).isEqualTo(2);}
        else {var failure=catchThrowable(()->f.publish(f.baseline,ready));var after=f.service.read(Purpose.BASELINE,f.baseline.key(),0,20);assertThat(after.active().id()).isEqualTo(first.active().id());assertThat(after.draft().id()).isEqualTo(ready.draft().id());assertThat(after.totalVersions()).isEqualTo(1);assertThat(failure).hasMessage(i==4?"POLICY_CONFIGURATION_REQUIRED":"QUESTION_COUNT_OUT_OF_RANGE");}
    }));}
}
