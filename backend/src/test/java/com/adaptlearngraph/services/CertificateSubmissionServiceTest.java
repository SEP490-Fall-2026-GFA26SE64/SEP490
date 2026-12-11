package com.adaptlearngraph.services;
import static org.assertj.core.api.Assertions.*;
import static org.mockito.Mockito.*;
import com.adaptlearngraph.entities.domain.LearningResources.Asset;
import java.io.*;
import java.util.*;
import java.util.stream.*;
import org.junit.jupiter.api.*;
@Tag("bm04-wf05")
@Tag("report5")
class CertificateSubmissionServiceTest extends ServicePersistenceTestSupport {
    @TestFactory Stream<DynamicTest> ut22(){return cases(22,3,i->{
        var f=certificate();long size=i==0?10485760:i==1?10485761:0;String key=UUID.randomUUID().toString(),sha="a".repeat(64);UUID asset=UUID.randomUUID();
        when(f.files.uploadCertificate(eq(f.p.a.f.org.toString()),eq(f.p.a.f.actor.toString()),eq(UUID.fromString(key)),eq("proof.pdf"),eq(size),any())).thenReturn(new Asset(asset.toString(),f.p.a.f.org.toString(),f.p.a.f.actor.toString(),f.p.a.f.org+"/certificate-evidence/proof","proof.pdf","application/pdf",size,sha,null,"2026-12-03T00:00:00Z"));
        if(i==0){var receipt=f.submissions.upload(f.p.request,key,f.expected(),"proof.pdf",size,sha,()->new ByteArrayInputStream(new byte[0]));assertThat(receipt.status()).isEqualTo(201);var body=f.p.a.f.json.readTree(receipt.responseJson());assertThat(body.path("assetId").asText()).isEqualTo(asset.toString());assertThat(body.path("byteSize").asLong()).isEqualTo(size);verify(f.files).uploadCertificate(anyString(),anyString(),any(),eq("proof.pdf"),eq(size),any());}
        else {assertThatThrownBy(()->f.submissions.upload(f.p.request,key,f.expected(),"proof.pdf",size,sha,()->new ByteArrayInputStream(new byte[0]))).hasMessage("INVALID_CERTIFICATE_UPLOAD");verifyNoInteractions(f.files);}
    });}
    @TestFactory Stream<DynamicTest> ut23(){return cases(23,5,i->{
        var f=certificate();
        if(i==1){assertThatThrownBy(()->f.submit("https://example.test/evidence",UUID.randomUUID(),null)).hasMessage("EXACTLY_ONE_CERTIFICATE_EVIDENCE_REQUIRED");return;}
        var first=f.submit("https://example.test/evidence",null,null);assertThat(first.status()).isEqualTo("PENDING");assertThat(f.evidence()).isZero();
        if(i==2){assertThatThrownBy(()->f.submit("https://example.test/another",null,null)).hasMessage("CERTIFICATE_REVIEW_PENDING");assertThat(f.submissions.history(f.p.request,f.step,0,20)).hasSize(1);}
        if(i==3){f.p.expert();f.reviews.decide(first.id(),UUID.randomUUID().toString(),new CertificateReviewService.Decide(first.revision(),"REJECTED","Evidence is unclear"));f.employee();var replacement=f.submit("https://example.test/replacement",null,first.id());assertThat(replacement.status()).isEqualTo("PENDING");assertThat(replacement.replacesSubmissionId()).isEqualTo(first.id());var history=f.submissions.history(f.p.request,f.step,0,20);assertThat(history).hasSize(2);assertThat(history.get(1).status()).isEqualTo("REJECTED");assertThat(history.get(1).link()).isEqualTo("https://example.test/evidence");assertThat(history.get(1).decision().reason()).isEqualTo("Evidence is unclear");assertThat(f.evidence()).isZero();}
        if(i==4){f.p.expert();f.reviews.decide(first.id(),UUID.randomUUID().toString(),new CertificateReviewService.Decide(first.revision(),"APPROVED",""));f.employee();
            assertThatThrownBy(()->f.submit("https://example.test/duplicate",null,null)).hasMessage("REPLACED_SUBMISSION_REQUIRED");assertThat(f.evidence()).isZero();
            f.passAssessment(first.id());
            assertThatThrownBy(()->f.submit("https://example.test/duplicate",null,null)).hasMessage("REQUIREMENT_ALREADY_ACHIEVED");assertThat(f.evidence()).isEqualTo(1);}
    });}
}
