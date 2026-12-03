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
class RiasecAiClientTest {
    @TestFactory Stream<DynamicTest> ut20(){return IntStream.range(0,3).mapToObj(i->DynamicTest.dynamicTest(id(20,i),()->{
        var json=new ObjectMapper();var scores=Map.of("R",20,"I",20,"A",20,"S",20,"E",20,"C",20);
        var position=new RiasecCatalog.Position("job","JOB","Job","Description",scores);
        var root=json.readTree("{\"recommendations\":[{\"id\":\""+(i==1?"unknown":"job")+"\",\"rank\":1,\"dimensions\":[\"I\",\""+(i==2?"I":"C")+"\"],\"explanation\":\"Your Investigative and Conventional interests align with this position while the Social emphasis differs.\"}]}");
        if(i==0){var result=RiasecAiClient.validateGrounded(root,List.of(position),scores);assertThat(result).hasSize(1);assertThat(result.getFirst().get("position")).isEqualTo(position);assertThat(result.getFirst().get("comparisons")).isNotNull();}
        else assertThatThrownBy(()->RiasecAiClient.validateGrounded(root,List.of(position),scores)).hasMessage(i==1?"AI_INVALID_POSITION":"AI_UNGROUNDED_SCORES");
    }));}
}
