package com.adaptlearngraph.apis;

import com.adaptlearngraph.endpoints.ApiEndpoints;
import com.adaptlearngraph.services.RuleKnowledgeProfileService;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Profile;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@Profile("local & workspace-baseline & !prod & !local-baseline-demo")
@ConditionalOnProperty(name = "assessment.baseline.workspace.enabled", havingValue = "true")
@RequestMapping(ApiEndpoints.CURRENT_ROLE_FLOW + "/knowledge-profile")
public final class RuleKnowledgeProfileController {
    private final RuleKnowledgeProfileService profiles;

    public RuleKnowledgeProfileController(RuleKnowledgeProfileService profiles) {
        this.profiles = profiles;
    }

    @GetMapping public ResponseEntity<RuleKnowledgeProfileService.Page> read(@RequestParam(defaultValue = "ALL") String kind,
        @RequestParam(defaultValue = "0") int page, @RequestParam(required = false) String skillId) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(profiles.read(kind, page, skillId));
    }

    public ResponseEntity<RuleKnowledgeProfileService.Page> read(String kind, int page) {
        return read(kind, page, null);
    }
}
