package com.adaptlearngraph.exception;

import java.util.List;

/** Error contract shared by current rule-based assessments and policy editing. */
public final class AssessmentFailure extends RuntimeException {
    public final int status;
    public final String code;
    public final List<?> details;

    public AssessmentFailure(int status, String code) {
        this(status, code, List.of());
    }

    public AssessmentFailure(int status, String code, List<?> details) {
        super(code);
        this.status = status;
        this.code = code;
        this.details = List.copyOf(details);
    }
}
