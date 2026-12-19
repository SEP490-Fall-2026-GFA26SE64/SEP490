package com.adaptlearngraph.apis;

import com.adaptlearngraph.exception.AssessmentFailure;
import com.adaptlearngraph.services.SharedSkillAssessmentService;
import com.fasterxml.jackson.core.JsonParser;
import com.fasterxml.jackson.databind.DeserializationFeature;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.servlet.http.HttpServletRequest;
import java.io.IOException;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.boot.autoconfigure.condition.ConditionalOnWebApplication;
import org.springframework.context.annotation.Profile;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@Profile("local & workspace-baseline & !prod & !local-baseline-demo")
@ConditionalOnWebApplication(type = ConditionalOnWebApplication.Type.SERVLET)
@ConditionalOnProperty(name = "assessment.baseline.workspace.enabled", havingValue = "true")
@RequestMapping("/api/v1/assessment-policies/SKILL_ASSESSMENT/shared")
public final class SharedSkillAssessmentController {
    private final SharedSkillAssessmentService configurations;
    private final ObjectMapper mapper;

    public SharedSkillAssessmentController(SharedSkillAssessmentService configurations, ObjectMapper mapper) {
        this.configurations = configurations;
        this.mapper = mapper.copy().enable(JsonParser.Feature.STRICT_DUPLICATE_DETECTION).enable(DeserializationFeature.FAIL_ON_TRAILING_TOKENS);
    }

    @GetMapping public ResponseEntity<?> read(@RequestParam(defaultValue = "0") int page, @RequestParam(defaultValue = "") String search,
        @RequestParam(defaultValue = "latest") String sort) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(configurations.read(page, search, sort));
    }

    @PostMapping("/commands")
    public ResponseEntity<?> command(HttpServletRequest request) {
        configurations.authorize();
        try {
            byte[] bytes = request.getInputStream().readNBytes(262145);
            if (bytes.length > 262144) {
                throw new AssessmentFailure(400, "INVALID_REQUEST");
            }
            var command = mapper.readerFor(SharedSkillAssessmentService.Command.class).with(DeserializationFeature.FAIL_ON_MISSING_CREATOR_PROPERTIES)
                .with(DeserializationFeature.FAIL_ON_UNKNOWN_PROPERTIES).without(DeserializationFeature.ACCEPT_FLOAT_AS_INT).readValue(bytes);
            return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(configurations.command((SharedSkillAssessmentService.Command) command));
        } catch (IOException invalid) {
            throw new AssessmentFailure(400, "INVALID_REQUEST");
        }
    }
}
