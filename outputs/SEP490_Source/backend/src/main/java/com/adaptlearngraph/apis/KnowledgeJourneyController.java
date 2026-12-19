package com.adaptlearngraph.apis;

import com.adaptlearngraph.endpoints.ApiEndpoints;
import com.adaptlearngraph.services.KnowledgeJourneyService;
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
@RequestMapping(ApiEndpoints.CURRENT_ROLE_FLOW + "/knowledge-profile/journey")
public final class KnowledgeJourneyController {
    private final KnowledgeJourneyService service;

    public KnowledgeJourneyController(KnowledgeJourneyService service) {
        this.service = service;
    }

    @GetMapping public ResponseEntity<KnowledgeJourneyService.Page> read(@RequestParam(defaultValue = "0") int page) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(service.read(page));
    }
}
