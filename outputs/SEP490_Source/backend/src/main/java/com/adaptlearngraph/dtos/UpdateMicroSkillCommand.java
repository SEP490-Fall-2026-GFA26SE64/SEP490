package com.adaptlearngraph.dtos;

import com.adaptlearngraph.entities.domain.SkillStatus;

public record UpdateMicroSkillCommand(
        String organizationId,
        String skillId,
        String name,
        String description,
        SkillStatus status,
        com.adaptlearngraph.entities.domain.SkillProvision provision,
        String expectedVersion,
        String code,
        String departmentId,
        String departmentName,
        String jobPositionCode,
        String jobPositionTitle) {
    public UpdateMicroSkillCommand(String organizationId, String skillId, String name, String description, SkillStatus status) {
        this(organizationId, skillId, name, description, status, null, null, null, null, null, null, null);
    }
    public UpdateMicroSkillCommand(String organizationId, String skillId, String name, String description, SkillStatus status,
            com.adaptlearngraph.entities.domain.SkillProvision provision, String expectedVersion) {
        this(organizationId, skillId, name, description, status, provision, expectedVersion, null, null, null, null, null);
    }
}
