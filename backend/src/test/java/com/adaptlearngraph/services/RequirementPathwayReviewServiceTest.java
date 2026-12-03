package com.adaptlearngraph.services;
import static org.assertj.core.api.Assertions.*;
import com.adaptlearngraph.entities.domain.RequirementPathway.*;
import java.util.*;
import java.util.stream.*;
import org.junit.jupiter.api.*;
@Tag("bm04-wf05")
@Tag("report5")
class RequirementPathwayReviewServiceTest extends ServicePersistenceTestSupport {
    @TestFactory Stream<DynamicTest> ut10(){return cases(10,3,i->{
        var p=pathway();if(i==1)p.snapshot=new com.adaptlearngraph.repository.RulePathwayCatalog.Snapshot("missing",List.of(p.need),Map.of(),Map.of());p.generated();p.expert();
        if(i==2)p.review.approve(p.request,UUID.randomUUID().toString(),p.expected());
        if(i==0){p.review.approve(p.request,UUID.randomUUID().toString(),p.expected());assertThat(p.row().getReviewStatus()).isEqualTo("APPROVED");assertThat(p.revisions.read(p.row()).steps().getFirst().options()).isNotEmpty();}
        else assertThatThrownBy(()->p.review.approve(p.request,UUID.randomUUID().toString(),p.expected())).hasMessage(i==1?"PATHWAY_VALIDATION_REQUIRED":"PATHWAY_NOT_AWAITING_REVIEW");
    });}
    @TestFactory Stream<DynamicTest> ut11(){return cases(11,3,i->{
        var p=pathway();p.generated();p.expert();if(i==2)p.review.approve(p.request,UUID.randomUUID().toString(),p.expected());
        String reason=i==1?" ":"Resources need correction";var command=new RequirementPathwayReviewService.Reject(p.expected(),reason);
        if(i==0){p.review.reject(p.request,UUID.randomUUID().toString(),command);assertThat(p.row().getReviewStatus()).isEqualTo("REJECTED");assertThat(p.row().getArchivedAt()).isNotNull();}
        else {assertThatThrownBy(()->p.review.reject(p.request,UUID.randomUUID().toString(),command)).hasMessage(i==1?"REJECTION_REASON_REQUIRED":"PATHWAY_NOT_AWAITING_REVIEW");assertThat(p.row().getReviewStatus()).isEqualTo(i==1?"AWAITING_EXPERT_REVIEW":"APPROVED");}
    });}
}
