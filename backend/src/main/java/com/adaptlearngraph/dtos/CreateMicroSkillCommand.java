package com.adaptlearngraph.dtos;

public record CreateMicroSkillCommand(
        String organizationId,
        String code,
        String name,
        String description,
        com.adaptlearngraph.entities.domain.SkillProvision provision,
        String departmentId,
        String departmentName,
        String jobPositionCode,
        String jobPositionTitle) {
    public CreateMicroSkillCommand(String organizationId, String code, String name, String description) {
        this(organizationId, code, name, description, null, null, null, null, null);
    }
    public CreateMicroSkillCommand(String organizationId, String code, String name, String description,
            com.adaptlearngraph.entities.domain.SkillProvision provision) {
        this(organizationId, code, name, description, provision, null, null, null, null);
    }
}
