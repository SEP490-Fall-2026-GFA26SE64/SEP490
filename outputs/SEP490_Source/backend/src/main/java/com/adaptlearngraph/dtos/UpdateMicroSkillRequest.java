package com.adaptlearngraph.dtos;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record UpdateMicroSkillRequest(
        @NotBlank(message = "name cannot be blank")
        @Size(min = 2, max = 128, message = "name must be between 2 and 128 characters")
        String name,

        @NotBlank(message = "description cannot be blank")
        @Size(min = 2, max = 128, message = "description must be between 2 and 128 characters")
        String description,

        SkillStatusDto status,
        String expectedVersion,
        java.util.List<String> moduleOnlyKnowledgeLevels,
        java.util.List<String> certificateOnlyKnowledgeLevels,
        java.util.List<String> foundationOutcomeCodes,
        java.util.List<String> intermediateOutcomeCodes,
        java.util.List<String> advancedOutcomeCodes,
        String code,
        String departmentId,
        String departmentName,
        String jobPositionCode,
        String jobPositionTitle) {
    public UpdateMicroSkillRequest(String name, String description, SkillStatusDto status) {
        this(name, description, status, null, null, null, null, null, null, null, null, null, null, null);
    }
    public UpdateMicroSkillRequest(String name, String description, SkillStatusDto status, String expectedVersion,
            java.util.List<String> moduleOnlyKnowledgeLevels, java.util.List<String> certificateOnlyKnowledgeLevels,
            java.util.List<String> foundationOutcomeCodes, java.util.List<String> intermediateOutcomeCodes,
            java.util.List<String> advancedOutcomeCodes) {
        this(name, description, status, expectedVersion, moduleOnlyKnowledgeLevels, certificateOnlyKnowledgeLevels,
                foundationOutcomeCodes, intermediateOutcomeCodes, advancedOutcomeCodes, null, null, null, null, null);
    }
    public com.adaptlearngraph.entities.domain.SkillProvision provision() {
        return com.adaptlearngraph.entities.domain.SkillProvision.optional(moduleOnlyKnowledgeLevels, certificateOnlyKnowledgeLevels,
                foundationOutcomeCodes, intermediateOutcomeCodes, advancedOutcomeCodes);
    }
}
