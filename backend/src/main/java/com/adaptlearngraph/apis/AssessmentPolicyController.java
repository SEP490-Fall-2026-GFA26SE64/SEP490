package com.adaptlearngraph.apis;

import com.adaptlearngraph.endpoints.ApiEndpoints;
import com.adaptlearngraph.exception.AssessmentFailure;
import com.adaptlearngraph.services.ScopedAssessmentPolicyService;
import com.fasterxml.jackson.databind.DeserializationFeature;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.io.IOException;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.boot.autoconfigure.condition.ConditionalOnWebApplication;
import org.springframework.context.annotation.Profile;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@Profile("local & workspace-baseline & !local-baseline-demo & !prod")
@ConditionalOnWebApplication(type = ConditionalOnWebApplication.Type.SERVLET)
@ConditionalOnProperty(name = "assessment.baseline.workspace.enabled", havingValue = "true")
@RequestMapping(ApiEndpoints.SCOPED_ASSESSMENT_POLICY)
public final class AssessmentPolicyController {
    private final ScopedAssessmentPolicyService rules;
    private final ObjectMapper mapper;

    public AssessmentPolicyController(ScopedAssessmentPolicyService rules,
        ObjectMapper mapper) {
        this.rules = rules;
        this.mapper = mapper;
    }

    @GetMapping("/{purpose}/scopes")
    public ResponseEntity<?> directory(
        @PathVariable String purpose,
        @RequestParam(defaultValue = "") String search,
        @RequestParam(defaultValue = "") String owner,
        @RequestParam(defaultValue = "") String level,
        @RequestParam(defaultValue = "") String status,
        @RequestParam(defaultValue = "0") int page,
        @RequestParam(defaultValue = "20") int size
    ) {
        return response(rules.directoryHttp(purpose, search, owner, level, status, page, size));
    }

    @PostMapping("/SKILL_ASSESSMENT/bulk/preview")
    public ResponseEntity<?> previewBulk(jakarta.servlet.http.HttpServletRequest request) {
        return response(rules.previewBulk(decodeRules("SKILL_ASSESSMENT", request, ScopedAssessmentPolicyService.BulkPreview.class)));
    }

    @PostMapping("/SKILL_ASSESSMENT/bulk")
    public ResponseEntity<?> saveBulk(jakarta.servlet.http.HttpServletRequest request) {
        return response(rules.saveBulk(decodeRules("SKILL_ASSESSMENT", request, ScopedAssessmentPolicyService.BulkSave.class)));
    }

    @GetMapping("/{purpose}/scopes/{key}")
    public ResponseEntity<?> workspace(
        @PathVariable String purpose,
        @PathVariable String key,
        @RequestParam(defaultValue = "0") int page,
        @RequestParam(defaultValue = "20") int size
    ) {
        return response(rules.readHttp(purpose, key, page, size));
    }

    @PostMapping("/{purpose}/scopes/{key}/draft")
    public ResponseEntity<?> create(
        @PathVariable String purpose,
        @PathVariable String key,
        jakarta.servlet.http.HttpServletRequest request
    ) {
        return response(rules.createHttp(purpose, key, decodeRules(purpose, request, ScopedAssessmentPolicyService.Create.class)));
    }

    @PutMapping("/{purpose}/scopes/{key}/draft")
    public ResponseEntity<?> save(
        @PathVariable String purpose,
        @PathVariable String key,
        jakarta.servlet.http.HttpServletRequest request
    ) {
        return response(rules.saveHttp(purpose, key, decodeRules(purpose, request, ScopedAssessmentPolicyService.Save.class)));
    }

    @PutMapping("/{purpose}/scopes/{key}/draft/editor")
    public ResponseEntity<?> saveEditor(
        @PathVariable String purpose,
        @PathVariable String key,
        jakarta.servlet.http.HttpServletRequest request
    ) {
        return response(rules.saveEditorHttp(purpose, key, decodeRules(purpose, request, ScopedAssessmentPolicyService.SaveEditor.class)));
    }

    @PostMapping("/{purpose}/scopes/{key}/activation")
    public ResponseEntity<?> activate(
        @PathVariable String purpose,
        @PathVariable String key,
        jakarta.servlet.http.HttpServletRequest request
    ) {
        return response(rules.activateHttp(purpose, key, decodeRules(purpose, request, ScopedAssessmentPolicyService.Activate.class)));
    }

    @PostMapping("/{purpose}/scopes/{key}/completion")
    public ResponseEntity<?> complete(
        @PathVariable String purpose,
        @PathVariable String key,
        jakarta.servlet.http.HttpServletRequest request
    ) {
        return response(rules.completeHttp(purpose, key, decodeRules(purpose, request, ScopedAssessmentPolicyService.Complete.class)));
    }

    @PostMapping("/{purpose}/scopes/{key}/abandonment")
    public ResponseEntity<?> abandon(
        @PathVariable String purpose,
        @PathVariable String key,
        jakarta.servlet.http.HttpServletRequest request
    ) {
        return response(rules.abandonHttp(purpose, key, decodeRules(purpose, request, ScopedAssessmentPolicyService.Abandon.class)));
    }

    private <T> T decodeRules(String purpose, jakarta.servlet.http.HttpServletRequest request, Class<T> type) {
        rules.authorizeHttp(purpose);
        try {
            byte[] bytes = request.getInputStream().readNBytes(262145);
            if (bytes.length > 262144) {
                throw new AssessmentFailure(400, "INVALID_REQUEST");
            }
            T value = mapper.readerFor(type).with(DeserializationFeature.FAIL_ON_MISSING_CREATOR_PROPERTIES)
                .with(DeserializationFeature.FAIL_ON_UNKNOWN_PROPERTIES)
                .without(DeserializationFeature.ACCEPT_FLOAT_AS_INT).readValue(bytes);
            if (value == null) {
                throw new AssessmentFailure(400, "INVALID_REQUEST");
            }
            return value;
        } catch (IOException invalid) {
            throw new AssessmentFailure(400, "INVALID_REQUEST");
        }
    }

    private <T> ResponseEntity<T> response(T value) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(value);
    }
}
