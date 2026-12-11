package com.adaptlearngraph.services;

import com.adaptlearngraph.apis.BaselineQuestionRequestController;
import com.adaptlearngraph.apis.CertificateAuthoringController;
import com.adaptlearngraph.apis.DemoCheckpointController;
import com.adaptlearngraph.entities.domain.QuestionBank;
import com.adaptlearngraph.exception.QuestionBankFailure;
import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import static org.assertj.core.api.Assertions.*;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/** HTTP failure mapping only; no authentication, checkpoint storage or external service is exercised. */
class ControllerFailureBoundaryTest {
    @Test void originalDomainFailureRetainsRuntimeAndStatusContract() {
        var failure = new QuestionBank.Failure(403, "Denied");
        assertThat(failure).isInstanceOf(RuntimeException.class).isInstanceOf(QuestionBankFailure.class);
        assertThat(failure.status()).isEqualTo(403);
        assertThat(failure).hasMessage("Denied");
    }
    @Test void baselineMapsOriginalDomainFailure() throws Exception {
        baseline(new QuestionBank.Failure(401, "Sign in required"));
    }
    @Test void baselineMapsExceptionBoundaryFailure() throws Exception {
        baseline(new QuestionBankFailure(403, "Staff required"));
    }
    private void baseline(QuestionBankFailure failure) throws Exception {
        var service = mock(BaselineQuestionRequestService.class);
        when(service.template()).thenThrow(failure);
        MockMvcBuilders.standaloneSetup(new BaselineQuestionRequestController(service)).build()
                .perform(get("/api/v1/baseline-question-requests/bulk-template"))
                .andExpect(status().is(failure.status())).andExpect(header().string("Cache-Control", "no-store"))
                .andExpect(content().json("{\"code\":\"" + failure.getMessage() + "\"}", org.springframework.test.json.JsonCompareMode.STRICT));
    }
    @Test void certificateMapsOriginalDomainFailure() throws Exception {
        certificate(new QuestionBank.Failure(401, "Sign in required"));
    }
    @Test void certificateMapsExceptionBoundaryFailure() throws Exception {
        certificate(new QuestionBankFailure(403, "Staff required"));
    }
    private void certificate(QuestionBankFailure failure) throws Exception {
        var service = mock(CertificateAuthoringService.class);
        when(service.directory()).thenThrow(failure);
        MockMvcBuilders.standaloneSetup(new CertificateAuthoringController(service)).build()
                .perform(get("/api/v1/expert/certificate-definitions"))
                .andExpect(status().is(failure.status())).andExpect(header().doesNotExist("Cache-Control"))
                .andExpect(content().json("{\"code\":\"" + failure.getMessage() + "\"}", org.springframework.test.json.JsonCompareMode.STRICT));
    }
    @Test void checkpointStatusRetainsProjectionAndNoStore() throws Exception {
        var service = mock(DemoCheckpointService.class);
        when(service.status()).thenReturn(java.util.Map.of("checkpoint", "checkpoint-id", "state", "READY"));
        MockMvcBuilders.standaloneSetup(new DemoCheckpointController(service)).build()
                .perform(get("/api/v1/demo/checkpoint/status"))
                .andExpect(status().isOk()).andExpect(header().string("Cache-Control", "no-store"))
                .andExpect(content().json("{\"checkpoint\":\"checkpoint-id\",\"state\":\"READY\"}", org.springframework.test.json.JsonCompareMode.STRICT));
    }
    @Test void checkpointDenialAndIncompleteResponsesStayDistinct() throws Exception {
        var service = mock(DemoCheckpointService.class);
        doThrow(new SecurityException()).when(service).capture("bad");
        doThrow(new IllegalStateException("Preserve captured checkpoint")).when(service).capture("captured");
        var http = MockMvcBuilders.standaloneSetup(new DemoCheckpointController(service)).build();
        http.perform(post("/api/v1/demo/checkpoint/capture").header("X-Demo-Capture-Token", "bad"))
                .andExpect(status().isForbidden()).andExpect(content().json("{\"code\":\"FORBIDDEN\"}", org.springframework.test.json.JsonCompareMode.STRICT));
        http.perform(post("/api/v1/demo/checkpoint/capture").header("X-Demo-Capture-Token", "captured"))
                .andExpect(status().isConflict()).andExpect(content().json("{\"code\":\"CHECKPOINT_INCOMPLETE\",\"message\":\"Preserve captured checkpoint\"}", org.springframework.test.json.JsonCompareMode.STRICT));
        verify(service, never()).status();
    }
}
