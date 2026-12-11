package com.adaptlearngraph.apis;

import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;
import com.adaptlearngraph.services.*;
import java.util.UUID;
import org.junit.jupiter.api.*;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

class PathwayCompletionControllerTest {
    final PathwayCompletionJobs jobs=mock(PathwayCompletionJobs.class);
    final MockMvc http=MockMvcBuilders.standaloneSetup(new PathwayCompletionController(jobs)).build();
    final UUID request=UUID.randomUUID();
    String url(){return "/api/v1/employee/pathways/"+request+"/complete-remaining";}
    @Test void startsAsynchronouslyAndReadsStatusWithoutExecutingAnotherCommand() throws Exception {
        when(jobs.start(request)).thenReturn(new PathwayCompletionService.Progress("RUNNING",""));
        when(jobs.status(request)).thenReturn(new PathwayCompletionService.Progress("COMPLETED",""));
        http.perform(post(url())).andExpect(status().isAccepted()).andExpect(header().string("Cache-Control","no-store")).andExpect(jsonPath("$.phase").value("RUNNING"));
        http.perform(get(url())).andExpect(status().isOk()).andExpect(header().string("Cache-Control","no-store")).andExpect(jsonPath("$.phase").value("COMPLETED"));
        verify(jobs,times(1)).start(request);verify(jobs,times(1)).status(request);
    }
    @Test void preservesAuthorizationAndInvalidPathErrors() throws Exception {
        when(jobs.start(request)).thenThrow(new com.adaptlearngraph.exception.AssessmentFailure(403,"FORBIDDEN"));
        when(jobs.status(request)).thenThrow(new RoleBaselineFlow.Failure(401,"UNAUTHENTICATED"));
        http.perform(post(url())).andExpect(status().isForbidden()).andExpect(jsonPath("$.code").value("FORBIDDEN"));
        http.perform(get(url())).andExpect(status().isUnauthorized()).andExpect(jsonPath("$.code").value("UNAUTHENTICATED"));
        http.perform(post("/api/v1/employee/pathways/not-a-uuid/complete-remaining")).andExpect(status().isBadRequest());
    }
}
