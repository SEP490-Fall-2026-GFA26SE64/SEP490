package com.adaptlearngraph.advice;

import com.adaptlearngraph.apis.SharedSkillAssessmentController;
import com.adaptlearngraph.exception.AssessmentFailure;
import com.adaptlearngraph.exception.RegistrationFailure;
import com.adaptlearngraph.exception.SubscriptionFailure;
import java.util.Map;
import org.springframework.dao.DataAccessException;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;

/** Preserves the error contract of SharedSkillAssessmentController only. */
@RestControllerAdvice(assignableTypes = SharedSkillAssessmentController.class)
public final class SharedSkillAssessmentExceptionHandler {
    @ExceptionHandler(AssessmentFailure.class)
    public ResponseEntity<?> failure(AssessmentFailure failure) {
        return ResponseEntity.status(failure.status).cacheControl(CacheControl.noStore()).body(Map.of("code", failure.code));
    }

    @ExceptionHandler({IllegalArgumentException.class, MethodArgumentTypeMismatchException.class})
    ResponseEntity<?> invalid(Exception failure) {
        return failure(new AssessmentFailure(400, "INVALID_REQUEST"));
    }

    @ExceptionHandler({DataAccessException.class, IllegalStateException.class})
    ResponseEntity<?> unavailable(Exception failure) {
        return failure(new AssessmentFailure(503, "DEPENDENCY_UNAVAILABLE"));
    }

    @ExceptionHandler(SubscriptionFailure.class)
    ResponseEntity<?> subscription(SubscriptionFailure f) {
        boolean anonymous = f.code() == SubscriptionFailure.Code.UNAUTHENTICATED;
        return failure(new AssessmentFailure(anonymous ? 401 : 403, anonymous ? "UNAUTHENTICATED" : "FORBIDDEN"));
    }

    @ExceptionHandler(RegistrationFailure.class)
    ResponseEntity<?> identity(RegistrationFailure f) {
        boolean anonymous = f.code() == RegistrationFailure.Code.UNAUTHENTICATED;
        return failure(new AssessmentFailure(anonymous ? 401 : 403, anonymous ? "UNAUTHENTICATED" : "FORBIDDEN"));
    }
}
