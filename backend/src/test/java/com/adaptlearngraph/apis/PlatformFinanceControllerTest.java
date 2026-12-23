package com.adaptlearngraph.apis;

import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.adaptlearngraph.advice.SubscriptionExceptionHandler;
import com.adaptlearngraph.dtos.SubscriptionDto.FinanceSummaryResponse;
import com.adaptlearngraph.exception.SubscriptionFailure;
import com.adaptlearngraph.services.PlatformFinanceService;
import java.time.Instant;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

class PlatformFinanceControllerTest {
    private static final String PATH = "/api/v1/platform/finance/summary";
    private final PlatformFinanceService finance = mock(PlatformFinanceService.class);
    private final MockMvc mvc = MockMvcBuilders.standaloneSetup(new PlatformFinanceController(finance))
            .setControllerAdvice(new SubscriptionExceptionHandler()).build();

    @Test
    void platformAdministratorReceivesUncachedSummary() throws Exception {
        when(finance.summary()).thenReturn(new FinanceSummaryResponse(1_500_000, 2, 1, 0, 0, 0, "VND",
                Instant.parse("2026-12-01T00:00:00Z"), List.of(), List.of(), List.of(), List.of(), List.of(), 0));

        mvc.perform(get(PATH))
                .andExpect(status().isOk())
                .andExpect(header().string("Cache-Control", "no-store"))
                .andExpect(jsonPath("$.paidRevenueVnd").value(1_500_000))
                .andExpect(jsonPath("$.currency").value("VND"));
    }

    @Test
    void anonymousCallerIsUnauthorized() throws Exception {
        when(finance.summary()).thenThrow(new SubscriptionFailure(SubscriptionFailure.Code.UNAUTHENTICATED, "Sign in."));

        mvc.perform(get(PATH)).andExpect(status().isUnauthorized());
    }

    @Test
    void organizationUserIsForbidden() throws Exception {
        when(finance.summary()).thenThrow(new SubscriptionFailure(SubscriptionFailure.Code.FORBIDDEN, "Not permitted."));

        mvc.perform(get(PATH)).andExpect(status().isForbidden()).andExpect(jsonPath("$.code").value("FORBIDDEN"));
    }
}
