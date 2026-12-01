package com.adaptlearngraph.dtos;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record CreateMicroSkillRequest(
        @NotBlank(message = "Micro-skill code is required")
        @Size(min = 2, max = 64, message = "Micro-skill code must be between 2 and 64 characters")
        @Pattern(regexp = "^[A-Za-z0-9_-]+$", message = "Micro-skill code must only contain letters, numbers, hyphens, and underscores")
        String code,

        @NotBlank(message = "Micro-skill name is required")
        @Size(min = 2, max = 128, message = "Micro-skill name must be between 2 and 128 characters")
        String name,

        @NotBlank(message = "Micro-skill description is required")
        @Size(min = 2, max = 128, message = "Description must be between 2 and 128 characters")
        String description,
        java.util.List<String> moduleOnlyKnowledgeLevels,
        java.util.List<String> certificateOnlyKnowledgeLevels,
        java.util.List<String> foundationOutcomeCodes,
        java.util.List<String> intermediateOutcomeCodes,
        java.util.List<String> advancedOutcomeCodes,
        String departmentId,
        String departmentName,
        String jobPositionCode,
        String jobPositionTitle) {
    public CreateMicroSkillRequest(String code, String name, String description) {
        this(code, name, description, null, null, null, null, null, null, null, null, null);
    }
    public CreateMicroSkillRequest(String code, String name, String description,
            java.util.List<String> moduleOnlyKnowledgeLevels,
            java.util.List<String> certificateOnlyKnowledgeLevels,
            java.util.List<String> foundationOutcomeCodes,
            java.util.List<String> intermediateOutcomeCodes,
            java.util.List<String> advancedOutcomeCodes) {
        this(code, name, description, moduleOnlyKnowledgeLevels, certificateOnlyKnowledgeLevels,
                foundationOutcomeCodes, intermediateOutcomeCodes, advancedOutcomeCodes, null, null, null, null);
    }
    public com.adaptlearngraph.entities.domain.SkillProvision provision() {
        return com.adaptlearngraph.entities.domain.SkillProvision.optional(moduleOnlyKnowledgeLevels, certificateOnlyKnowledgeLevels,
                foundationOutcomeCodes, intermediateOutcomeCodes, advancedOutcomeCodes);
    }
}
