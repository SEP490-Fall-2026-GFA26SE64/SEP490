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
class RuleAssessmentTest {
    @TestFactory Stream<DynamicTest> ut16(){return IntStream.range(0,3).mapToObj(i->DynamicTest.dynamicTest(id(16,i),()->{
        var bank=i==0?List.of(question(true),question(false),question(false)):i==1?List.of(question(false),question(false),question(false)):List.of(question(true),question(false));
        var rule=new GroupRule("skill",KnowledgeLevel.FOUNDATION,3,2,true,false,1);
        if(i==0){var selected=RuleAssessment.select(req(),GroupRole.MAIN,rule,bank,new Random(0));assertThat(selected.items()).hasSize(3);assertThat(selected.items().stream().filter(Candidate::mandatory).count()).isEqualTo(1);}
        else assertThatThrownBy(()->RuleAssessment.select(req(),GroupRole.MAIN,rule,bank,new Random(0))).hasMessage(i==1?"Insufficient mandatory bank":"Insufficient ordinary bank");
    }));}
    @TestFactory Stream<DynamicTest> ut17(){return IntStream.range(0,3).mapToObj(i->DynamicTest.dynamicTest(id(17,i),()->{
        var mandatory=question(true);var ordinary1=question(false);var ordinary2=question(false);
        var group=new Group(UUID.randomUUID(),req(),GroupRole.MAIN,new GroupRule("skill",KnowledgeLevel.FOUNDATION,3,2,true,false,1),List.of(mandatory,ordinary1,ordinary2));
        var paper=new Paper(Purpose.SKILL_ASSESSMENT,List.of(group),Instant.EPOCH,Instant.EPOCH.plusSeconds(60));
        var answers=new HashMap<UUID,String>();answers.put(mandatory.itemVersionId(),i==1?"B":"A");answers.put(ordinary1.itemVersionId(),i==2?"B":"A");answers.put(ordinary2.itemVersionId(),i==1?"A":"B");
        var result=RuleAssessment.score(paper,answers).getFirst();assertThat(result.passed()).isEqualTo(i==0);assertThat(result.correctCount()).isEqualTo(i==2?1:2);
        assertThat(result.mandatorySatisfied()).isEqualTo(i!=1);if(i==1)assertThat(result.reasons()).contains("MANDATORY_NOT_SATISFIED");
    }));}
}
