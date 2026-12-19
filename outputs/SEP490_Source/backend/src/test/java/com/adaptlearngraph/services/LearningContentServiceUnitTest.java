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
class LearningContentServiceUnitTest {
    @TestFactory Stream<DynamicTest> ut12(){return IntStream.range(0,3).mapToObj(i->DynamicTest.dynamicTest(id(12,i),()->{
        var f=new LearningContentServiceTest();f.setup();
        if(i==0)assertThat(f.service.progress("module","text",0,null,null,true,true,1).completedAt()).isNotNull();
        else assertThatThrownBy(()->f.service.progress("module","text",0,null,null,false,true,i==2?2:1)).hasMessage(i==2?"Learning version changed. Reload the lesson.":"Meet the lesson requirements before marking it completed");
    }));}
}
