package com.adaptlearngraph.apis;

import com.adaptlearngraph.endpoints.ApiEndpoints;
import com.adaptlearngraph.services.RuleAssessmentAttemptService;
import com.adaptlearngraph.services.RuleAssessmentAttemptService.*;
import com.adaptlearngraph.services.AssessmentPolicyService.Failure;
import com.fasterxml.jackson.databind.*;
import java.util.*;
import org.springframework.boot.autoconfigure.condition.*;
import org.springframework.context.annotation.Profile;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;

/** Workspace replacement of the old IRT controllers; their profiles are explicitly disjoint. */
@RestController
@Profile("local & workspace-baseline & !prod & !local-baseline-demo")
@ConditionalOnWebApplication(type=ConditionalOnWebApplication.Type.SERVLET)
@ConditionalOnProperty(name="assessment.baseline.workspace.enabled",havingValue="true")
@RequestMapping(value=ApiEndpoints.ADAPTIVE_ATTEMPT,produces="application/json")
public final class RuleAssessmentController {
    private final RuleAssessmentAttemptService attempts;
    private final ObjectMapper json;
    private final com.adaptlearngraph.repository.OrganizationMembershipJpaRepository members;
    public RuleAssessmentController(RuleAssessmentAttemptService attempts,ObjectMapper json,com.adaptlearngraph.repository.OrganizationMembershipJpaRepository members) {
        this.members=members;this.attempts=attempts;this.json=json.copy().enable(com.fasterxml.jackson.core.JsonParser.Feature.STRICT_DUPLICATE_DETECTION)
                .enable(DeserializationFeature.FAIL_ON_UNKNOWN_PROPERTIES).enable(DeserializationFeature.FAIL_ON_TRAILING_TOKENS);
    }
    @PostMapping(consumes="application/json") public ResponseEntity<View> start(@RequestHeader("Idempotency-Key") UUID key,@RequestBody String body) {
        return ok(attempts.start(decode(body,Start.class),key));
    }
    @GetMapping("/{id}") public ResponseEntity<View> resume(@PathVariable UUID id){return ok(attempts.resume(id));}
    @GetMapping("/context") public ResponseEntity<View> context(@RequestParam(required=false) UUID selectionId,@RequestParam(defaultValue="0") long selectionRevision,
            @RequestParam String purpose,@RequestParam(required=false) UUID stepId,
            @RequestParam(required=false) String moduleId,@RequestParam(required=false) Integer moduleRevision){
        return ok(attempts.latestHttp(purpose,selectionId,selectionRevision,stepId,moduleId,moduleRevision));
    }
    @GetMapping("/skill-scope/history") public ResponseEntity<SkillHistory> skillScope(@RequestParam(required=false) String skillId,
            @RequestParam(required=false) String knowledgeLevel,@RequestParam(required=false) String skillVersion,
            @RequestParam(required=false) String moduleId,@RequestParam(required=false) Integer moduleRevision,
            @RequestParam(defaultValue="0") int page,@RequestParam(defaultValue="20") int size,@RequestParam(defaultValue="INDEPENDENT") String learningContext) {
        attempts.authorize();
        boolean bySkill=skillId!=null || knowledgeLevel!=null || skillVersion!=null;
        if(bySkill) {
            if(skillId==null || knowledgeLevel==null || skillVersion==null || moduleId!=null || moduleRevision!=null)throw new Failure(400,"INVALID_REQUEST");
            return ok(attempts.skillHistory(skillId,knowledgeLevel,skillVersion,page,size));
        }
        if(moduleId==null || moduleRevision==null)throw new Failure(400,"INVALID_REQUEST");
        return ok(attempts.moduleSkillHistory(moduleId,moduleRevision,page,size,learningContext));
    }
    @GetMapping("/{id}/result") public ResponseEntity<View> result(@PathVariable UUID id){return ok(attempts.resume(id));}
    @GetMapping("/history") public ResponseEntity<List<View>> history(@RequestParam(defaultValue="0") int page,@RequestParam(defaultValue="20") int size,
            @RequestParam(required=false) String moduleId,@RequestParam(required=false) Integer moduleRevision,@RequestParam(required=false) String purpose) {
        return ok(attempts.history(page,size,moduleId,moduleRevision,purpose));
    }
    @PostMapping(value="/{id}/answers",consumes="application/json") public ResponseEntity<View> answer(@PathVariable UUID id,
            @RequestHeader("Idempotency-Key") UUID key,@RequestBody String body){return ok(attempts.answer(id,decode(body,Answer.class),key));}
    private boolean allowed(com.adaptlearngraph.services.RoleBaselineFlow.Actor actor){return members.autoFillEmployee(actor.organizationId(),actor.learnerId());}
    private boolean lotusAllowed(com.adaptlearngraph.services.RoleBaselineFlow.Actor actor) {
        return members.lotusDemoAutoFillEmployee(actor.organizationId(),actor.learnerId());
    }
    @GetMapping("/auto-fill-access")
    public ResponseEntity<Boolean> autoFillAccess(@RequestParam(required=false) UUID attemptId) {
        return ok(attempts.autoFillAllowed(this::allowed)
                || attemptId!=null && attempts.lotusAutoFillAllowed(attemptId,this::lotusAllowed));
    }
    @PostMapping(value="/{id}/auto-fill",consumes="application/json") public ResponseEntity<View> autoFill(@PathVariable UUID id,@RequestHeader("Idempotency-Key") UUID key,@RequestBody String body){return ok(attempts.autoFill(id,decode(body,Submit.class).expectedRevision(),key,this::allowed,this::lotusAllowed));}
    public record Submit(long expectedRevision) {}
    @PostMapping(value="/{id}/submit",consumes="application/json") public ResponseEntity<View> submit(@PathVariable UUID id,
            @RequestHeader("Idempotency-Key") UUID key,@RequestBody String body){return ok(attempts.submit(id,decode(body,Submit.class).expectedRevision(),key));}
    private <T>T decode(String body,Class<T> type) {
        attempts.authorize();if(body==null || body.length()>4096)throw new Failure(400,"INVALID_REQUEST");
        try{T command=json.readValue(body,type);if(command==null)throw new Failure(400,"INVALID_REQUEST");return command;}
        catch(java.io.IOException invalid){throw new Failure(400,"INVALID_REQUEST");}
    }
    private <T>ResponseEntity<T> ok(T value){return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(value);}
    @ExceptionHandler(com.adaptlearngraph.services.ModuleAuthoringService.Failure.class)
    ResponseEntity<Map<String,Object>> moduleAccess(com.adaptlearngraph.services.ModuleAuthoringService.Failure f) {
        return failure(new Failure(f.status(),f.status()==401?"UNAUTHENTICATED":f.status()==403?"FORBIDDEN":"MODULE_UNAVAILABLE"));
    }
    @ExceptionHandler(Failure.class) ResponseEntity<Map<String,Object>> failure(Failure f){return ResponseEntity.status(f.status).cacheControl(CacheControl.noStore()).body(Map.of("code",f.code,"details",f.details));}
    @ExceptionHandler(com.adaptlearngraph.services.RoleBaselineFlow.Failure.class) ResponseEntity<Map<String,Object>> selection(com.adaptlearngraph.services.RoleBaselineFlow.Failure f){return failure(new Failure(f.status,f.code));}
    @ExceptionHandler(com.adaptlearngraph.services.AdaptiveAttemptUseCase.Failure.class) ResponseEntity<Map<String,Object>> identity(com.adaptlearngraph.services.AdaptiveAttemptUseCase.Failure f){return failure(new Failure(switch(f.code()){case UNAUTHENTICATED->401;case FORBIDDEN->403;default->503;},f.code().name()));}
    @ExceptionHandler({org.springframework.dao.DataAccessException.class,IllegalStateException.class}) ResponseEntity<Map<String,Object>> unavailable(Exception f){return failure(new Failure(503,"DEPENDENCY_UNAVAILABLE"));}
    @ExceptionHandler({IllegalArgumentException.class,org.springframework.web.bind.MissingRequestHeaderException.class,
            org.springframework.web.method.annotation.MethodArgumentTypeMismatchException.class,
            org.springframework.http.converter.HttpMessageNotReadableException.class}) ResponseEntity<Map<String,Object>> invalid(Exception f){return failure(new Failure(400,"INVALID_REQUEST"));}
}
