package com.adaptlearngraph.advice;

import com.adaptlearngraph.apis.RequirementPathwayController;
import com.adaptlearngraph.exception.InitialPathwayFailure;
import com.adaptlearngraph.services.RoleBaselineFlow;
import java.util.Map;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataAccessException;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.MissingRequestHeaderException;
import org.springframework.web.bind.MissingServletRequestParameterException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;

/** Preserves the error contract of RequirementPathwayController only. */
@RestControllerAdvice(assignableTypes = RequirementPathwayController.class)
public final class RequirementPathwayExceptionHandler {
    @ExceptionHandler(InitialPathwayFailure.class)
    ResponseEntity<?> failure(InitialPathwayFailure failure) {
        return ResponseEntity.status(failure.status()).cacheControl(CacheControl.noStore()).body(Map.of("code", failure.code(),
            "retryable", failure.retryable(), "correlationId", failure.correlationId()));
    }

    @ExceptionHandler(RoleBaselineFlow.Failure.class)
    ResponseEntity<?> selection(RoleBaselineFlow.Failure failure) {
        return failure(new InitialPathwayFailure(failure.status, failure.code));
    }

    @ExceptionHandler({DataAccessException.class, IllegalStateException.class})
    ResponseEntity<?> unavailable(Exception failure) {
        LoggerFactory.getLogger(RequirementPathwayController.class).warn("Requirement Pathway dependency failed",
            failure);
        return failure(new InitialPathwayFailure(503, "DEPENDENCY_UNAVAILABLE"));
    }

    @ExceptionHandler({IllegalArgumentException.class, MissingRequestHeaderException.class, MissingServletRequestParameterException.class,
        MethodArgumentTypeMismatchException.class})
    ResponseEntity<?> invalid(Exception failure) {
        return failure(new InitialPathwayFailure(400, "INVALID_REQUEST"));
    }
}
