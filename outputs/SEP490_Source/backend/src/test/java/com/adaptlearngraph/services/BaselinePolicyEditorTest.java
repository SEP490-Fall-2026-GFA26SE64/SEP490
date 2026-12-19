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
class BaselinePolicyEditorTest {
    @TestFactory Stream<DynamicTest> ut01() {
        var cases=List.of(new CountCase(3,5,true),new CountCase(1,5,true),new CountCase(5,5,true),
            new CountCase(0,5,false),new CountCase(6,5,false),new CountCase(1,0,false),new CountCase(4,3,false));
        return IntStream.range(0,cases.size()).mapToObj(i->DynamicTest.dynamicTest(id(1,i),()->{
            var c=cases.get(i);UUID org=UUID.randomUUID();var bank=mock(AssessmentItemKnowledgeMappingJpaRepository.class);
            when(bank.availableCount(org,"A","FOUNDATION","v1")).thenReturn(5);
            when(bank.availableCount(org,"B","FOUNDATION","v1")).thenReturn(c.bankB());
            var gs=List.of(groupSpec("A"),groupSpec("B"));
            var scope=new Scope(AssessmentPolicyScope.roleKey("role"),Purpose.BASELINE,"role","Role","ALL_ROLE_LEVELS","All levels","ALL_ROLE_LEVELS",0,"a".repeat(64),gs,true,List.of(),null,List.of(new MemberLevel("level","Level",1,gs,List.of())));
            var draft=new BaselinePolicyEditor.Progress(1,false,List.of(new BaselinePolicyEditor.LevelRule(KnowledgeLevel.FOUNDATION,c.total(),null)),null,null,null,null);
            var editor=new BaselinePolicyEditor(bank,100);
            if(c.accepted())assertThat(editor.validate(org,scope,draft)).isNull();
            else assertThatThrownBy(()->editor.validate(org,scope,draft)).hasMessage("QUESTION_COUNT_OUT_OF_RANGE");
        }));
    }
}
