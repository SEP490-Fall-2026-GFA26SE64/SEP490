package com.adaptlearngraph.advice;

import com.adaptlearngraph.apis.RuleAssessmentController;
import com.adaptlearngraph.exception.AssessmentFailure;
import com.adaptlearngraph.exception.RoleCatalogFailure;
import com.adaptlearngraph.services.ModuleAuthoringService;
import com.adaptlearngraph.services.RoleBaselineFlow;
import java.util.Map;
import org.springframework.dao.DataAccessException;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.MissingRequestHeaderException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;

/** Preserves the error contract of RuleAssessmentController only. */
@RestControllerAdvice(assignableTypes = RuleAssessmentController.class)
public final class RuleAssessmentExceptionHandler {
    @ExceptionHandler(ModuleAuthoringService.Failure.class)
    ResponseEntity<Map<String, Object>> moduleAccess(ModuleAuthoringService.Failure f) {
        return failure(new AssessmentFailure(f.status(), f.status() == 401 ? "UNAUTHENTICATED" : f.status() == 403
                ? "FORBIDDEN" : "MODULE_UNAVAILABLE"));
    }

    @ExceptionHandler(AssessmentFailure.class)
    ResponseEntity<Map<String, Object>> failure(AssessmentFailure f) {
        return ResponseEntity.status(f.status).cacheControl(CacheControl.noStore()).body(Map.of("code", f.code, "details",
            f.details));
    }

    @ExceptionHandler(RoleBaselineFlow.Failure.class)
    ResponseEntity<Map<String, Object>> selection(RoleBaselineFlow.Failure f) {
        return failure(new AssessmentFailure(f.status, f.code));
    }

    @ExceptionHandler(RoleCatalogFailure.class)
    ResponseEntity<Map<String, Object>> identity(RoleCatalogFailure f) {
        return failure(new AssessmentFailure(switch (f.code()) {
            case UNAUTHENTICATED -> 401;
            case FORBIDDEN -> 403;
            default -> 503;
        }, f.code().name()));
    }

    @ExceptionHandler({DataAccessException.class, IllegalStateException.class})
    ResponseEntity<Map<String, Object>> unavailable(Exception f) {
        return failure(new AssessmentFailure(503, "DEPENDENCY_UNAVAILABLE"));
    }

    @ExceptionHandler({IllegalArgumentException.class, MissingRequestHeaderException.class, MethodArgumentTypeMismatchException.class,
        HttpMessageNotReadableException.class})
    ResponseEntity<Map<String, Object>> invalid(Exception f) {
        return failure(new AssessmentFailure(400, "INVALID_REQUEST"));
    }
}
