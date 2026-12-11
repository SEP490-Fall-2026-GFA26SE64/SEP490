package com.adaptlearngraph.advice;

import com.adaptlearngraph.apis.AssessmentPolicyController;
import com.adaptlearngraph.exception.AssessmentFailure;
import com.adaptlearngraph.exception.RegistrationFailure;
import com.adaptlearngraph.exception.SubscriptionFailure;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataAccessException;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;

/** Preserves the error contract of AssessmentPolicyController only. */
@RestControllerAdvice(assignableTypes = AssessmentPolicyController.class)
public final class AssessmentPolicyExceptionHandler {
    private static final Logger log = LoggerFactory.getLogger(AssessmentPolicyController.class);

    @ExceptionHandler(AssessmentFailure.class)
    ResponseEntity<Map<String, Object>> failure(AssessmentFailure f) {
        return ResponseEntity.status(f.status).cacheControl(CacheControl.noStore()).body(Map.of("code", f.code, "details",
            f.details));
    }

    @ExceptionHandler({IllegalArgumentException.class, MethodArgumentTypeMismatchException.class})
    ResponseEntity<Map<String, Object>> invalid(Exception f) {
        return failure(new AssessmentFailure(400, "INVALID_REQUEST"));
    }

    @ExceptionHandler({DataAccessException.class, IllegalStateException.class})
    ResponseEntity<Map<String, Object>> unavailable(Exception f) {
        log.warn("Assessment configuration dependency failed", f);
        return failure(new AssessmentFailure(503, "DEPENDENCY_UNAVAILABLE"));
    }

    @ExceptionHandler(SubscriptionFailure.class)
    ResponseEntity<Map<String, Object>> subscription(SubscriptionFailure f) {
        boolean anonymous = f.code() == SubscriptionFailure.Code.UNAUTHENTICATED;
        return failure(new AssessmentFailure(anonymous ? 401 : 403, anonymous ? "UNAUTHENTICATED" : "FORBIDDEN"));
    }

    @ExceptionHandler(RegistrationFailure.class)
    ResponseEntity<Map<String, Object>> identity(RegistrationFailure f) {
        boolean anonymous = f.code() == RegistrationFailure.Code.UNAUTHENTICATED;
        return failure(new AssessmentFailure(anonymous ? 401 : 403, anonymous ? "UNAUTHENTICATED" : "FORBIDDEN"));
    }
}
