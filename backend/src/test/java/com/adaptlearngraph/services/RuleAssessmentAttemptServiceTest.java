package com.adaptlearngraph.services;

import static org.assertj.core.api.Assertions.*;
import static org.mockito.Mockito.*;
import com.adaptlearngraph.entities.domain.*;
import com.adaptlearngraph.entities.domain.RuleAssessment.*;
import com.adaptlearngraph.repository.*;
import com.adaptlearngraph.repository.InitialPathwayPorts.Actor;
import com.adaptlearngraph.repository.InitialPathwayPorts.Role;
import jakarta.persistence.EntityManager;
import java.time.*;
import java.util.*;
import java.util.stream.*;
import org.junit.jupiter.api.*;
import org.springframework.transaction.support.TransactionTemplate;

import static com.adaptlearngraph.services.ServiceUnitTestSupport.*;

@Tag("bm04-wf05")
@Tag("report5")
class RuleAssessmentAttemptServiceTest extends ServicePersistenceTestSupport {
    @TestFactory Stream<DynamicTest> ut02(){return cases(2,7,i->{
        var a=attempt();var sql=ScopedAssessmentPolicyPersistenceTest.sql;
        if(i==0 || i==1){configure(a,6,60,60,3);addQuestions(a,4);UUID key=UUID.randomUUID();var first=a.service.start(a.command,key);
            assertThat(first.state()).isEqualTo("IN_PROGRESS");assertThat(first.questions()).hasSize(6);assertThat(Duration.between(first.startedAt(),first.deadlineAt()).getSeconds()).isEqualTo(360);
            if(i==1){clearInvocations(a.contexts,a.f.catalog);assertThat(a.service.start(a.command,key)).isEqualTo(first);verifyNoInteractions(a.contexts,a.f.catalog);}
            assertThat(count("rule_assessment_attempt","organization_id",a.f.org)).isEqualTo(1);return;
        }
        if(i==2){sql.update("DELETE FROM platform.assessment_rule_scoped_activation WHERE organization_id=?",a.f.org);
            assertThatThrownBy(()->a.service.start(a.command,UUID.randomUUID())).hasMessage("ASSESSMENT_POLICY_REQUIRED");
        } else if(i==3){configure(a,3,60,60,3);
            assertThatThrownBy(()->a.service.start(a.command,UUID.randomUUID())).hasMessage("INSUFFICIENT_APPROVED_GROUP_BANK");
        } else {
            configure(a,2,60,0,3);RuleAssessmentAttemptService.View last=null;
            for(int n=0;n<(i==4?3:1);n++){
                var command=new RuleAssessmentAttemptService.Start(Purpose.BASELINE,a.selection.selectionId(),a.selection.revision(),last==null?null:last.attemptId(),null,null,null);
                var started=a.service.start(command,UUID.randomUUID());last=a.service.submit(started.attemptId(),started.revision(),UUID.randomUUID());
            }
            var prior=last;configure(a,2,60,60,3);var command=new RuleAssessmentAttemptService.Start(Purpose.BASELINE,a.selection.selectionId(),a.selection.revision(),prior.attemptId(),null,null,null);
            var service=withClock(a,prior.finishedAt().plusSeconds(i==5?59:60));
            if(i==6){var next=service.start(command,UUID.randomUUID());assertThat(next.previousAttemptId()).isEqualTo(prior.attemptId());assertThat(next.state()).isEqualTo("IN_PROGRESS");assertThat(a.service.resume(prior.attemptId()).state()).isEqualTo("FINALIZED");}
            else assertThatThrownBy(()->service.start(command,UUID.randomUUID())).hasMessage(i==4?"RETAKE_LIMIT_REACHED":"RETAKE_NOT_YET_AVAILABLE");
            assertThat(count("rule_assessment_attempt","organization_id",a.f.org)).isEqualTo(i==4?3:i==5?1:2);return;
        }
        assertThat(count("rule_assessment_attempt","organization_id",a.f.org)).isZero();
        assertThat(count("rule_assessment_group","organization_id",a.f.org)).isZero();
    });}
    @TestFactory Stream<DynamicTest> ut03(){return cases(3,5,i->{
        var a=attempt();if(i==3)configure(a,2,1,0,3);var started=a.service.start(a.command,UUID.randomUUID());var saved=started;
        for(var q:started.questions())saved=a.service.answer(started.attemptId(),new RuleAssessmentAttemptService.Answer(saved.revision(),q.position(),q.itemVersionId(),"A"),UUID.randomUUID());
        if(i==2){a.current=new RoleBaselineFlow.Actor(a.f.org,a.f.otherActor);assertThatThrownBy(()->a.service.resume(started.attemptId())).hasMessage("NOT_FOUND");return;}
        if(i==1)configure(a,1,90,0,3);
        if(i==4)a.service.submit(started.attemptId(),saved.revision(),UUID.randomUUID());
        if(i==3)Thread.sleep(Math.max(1,Duration.between(Instant.now(),started.deadlineAt()).toMillis()+30));
        var deadline=started.deadlineAt();
        int events=count("outbox_event","aggregate_id",started.attemptId());clearInvocations(a.f.catalog);
        var resumed=withClock(a,i==3?deadline:started.deadlineAt().minusSeconds(30)).resume(started.attemptId());
        assertThat(resumed.questions()).isEqualTo(saved.questions());assertThat(resumed.deadlineAt()).isEqualTo(deadline);assertThat(count("rule_assessment_attempt","organization_id",a.f.org)).isEqualTo(1);verifyNoInteractions(a.f.catalog);
        assertThat(resumed.state()).isEqualTo(i>=3?"FINALIZED":"IN_PROGRESS");
        if(i==3){assertThat(resumed.finishReason()).isEqualTo("DEADLINE");assertThat(resumed.results().getFirst().correctCount()).isEqualTo(2);}
        if(i==4){assertThat(count("outbox_event","aggregate_id",started.attemptId())).isEqualTo(events);assertThat(count("rule_assessment_group_result","attempt_id",started.attemptId())).isEqualTo(1);}
    });}
    @TestFactory Stream<DynamicTest> ut04(){return cases(4,7,i->{
        var a=attempt();configure(a,3,i==1||i==6?1:60,0,3);addQuestions(a,1);var initial=a.service.start(a.command,UUID.randomUUID());var saved=initial;
        for(var q:initial.questions().subList(0,2))saved=a.service.answer(initial.attemptId(),new RuleAssessmentAttemptService.Answer(saved.revision(),q.position(),q.itemVersionId(),"A"),UUID.randomUUID());
        UUID id=initial.attemptId(),key=UUID.randomUUID();long revision=saved.revision();
        if(i==5){a.current=new RoleBaselineFlow.Actor(a.f.org,a.f.otherActor);assertThatThrownBy(()->a.service.submit(id,revision,key)).hasMessage("NOT_FOUND");assertThat(count("rule_assessment_group_result","attempt_id",id)).isZero();return;}
        if(i==2){assertThatThrownBy(()->a.service.submit(id,revision-1,key)).hasMessage("STALE_ATTEMPT_REVISION");assertThat(count("rule_assessment_group_result","attempt_id",id)).isZero();assertThat(count("outbox_event","aggregate_id",id)).isZero();return;}
        var service=a.service;
        if(i==1 || i==6){Thread.sleep(Math.max(1,Duration.between(Instant.now(),initial.deadlineAt()).toMillis()+30));
            var deadline=initial.deadlineAt();service=withClock(a,i==1?deadline:deadline.plusSeconds(1));}
        var done=service.submit(id,i==6?revision-1:revision,key);
        if(i==3)assertThat(service.submit(id,revision,key)).isEqualTo(done);
        if(i==4)assertThat(service.submit(id,revision,UUID.randomUUID()).results()).isEqualTo(done.results());
        assertThat(done.state()).isEqualTo("FINALIZED");assertThat(done.finishReason()).isEqualTo(i==1||i==6?"DEADLINE":"SUBMITTED");
        assertThat(done.results().getFirst().correctCount()).isEqualTo(2);assertThat(done.results().getFirst().totalCount()).isEqualTo(3);assertThat(done.results().getFirst().passed()).isTrue();
        assertThat(count("rule_assessment_group_result","attempt_id",id)).isEqualTo(1);assertThat(count("outbox_event","aggregate_id",id)).isEqualTo(1);
        var sql=ScopedAssessmentPolicyPersistenceTest.sql;assertThat(sql.queryForObject("SELECT count(*) FROM platform.processing_job j JOIN platform.outbox_event e ON e.event_id=j.event_id WHERE e.aggregate_id=?",Integer.class,id)).isEqualTo(1);
        assertThat(sql.queryForObject("SELECT count(*) FROM platform.audit_event WHERE resource_id=? AND action='RULE_ASSESSMENT_FINALIZED'",Integer.class,id)).isEqualTo(1);noAchievements(a);
    });}
}
