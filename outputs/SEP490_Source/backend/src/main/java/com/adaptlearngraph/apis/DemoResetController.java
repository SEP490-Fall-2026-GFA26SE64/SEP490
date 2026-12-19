package com.adaptlearngraph.apis;

import com.adaptlearngraph.dtos.DemoResetResultDto;
import com.adaptlearngraph.services.DemoResetService;
import com.adaptlearngraph.services.LotusHanhDemoReset;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.boot.autoconfigure.condition.ConditionalOnWebApplication;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.annotation.Order;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

/** Public demo recycling endpoint, triggered by the /reset page. */
@RestController
@ConditionalOnWebApplication(type = ConditionalOnWebApplication.Type.SERVLET)
public class DemoResetController {
    public static final String PATH = "/api/v1/demo/reset";

    private final DemoResetService service;
    private final ObjectProvider<LotusHanhDemoReset> lotusReset;

    public DemoResetController(DemoResetService service, ObjectProvider<LotusHanhDemoReset> lotusReset) {
        this.service = service;
        this.lotusReset = lotusReset;
    }

    @PostMapping(PATH)
    ResponseEntity<DemoResetResultDto> reset(
            @RequestHeader(value = "Idempotency-Key", required = false) String commandKey,
            @RequestParam(value = "scope", required = false) String scope,
            @RequestHeader(value = "X-Lotus-Demo-Reset-Token", required = false) String lotusToken) {
        if (scope != null || lotusToken != null) {
            return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(resetScope(scope, lotusToken));
        }
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(service.reset(commandKey==null?java.util.UUID.randomUUID().toString():commandKey));
    }

    private DemoResetResultDto resetScope(String scope, String token) {
        if (!"lotus-hanh".equals(scope)) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Unknown reset scope");
        var reset = lotusReset.getIfAvailable();
        if (reset == null) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Lotus demo reset is unavailable");
        return service.resetLotusHanh(reset, token);
    }

    @Configuration(proxyBeanMethods = false)
    @ConditionalOnWebApplication(type = ConditionalOnWebApplication.Type.SERVLET)
    static class Security {
        @Bean @Order(-2) SecurityFilterChain demoResetSecurity(HttpSecurity http) throws Exception {
            return http.securityMatcher(PATH,"/api/v1/demo/checkpoint/**").authorizeHttpRequests(a -> a.anyRequest().permitAll())
                    .csrf(c -> c.disable()).build();
        }
    }
}
