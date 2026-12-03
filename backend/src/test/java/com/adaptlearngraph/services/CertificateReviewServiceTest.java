package com.adaptlearngraph.services;
import static org.assertj.core.api.Assertions.*;
import com.adaptlearngraph.entities.domain.RequirementPathway.State;
import java.util.*;
import java.util.stream.*;
import org.junit.jupiter.api.*;
@Tag("bm04-wf05")
@Tag("report5")
class CertificateReviewServiceTest extends ServicePersistenceTestSupport {
    @TestFactory Stream<DynamicTest> ut24(){return cases(24,5,i->{
        var f=certificate();var submission=f.submit("https://example.test/evidence",null,null);f.p.expert();String key=UUID.randomUUID().toString();
        var command=new CertificateReviewService.Decide(submission.revision(),i==1||i==2?"REJECTED":"APPROVED",i==1?"Evidence is unclear":"");
        if(i==2){assertThatThrownBy(()->f.reviews.decide(submission.id(),key,command)).hasMessage("DECISION_AND_REASON_REQUIRED");f.employee();assertThat(f.submissions.history(f.p.request,f.step,0,20).getFirst().status()).isEqualTo("PENDING");assertThat(f.evidence()).isZero();return;}
        var receipt=f.reviews.decide(submission.id(),key,command);
        if(i==3){var replay=f.reviews.decide(submission.id(),key,command);assertThat(f.p.a.f.json.readTree(replay.responseJson())).isEqualTo(f.p.a.f.json.readTree(receipt.responseJson()));}
        if(i==4)assertThatThrownBy(()->f.reviews.decide(submission.id(),UUID.randomUUID().toString(),new CertificateReviewService.Decide(submission.revision(),"REJECTED","A different decision"))).hasMessage("STALE_SUBMISSION");
        f.employee();var stored=f.submissions.history(f.p.request,f.step,0,20).getFirst();assertThat(stored.status()).isEqualTo(i==1?"REJECTED":"APPROVED");assertThat(f.evidence()).isEqualTo(i==1?0:1);
        if(i==1)assertThat(stored.decision().reason()).isEqualTo("Evidence is unclear");else assertThat(f.p.revisions.read(f.p.row()).steps().getFirst().state()).isEqualTo(State.FULFILLED);
    });}
}
