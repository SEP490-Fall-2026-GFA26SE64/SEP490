package com.adaptlearngraph.services;

import com.adaptlearngraph.repository.DemoCheckpointStore;
import java.util.Map;
import java.util.UUID;

/** Application boundary for the existing opt-in local checkpoint workflow. */
public final class DemoCheckpointService {
    private final DemoCheckpointStore store;
    private final BrightpathDemoMembers members;

    public DemoCheckpointService(DemoCheckpointStore store, BrightpathDemoMembers members) {
        this.store = store;
        this.members = members;
    }

    public Map<String, Object> seedMembers(String token) {
        store.authorizeFixture(token);
        if (!"NOT_CAPTURED".equals(store.state())) {
            throw new IllegalStateException("Preserve captured checkpoint");
        }
        return Map.of("created", members.seed(), "provenance", "BRIGHTPATH_SECTION_3_FIXTURE");
    }

    public void capture(String token) {
        store.capture(token);
    }

    public void captureBaseline(String token, UUID attemptId) {
        store.captureBaseline(token, attemptId);
    }

    public Map<String, String> status() {
        return Map.of("checkpoint", store.checkpoint(), "state", store.state());
    }
}
