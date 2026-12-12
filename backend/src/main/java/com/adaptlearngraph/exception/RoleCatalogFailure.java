package com.adaptlearngraph.exception;

/** Catalog access failures used by the current Role flow. */
public final class RoleCatalogFailure extends RuntimeException {
    public enum Code {
        INVALID_REQUEST, UNAUTHENTICATED, FORBIDDEN, NOT_FOUND, SELECTION_UNAVAILABLE,
        BLUEPRINT_UNAVAILABLE, CONFIGURATION_UPDATE_REQUIRED, BLUEPRINT_STALE, INFEASIBLE_SCOPE, POLICY_UNAVAILABLE,
        ALLOWANCE_CLOSED, IDEMPOTENCY_CONFLICT, VERSION_CONFLICT, DEPENDENCY_UNAVAILABLE, ASSESSMENT_POLICY_UNAVAILABLE,
        ATTEMPT_CLOSED, DEADLINE_REACHED, ANSWER_NOT_PRESENTED, INVALID_OPTION, MINIMUM_EVIDENCE_NOT_MET
    }

    private final Code code;

    public RoleCatalogFailure(Code code) {
        super("Adaptive baseline: " + code);
        this.code = code;
    }

    public Code code() {
        return code;
    }
}
