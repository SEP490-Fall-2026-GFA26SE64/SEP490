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
class RiasecServiceTest {
    @TestFactory Stream<DynamicTest> ut18(){return IntStream.range(0,3).mapToObj(i->DynamicTest.dynamicTest(id(18,i),()->{
        var answers=new LinkedHashMap<String,Integer>();for(String d:RiasecRules.DIMENSIONS)for(int n=1;n<=10;n++)answers.put(d+"%02d".formatted(n),2);
        if(i==1)answers.remove("C10");var f=new RiasecFixture(answers);
        if(i==2)when(f.store.results(f.owner)).thenReturn(List.of(f.result(f.draft,"SUCCEEDED")));
        if(i==1){assertThatThrownBy(()->f.service.submit(f.edit(4,Map.of()))).hasMessage("INCOMPLETE_ANSWERS");verify(f.store,never()).submit(any(),any(),any(),any());}
        else {assertThat(f.service.submit(f.edit(4,Map.of()))).isEqualTo(f.draft);
            if(i==0)verify(f.store).submit(f.owner,f.draft,answers,Map.of("R",20,"I",20,"A",20,"S",20,"E",20,"C",20));
            else verify(f.store,never()).submit(any(),any(),any(),any());}
    }));}
    @TestFactory Stream<DynamicTest> ut19(){return IntStream.range(0,3).mapToObj(i->DynamicTest.dynamicTest(id(19,i),()->{
        var f=new RiasecFixture(Map.of());var answers=Map.of("R01",i==1?5:3);
        if(i==0){var saved=new RiasecStore.Workspace(f.draft,answers,5,f.editor);when(f.store.read(f.owner)).thenReturn(saved);assertThat(f.service.save(f.edit(4,answers))).isEqualTo(saved);verify(f.store).save(f.owner,answers);}
        else {assertThatThrownBy(()->f.service.save(f.edit(i==2?3:4,answers))).hasMessage(i==1?"INVALID_ANSWERS":"DRAFT_CHANGED");verify(f.store,never()).save(any(),any());}
    }));}
    @TestFactory Stream<DynamicTest> ut21(){return IntStream.range(0,3).mapToObj(i->DynamicTest.dynamicTest(id(21,i),()->{
        var f=new RiasecFixture(Map.of());var result=f.result(f.draft,i==1?"SUCCEEDED":"FAILED");
        when(f.store.results(f.owner)).thenReturn(i==2?List.of(f.result(UUID.randomUUID(),"FAILED"),result):List.of(result));
        if(i==0){f.service.retry(f.draft);verify(f.store).retry(f.owner,f.draft);}
        else {assertThatThrownBy(()->f.service.retry(f.draft)).hasMessage("NOT_RETRYABLE");verify(f.store,never()).retry(any(),any());}
    }));}
}
