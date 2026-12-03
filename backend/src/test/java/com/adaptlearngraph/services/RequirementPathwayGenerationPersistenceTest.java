package com.adaptlearngraph.services;
import static org.assertj.core.api.Assertions.*;
import static org.mockito.Mockito.*;
import com.adaptlearngraph.repository.*;
import java.time.*;
import java.util.*;
import java.util.stream.*;
import org.junit.jupiter.api.*;
import org.springframework.transaction.support.TransactionTemplate;
@Tag("bm04-wf05")
@Tag("report5")
class RequirementPathwayGenerationPersistenceTest extends ServicePersistenceTestSupport {
    @TestFactory Stream<DynamicTest> ut09Worker(){return IntStream.range(3,6).mapToObj(i->DynamicTest.dynamicTest(ServiceUnitTestSupport.id(9,i),()->{
        var p=pathway();p.confirm();String frozen=p.row().getFrozenInput();
        assertThat(p.row().getGenerationStatus()).isEqualTo("PENDING");
        if(i==3){for(int n=0;n<100 && p.row().getCurrentRevision()==null;n++)p.generation.runOne();assertThat(p.row().getGenerationStatus()).isEqualTo("SUCCEEDED");assertThat(p.row().getReviewStatus()).isEqualTo("AWAITING_EXPERT_REVIEW");return;}
        var failing=spy(p.revisions);doThrow(new IllegalStateException("Controlled generation failure")).when(failing).publish(any(),any(),any(),eq("INITIAL"),isNull(),isNull(),anyString(),isNull());
        var db=ScopedAssessmentPolicyPersistenceTest.db;var worker=new RequirementPathwayGenerationService(p.data,p.rules,p.admission,failing,p.a.selections,db.bean(RuleAssessmentAttemptJpaRepository.class),new TransactionTemplate(db.transactionManager()),new RequirementPathwayGenerationService.Settings(Duration.ofSeconds(10),3,Duration.ofMillis(1)));
        for(int n=0;n<100 && !p.row().getGenerationStatus().equals("FAILED_RETRYABLE");n++){try{worker.runOne();}catch(IllegalStateException failure){assertThat(failure).hasMessage("Controlled generation failure");}}
        assertThat(p.row().getGenerationStatus()).isEqualTo("FAILED_RETRYABLE");assertThat(p.row().getCurrentRevision()).isNull();
        var history=ScopedAssessmentPolicyPersistenceTest.sql.queryForList("SELECT run_id FROM platform.initial_pathway_run WHERE request_id=?",UUID.class,p.request);assertThat(history).isNotEmpty();
        if(i==5){p.admission.retry(p.request,UUID.randomUUID().toString());assertThat(p.row().getGenerationStatus()).isEqualTo("PENDING");assertThat(p.row().getFrozenInput()).isEqualTo(frozen);assertThat(ScopedAssessmentPolicyPersistenceTest.sql.queryForList("SELECT run_id FROM platform.initial_pathway_run WHERE request_id=?",UUID.class,p.request)).containsExactlyElementsOf(history);}
    }));}
}
