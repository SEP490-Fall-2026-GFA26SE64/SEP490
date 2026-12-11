package com.adaptlearngraph.apis;

import com.adaptlearngraph.services.DemoCheckpointService;
import java.util.Map;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Profile;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;

@RestController
@Profile("local & !prod")
@ConditionalOnProperty(name="demo.checkpoint.enabled",havingValue="true")
@RequestMapping("/api/v1/demo/checkpoint")
public final class DemoCheckpointController {
    private final DemoCheckpointService service;
    public DemoCheckpointController(DemoCheckpointService service){this.service=service;}
    @PostMapping("/seed-members") public ResponseEntity<?> members(@RequestHeader("X-Demo-Capture-Token") String token) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(service.seedMembers(token));
    }
    @PostMapping("/capture") public ResponseEntity<?> capture(@RequestHeader("X-Demo-Capture-Token") String token){service.capture(token);return status();}
    public record BaselineCheckpoint(java.util.UUID baselineAttemptId) {}
    @PostMapping("/capture-baseline") public ResponseEntity<?> baseline(@RequestHeader("X-Demo-Capture-Token") String token,@RequestBody BaselineCheckpoint input){service.captureBaseline(token,input.baselineAttemptId());return status();}
    @GetMapping("/status") public ResponseEntity<?> status(){return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(service.status());}
    @ExceptionHandler(SecurityException.class) public ResponseEntity<?> denied(){return ResponseEntity.status(403).body(Map.of("code","FORBIDDEN"));}
    @ExceptionHandler(IllegalStateException.class) public ResponseEntity<?> incomplete(IllegalStateException failure){return ResponseEntity.status(409).body(Map.of("code","CHECKPOINT_INCOMPLETE","message",failure.getMessage()));}
}
