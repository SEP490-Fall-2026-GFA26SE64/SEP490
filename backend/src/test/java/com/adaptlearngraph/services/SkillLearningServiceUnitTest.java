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
class SkillLearningServiceUnitTest {
    @TestFactory Stream<DynamicTest> ut13(){return IntStream.range(0,3).mapToObj(i->DynamicTest.dynamicTest(id(13,i),()->{
        var f=new SkillLearningServiceTest();f.setup();
        if(i==0)f.finalLessonEvidenceUsesRealCompletionTimeAndNotRequestTime();
        else if(i==1)f.partialProgressCannotCreateEvidence();
        else {
            var revision=mock(com.adaptlearngraph.entities.domain.ModuleAuthoring.Revision.class);
            var payload=mock(com.adaptlearngraph.entities.domain.ModuleAuthoring.Package.class);
            var content=mock(com.adaptlearngraph.entities.domain.ModuleAuthoring.Content.class);
            when(revision.payload()).thenReturn(payload);when(payload.teachings()).thenReturn(List.of(mock(com.adaptlearngraph.entities.domain.ModuleAuthoring.Teaching.class)));
            when(payload.content()).thenReturn(content);when(content.lessons()).thenReturn(List.of());
            SkillLearningService.recordCompletion(f.actor,"module",revision,f.learning);
            verify(f.learning,never()).complete(anyString(),anyString(),any());
        }
    }));}
}
