package com.adaptlearngraph.services;
import static org.assertj.core.api.Assertions.*;
import static org.mockito.Mockito.*;
import com.adaptlearngraph.repository.*;
import java.util.*;
import java.util.stream.*;
import org.junit.jupiter.api.*;
@Tag("bm04-wf05")
@Tag("report5")
class RequirementPathwayAdmissionServiceTest extends ServicePersistenceTestSupport {
    @TestFactory Stream<DynamicTest> ut08(){return cases(8,3,i->{
        var p=pathway();
        if(i==2){var db=ScopedAssessmentPolicyPersistenceTest.db;var attempts=mock(RuleAssessmentAttemptJpaRepository.class,org.mockito.AdditionalAnswers.delegatesTo(db.bean(RuleAssessmentAttemptJpaRepository.class)));doReturn(List.of()).when(attempts).latestTargetBaseline(any(),any(),anyString(),anyString(),anyString(),any());
            p.admission=new RequirementPathwayAdmissionService(()->p.actor,org->p.a.roles,p.a.selections,p.catalog,p.rules,p.data,db.bean(PathwayRequirementSnapshotJpaRepository.class),attempts,db.bean(RuleAssessmentOutcomeJpaRepository.class),new JpaInitialReceipts(db.bean(InitialPathwayReceiptJpaRepository.class)),p.revisions,p.a.f.json).history(db.bean(RuleAssessmentContextJpaRepository.class));}
        var preview=p.admission.preview("R1","L1");var command=new RequirementPathwayAdmissionService.Confirm("R1","L1",preview.selectionId(),preview.selectionRevision(),preview.inputHash());String key=UUID.randomUUID().toString();
        if(i==2){assertThat(preview.baselineRequired()).isTrue();assertThatThrownBy(()->p.admission.confirm(key,command)).hasMessage("BASELINE_REQUIRED");assertThat(count("initial_pathway_request","organization_id",p.a.f.org)).isZero();}
        else {var receipt=p.admission.confirm(key,command);assertThat(receipt.status()).isEqualTo(202);
            if(i==1){var replay=p.admission.confirm(key,command);assertThat(p.a.f.json.readTree(replay.responseJson())).isEqualTo(p.a.f.json.readTree(receipt.responseJson()));}
            assertThat(count("initial_pathway_request","organization_id",p.a.f.org)).isEqualTo(1);}
    });}
}
