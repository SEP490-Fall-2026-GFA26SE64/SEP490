package com.adaptlearngraph.apis;

import com.adaptlearngraph.dtos.SubscriptionDto.FinanceSummaryResponse;
import com.adaptlearngraph.services.PlatformFinanceService;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.boot.autoconfigure.condition.ConditionalOnWebApplication;
import org.springframework.context.annotation.Profile;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.ModelAttribute;
import org.springframework.web.bind.annotation.RestController;

@RestController
@Profile("!starter")
@ConditionalOnWebApplication(type = ConditionalOnWebApplication.Type.SERVLET)
public class PlatformFinanceController {
    private final PlatformFinanceService finance;

    public PlatformFinanceController(PlatformFinanceService finance) {
        this.finance = finance;
    }

    @ModelAttribute void noCache(HttpServletResponse response) { response.setHeader("Cache-Control", "no-store"); }

    @GetMapping("/api/v1/platform/finance/summary")
    FinanceSummaryResponse summary() { return finance.summary(); }
}
