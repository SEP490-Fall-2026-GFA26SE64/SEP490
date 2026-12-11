package com.adaptlearngraph.apis;

import com.adaptlearngraph.endpoints.ApiEndpoints;
import com.adaptlearngraph.exception.InitialPathwayFailure;
import com.adaptlearngraph.services.BypassedGapService;
import com.adaptlearngraph.services.RequirementPathwayAdmissionService;
import com.adaptlearngraph.services.RequirementPathwayHttpReceipt;
import com.adaptlearngraph.services.RequirementPathwayReviewService;
import com.adaptlearngraph.services.RequirementPathwayView;
import com.fasterxml.jackson.core.JsonParser;
import com.fasterxml.jackson.databind.DeserializationFeature;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.UUID;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Profile;
import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** Requirement pathway routes; trusted session, organization, role and CSRF filters remain the boundary. */
@RestController
@RequestMapping(ApiEndpoints.INITIAL_PATHWAY)
@Profile("local & workspace-baseline & !local-baseline-demo & !prod")
@ConditionalOnProperty(name = {
    "pathway.initial.enabled", "assessment.baseline.workspace.enabled"
}, havingValue = "true")
public final class RequirementPathwayController {
    private final RequirementPathwayAdmissionService admission;
    private final RequirementPathwayView view;
    private final RequirementPathwayReviewService review;
    private final ObjectMapper json;
    private final BypassedGapService gaps;

    public RequirementPathwayController(
        RequirementPathwayAdmissionService admission,
        RequirementPathwayView view,
        RequirementPathwayReviewService review,
        ObjectMapper json,
        BypassedGapService gaps
    ) {
        this.gaps = gaps;
        this.admission = admission;
        this.view = view;
        this.review = review;
        this.json = json.copy().enable(JsonParser.Feature.STRICT_DUPLICATE_DETECTION)
            .enable(DeserializationFeature.FAIL_ON_UNKNOWN_PROPERTIES).enable(DeserializationFeature.FAIL_ON_TRAILING_TOKENS);
    }

    @GetMapping("/employee/learning-overview")
    ResponseEntity<?> overview() {
        return ok(admission.overview());
    }

    @GetMapping("/employee/bypassed-gaps")
    ResponseEntity<?> bypassed() {
        return ok(gaps.own());
    }

    @GetMapping("/employee/role-gaps")
    ResponseEntity<?> preview(@RequestParam String roleId, @RequestParam String levelId) {
        return ok(admission.preview(roleId, levelId));
    }

    @PostMapping("/employee/initial-pathway-requests")
    ResponseEntity<?> confirm(@RequestHeader("Idempotency-Key") String key, @RequestBody String body) {
        return receipt(admission.confirmHttp(key, parse(body, RequirementPathwayAdmissionService.Confirm.class)));
    }

    @GetMapping("/employee/initial-pathway-requests/{id}")
    ResponseEntity<?> status(@PathVariable UUID id) {
        return ok(view.own(id));
    }

    @PostMapping("/employee/initial-pathway-requests/{id}/retry")
    ResponseEntity<?> retry(@PathVariable UUID id, @RequestHeader("Idempotency-Key") String key) {
        return receipt(admission.retryHttp(id, key));
    }

    @GetMapping("/employee/pathway")
    ResponseEntity<?> current() {
        return ok(view.current().orElse(null));
    }

    @GetMapping("/employee/pathways/history")
    ResponseEntity<?> history(@RequestParam(defaultValue = "0") int offset, @RequestParam(defaultValue = "12") int limit) {
        return ok(view.history(offset, limit));
    }

    @GetMapping("/employee/pathways/{id}")
    ResponseEntity<?> own(@PathVariable UUID id) {
        return ok(view.own(id));
    }

    @GetMapping("/expert/initial-pathways")
    ResponseEntity<?> queue(@RequestParam(defaultValue = "0") int offset, @RequestParam(defaultValue = "20") int limit) {
        return ok(review.queue(offset, limit));
    }

    @GetMapping("/expert/initial-pathways/{id}")
    ResponseEntity<?> detail(@PathVariable UUID id) {
        return ok(review.detail(id));
    }

    @GetMapping("/expert/initial-pathways/{id}/validation")
    ResponseEntity<?> validate(@PathVariable UUID id) {
        return ok(review.detail(id).validation());
    }

    @PostMapping("/expert/initial-pathways/{id}/module-selection/check")
    ResponseEntity<?> checkSelection(@PathVariable UUID id, @RequestBody String body) {
        return ok(review.checkSelection(id, parse(body, RequirementPathwayReviewService.Selection.class)));
    }

    @PostMapping("/expert/initial-pathways/{id}/module-selection")
    ResponseEntity<?> saveSelection(@PathVariable UUID id, @RequestHeader("Idempotency-Key") String key, @RequestBody String body) {
        return receipt(review.saveSelectionHttp(id, key, parse(body, RequirementPathwayReviewService.Selection.class)));
    }

    @PostMapping("/expert/initial-pathways/{id}/confirmation")
    ResponseEntity<?> approve(@PathVariable UUID id, @RequestHeader("Idempotency-Key") String key, @RequestBody String body) {
        return receipt(review.approveHttp(id, key, parse(body, RequirementPathwayReviewService.Expected.class)));
    }

    @PostMapping("/expert/initial-pathways/{id}/rejection")
    ResponseEntity<?> reject(@PathVariable UUID id, @RequestHeader("Idempotency-Key") String key, @RequestBody String body) {
        return receipt(review.rejectHttp(id, key, parse(body, RequirementPathwayReviewService.Reject.class)));
    }

    @PostMapping("/expert/initial-pathways/{id}/bypasses")
    ResponseEntity<?> bypass(@PathVariable UUID id, @RequestHeader("Idempotency-Key") String key, @RequestBody String body) {
        return receipt(review.bypassHttp(id, key, parse(body, RequirementPathwayReviewService.Bypass.class)));
    }

    @PostMapping("/expert/initial-pathways/{id}/refresh")
    ResponseEntity<?> refresh(@PathVariable UUID id, @RequestHeader("Idempotency-Key") String key, @RequestBody String body) {
        return receipt(review.refreshHttp(id, key, parse(body, RequirementPathwayReviewService.Expected.class)));
    }

    private <T> T parse(String body, Class<T> type) {
        if (body.length() > 262144) {
            throw new InitialPathwayFailure(400, "INVALID_REQUEST");
        }
        try {
            var value = json.readerFor(type).with(DeserializationFeature.FAIL_ON_UNKNOWN_PROPERTIES).readValue(body);
            if (value == null) {
                throw new IllegalArgumentException();
            }
            return type.cast(value);
        } catch (Exception invalid) {
            throw new InitialPathwayFailure(400, "INVALID_REQUEST");
        }
    }

    private ResponseEntity<String> receipt(RequirementPathwayHttpReceipt result) {
        return ResponseEntity.status(result.status()).contentType(MediaType.APPLICATION_JSON).cacheControl(CacheControl.noStore())
            .body(result.responseJson());
    }

    private <T> ResponseEntity<T> ok(T value) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(value);
    }
}
