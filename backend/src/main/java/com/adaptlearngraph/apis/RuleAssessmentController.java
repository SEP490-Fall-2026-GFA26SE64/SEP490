package com.adaptlearngraph.apis;

import com.adaptlearngraph.endpoints.ApiEndpoints;
import com.adaptlearngraph.exception.AssessmentFailure;
import com.adaptlearngraph.repository.OrganizationMembershipJpaRepository;
import com.adaptlearngraph.services.RuleAssessmentAttemptService.Answer;
import com.adaptlearngraph.services.RuleAssessmentAttemptService.SkillHistory;
import com.adaptlearngraph.services.RuleAssessmentAttemptService.Start;
import com.adaptlearngraph.services.RuleAssessmentAttemptService.View;
import com.adaptlearngraph.services.RuleAssessmentAttemptService;
import com.adaptlearngraph.services.RuleAssessmentDemoService;
import com.fasterxml.jackson.core.JsonParser;
import com.fasterxml.jackson.databind.DeserializationFeature;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.io.IOException;
import java.util.List;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.boot.autoconfigure.condition.ConditionalOnWebApplication;
import org.springframework.context.annotation.Profile;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** Current workspace rule-based assessment endpoints. */
@RestController
@Profile("local & workspace-baseline & !prod & !local-baseline-demo")
@ConditionalOnWebApplication(type = ConditionalOnWebApplication.Type.SERVLET)
@ConditionalOnProperty(name = "assessment.baseline.workspace.enabled", havingValue = "true")
@RequestMapping(value = ApiEndpoints.ADAPTIVE_ATTEMPT, produces = "application/json")
public final class RuleAssessmentController {
    private final RuleAssessmentAttemptService attempts;
    private final ObjectMapper json;
    private final RuleAssessmentDemoService demo;

    /** Retains existing direct constructor callers; Spring uses the service constructor below. */
    public RuleAssessmentController(
        RuleAssessmentAttemptService attempts,
        ObjectMapper json,
        OrganizationMembershipJpaRepository members
    ) {
        this(attempts, json, new RuleAssessmentDemoService(attempts, members));
    }

    @Autowired
    public RuleAssessmentController(RuleAssessmentAttemptService attempts, ObjectMapper json, RuleAssessmentDemoService demo) {
        this.demo = demo;
        this.attempts = attempts;
        this.json = json.copy().enable(JsonParser.Feature.STRICT_DUPLICATE_DETECTION)
            .enable(DeserializationFeature.FAIL_ON_UNKNOWN_PROPERTIES).enable(DeserializationFeature.FAIL_ON_TRAILING_TOKENS);
    }

    @PostMapping(consumes = "application/json")
    public ResponseEntity<View> start(@RequestHeader("Idempotency-Key") UUID key, @RequestBody String body) {
        return ok(attempts.start(decode(body, Start.class), key));
    }

    @GetMapping("/{id}")
    public ResponseEntity<View> resume(@PathVariable UUID id) {
        return ok(attempts.resume(id));
    }

    @GetMapping("/context")
    public ResponseEntity<View> context(
        @RequestParam(required = false) UUID selectionId,
        @RequestParam(defaultValue = "0") long selectionRevision,
        @RequestParam String purpose,
        @RequestParam(required = false) UUID stepId,
        @RequestParam(required = false) String moduleId,
        @RequestParam(required = false) Integer moduleRevision,
        @RequestParam(required = false) UUID certificateSubmissionId
    ) {
        return ok(attempts.latestHttp(purpose, selectionId, selectionRevision, stepId, moduleId, moduleRevision, certificateSubmissionId));
    }

    @GetMapping("/skill-scope/history")
    public ResponseEntity<SkillHistory> skillScope(
        @RequestParam(required = false) String skillId,
        @RequestParam(required = false) String knowledgeLevel,
        @RequestParam(required = false) String skillVersion,
        @RequestParam(required = false) String moduleId,
        @RequestParam(required = false) Integer moduleRevision,
        @RequestParam(defaultValue = "0") int page,
        @RequestParam(defaultValue = "20") int size,
        @RequestParam(defaultValue = "INDEPENDENT") String learningContext
    ) {
        return ok(attempts.skillScopeHistory(skillId, knowledgeLevel, skillVersion, moduleId, moduleRevision, page,
            size, learningContext));
    }

    @GetMapping("/{id}/result")
    public ResponseEntity<View> result(@PathVariable UUID id) {
        return ok(attempts.resume(id));
    }

    @GetMapping("/history")
    public ResponseEntity<List<View>> history(
        @RequestParam(defaultValue = "0") int page,
        @RequestParam(defaultValue = "20") int size,
        @RequestParam(required = false) String moduleId,
        @RequestParam(required = false) Integer moduleRevision,
        @RequestParam(required = false) String purpose
    ) {
        return ok(attempts.history(page, size, moduleId, moduleRevision, purpose));
    }

    @PostMapping(value = "/{id}/answers", consumes = "application/json")
    public ResponseEntity<View> answer(@PathVariable UUID id,
        @RequestHeader("Idempotency-Key") UUID key, @RequestBody String body) {
        return ok(attempts.answer(id, decode(body, Answer.class), key));
    }

    @GetMapping("/auto-fill-access")
    public ResponseEntity<Boolean> autoFillAccess(@RequestParam(required = false) UUID attemptId) {
        return ok(demo.autoFillAccess(attemptId));
    }

    @PostMapping(value = "/{id}/auto-fill", consumes = "application/json")
    public ResponseEntity<View> autoFill(@PathVariable UUID id, @RequestHeader("Idempotency-Key") UUID key, @RequestBody String body) {
        return ok(demo.autoFill(id, decode(body, Submit.class).expectedRevision(), key));
    }

    public record Submit(long expectedRevision) {}

    @PostMapping(value = "/{id}/submit", consumes = "application/json")
    public ResponseEntity<View> submit(@PathVariable UUID id,
        @RequestHeader("Idempotency-Key") UUID key, @RequestBody String body) {
        return ok(attempts.submit(id, decode(body, Submit.class).expectedRevision(), key));
    }

    private <T> T decode(String body, Class<T> type) {
        attempts.authorize();
        if (body == null || body.length() > 4096) {
            throw new AssessmentFailure(400, "INVALID_REQUEST");
        }
        try {
            T command = json.readValue(body, type);
            if (command == null) {
                throw new AssessmentFailure(400, "INVALID_REQUEST");
            }
            return command;
        } catch (IOException invalid) {
            throw new AssessmentFailure(400, "INVALID_REQUEST");
        }
    }

    private <T> ResponseEntity<T> ok(T value) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(value);
    }
}
