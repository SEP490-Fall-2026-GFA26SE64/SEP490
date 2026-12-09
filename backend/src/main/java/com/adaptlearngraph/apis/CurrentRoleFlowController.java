package com.adaptlearngraph.apis;

import com.adaptlearngraph.endpoints.ApiEndpoints;
import com.adaptlearngraph.services.AdaptiveAttemptUseCase;
import com.adaptlearngraph.services.RoleBaselineFlow.Failure;
import com.adaptlearngraph.services.RoleBaselineFlow.MasteryProfile;
import com.adaptlearngraph.services.RoleBaselineFlow.Role;
import com.adaptlearngraph.services.RoleBaselineFlow.Selection;
import com.adaptlearngraph.services.RoleBaselineFlow.View;
import com.adaptlearngraph.services.RoleBaselineFlow;
import com.fasterxml.jackson.databind.DeserializationFeature;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.boot.autoconfigure.condition.ConditionalOnExpression;
import org.springframework.boot.autoconfigure.condition.ConditionalOnWebApplication;
import org.springframework.context.annotation.Profile;
import org.springframework.dao.DataAccessException;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.MissingRequestHeaderException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@Profile("((local-baseline-demo & !workspace-baseline) | (local & workspace-baseline & !local-baseline-demo)) & !prod")
@ConditionalOnWebApplication(type = ConditionalOnWebApplication.Type.SERVLET)
@ConditionalOnExpression("${assessment.baseline.local-demo.enabled:false} or ${assessment.baseline.workspace.enabled:false}")
@RequestMapping(ApiEndpoints.CURRENT_ROLE_FLOW)
public final class CurrentRoleFlowController {
    private final RoleBaselineFlow flow;
    private final ObjectMapper json;

    public CurrentRoleFlowController(RoleBaselineFlow flow, ObjectMapper json) {
        this.flow = flow;
        this.json = json;
    }

    @GetMapping("/target-roles")
    ResponseEntity<List<Role>> roles(@RequestParam(required = false) String search) {
        return ok(flow.roles(search));
    }

    @GetMapping("/target-roles/{id}")
    ResponseEntity<Role> role(@PathVariable String id) {
        return ok(flow.role(id));
    }

    @GetMapping({"/target-role-selection", "/target-role-selection/next-step"})
    ResponseEntity<View> view() {
        return ok(flow.view());
    }

    @PutMapping("/target-role-selection")
    ResponseEntity<Selection> choose(@RequestHeader("Idempotency-Key") String key, @RequestBody String body) {
        if (body.length() > 4096) {
            throw new Failure(400, "INVALID_REQUEST");
        }
        Choose command;
        try {
            command = json.readerFor(Choose.class).with(DeserializationFeature.FAIL_ON_UNKNOWN_PROPERTIES).readValue(body);
        } catch (Exception e) {
            throw new Failure(400, "INVALID_REQUEST");
        }
        if (command == null) {
            throw new Failure(400, "INVALID_REQUEST");
        }
        return ok(flow.choose(command.roleId(), command.levelId(), command.expectedCurrentSelectionId(), key));
    }

    record Choose(String roleId, String levelId, UUID expectedCurrentSelectionId) {}

    @GetMapping("/target-role-selection/mastery")
    ResponseEntity<List<MasteryProfile>> mastery() {
        return ok(flow.mastery());
    }

    @ExceptionHandler(Failure.class)
    ResponseEntity<Map<String, String>> failure(Failure e) {
        return ResponseEntity.status(e.status).cacheControl(CacheControl.noStore()).body(Map.of("code", e.code));
    }

    @ExceptionHandler(AdaptiveAttemptUseCase.Failure.class)
    ResponseEntity<Map<String, String>> actorFailure(AdaptiveAttemptUseCase.Failure e) {
        return failure(new Failure(switch (e.code()) {
            case UNAUTHENTICATED -> 401;
            case FORBIDDEN -> 403;
            default -> 503;
        }, e.code().name()));
    }

    @ExceptionHandler({DataAccessException.class, IllegalStateException.class})
    ResponseEntity<Map<String, String>> unavailable(Exception e) {
        e.printStackTrace();
        return failure(new Failure(503, "DEPENDENCY_UNAVAILABLE"));
    }

    @ExceptionHandler({IllegalArgumentException.class, MissingRequestHeaderException.class})
    ResponseEntity<Map<String, String>> invalid(Exception e) {
        return failure(new Failure(400, "INVALID_REQUEST"));
    }

    private <T> ResponseEntity<T> ok(T value) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(value);
    }
}
