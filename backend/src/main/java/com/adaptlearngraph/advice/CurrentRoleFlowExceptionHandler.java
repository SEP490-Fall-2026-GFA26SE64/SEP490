package com.adaptlearngraph.advice;

import com.adaptlearngraph.apis.CurrentRoleFlowController;
import com.adaptlearngraph.exception.RoleCatalogFailure;
import com.adaptlearngraph.services.RoleBaselineFlow.Failure;
import java.util.Map;
import org.springframework.dao.DataAccessException;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.MissingRequestHeaderException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

/** Preserves the error contract of CurrentRoleFlowController only. */
@RestControllerAdvice(assignableTypes = CurrentRoleFlowController.class)
public final class CurrentRoleFlowExceptionHandler {
    @ExceptionHandler(Failure.class)
    ResponseEntity<Map<String, String>> failure(Failure e) {
        return ResponseEntity.status(e.status).cacheControl(CacheControl.noStore()).body(Map.of("code", e.code));
    }

    @ExceptionHandler(RoleCatalogFailure.class)
    ResponseEntity<Map<String, String>> actorFailure(RoleCatalogFailure e) {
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
}
