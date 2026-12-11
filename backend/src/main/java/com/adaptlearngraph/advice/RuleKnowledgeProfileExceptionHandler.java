package com.adaptlearngraph.advice;

import com.adaptlearngraph.apis.RuleKnowledgeProfileController;
import com.adaptlearngraph.exception.AssessmentFailure;
import com.adaptlearngraph.exception.RoleCatalogFailure;
import com.adaptlearngraph.services.RoleBaselineFlow;
import java.util.Map;
import org.springframework.dao.DataAccessException;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

/** Preserves the error contract of RuleKnowledgeProfileController only. */
@RestControllerAdvice(assignableTypes = RuleKnowledgeProfileController.class)
public final class RuleKnowledgeProfileExceptionHandler {
    @ExceptionHandler(AssessmentFailure.class)
    ResponseEntity<Map<String, String>> failure(AssessmentFailure e) {
        return ResponseEntity.status(e.status).cacheControl(CacheControl.noStore()).body(Map.of("code", e.code));
    }

    @ExceptionHandler(RoleBaselineFlow.Failure.class)
    ResponseEntity<Map<String, String>> identity(RoleBaselineFlow.Failure e) {
        return failure(new AssessmentFailure(e.status, e.code));
    }

    @ExceptionHandler(RoleCatalogFailure.class)
    ResponseEntity<Map<String, String>> actor(RoleCatalogFailure e) {
        return failure(new AssessmentFailure(switch (e.code()) {
            case UNAUTHENTICATED -> 401;
            case FORBIDDEN -> 403;
            default -> 503;
        }, e.code().name()));
    }

    @ExceptionHandler(DataAccessException.class)
    ResponseEntity<Map<String, String>> unavailable(Exception e) {
        return failure(new AssessmentFailure(503, "DEPENDENCY_UNAVAILABLE"));
    }
}
