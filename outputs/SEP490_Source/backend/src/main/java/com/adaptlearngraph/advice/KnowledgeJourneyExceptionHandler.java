package com.adaptlearngraph.advice;

import com.adaptlearngraph.apis.KnowledgeJourneyController;
import com.adaptlearngraph.exception.AssessmentFailure;
import com.adaptlearngraph.services.RoleBaselineFlow;
import java.util.Map;
import org.springframework.dao.DataAccessException;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

/** Preserves the error contract of KnowledgeJourneyController only. */
@RestControllerAdvice(assignableTypes = KnowledgeJourneyController.class)
public final class KnowledgeJourneyExceptionHandler {
    @ExceptionHandler(AssessmentFailure.class)
    ResponseEntity<Map<String, String>> failure(AssessmentFailure e) {
        return ResponseEntity.status(e.status).cacheControl(CacheControl.noStore()).body(Map.of("code", e.code));
    }

    @ExceptionHandler(RoleBaselineFlow.Failure.class)
    ResponseEntity<Map<String, String>> actor(RoleBaselineFlow.Failure e) {
        return failure(new AssessmentFailure(e.status, e.code));
    }

    @ExceptionHandler({DataAccessException.class, IllegalStateException.class})
    ResponseEntity<Map<String, String>> unavailable(Exception e) {
        return failure(new AssessmentFailure(503, "DEPENDENCY_UNAVAILABLE"));
    }
}
