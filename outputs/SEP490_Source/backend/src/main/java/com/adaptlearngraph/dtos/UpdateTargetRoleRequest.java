package com.adaptlearngraph.dtos;

import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.util.List;
import java.util.Map;

public record UpdateTargetRoleRequest(
        @Size(min = 2, max = 128, message = "Role name must be between 2 and 128 characters")
        String name,

        String familyCode,

        String assignedExpertId,

        @Size(min = 2, max = 128, message = "Description must be between 2 and 128 characters")
        String description,

        List<String> responsibilities,

        @Pattern(regexp = "^(DRAFT|STAGED|SENT|SUBMITTED|REJECTED|ACTIVE|PUBLISHED|UNPUBLISHED)?$", message = "Status must be valid")
        String status,

        String version,

        List<Map<String, Object>> skillTargets,

        @Size(max = 520, message = "Revision feedback must be between 2 and 500 characters")
        String rejectionReason,

        List<String> levels,

        Map<String, List<String>> levelCompetencies,

        List<String> competencyIds,

        Map<String, String> levelDurations) {

    public UpdateTargetRoleRequest(
            String name,
            String assignedExpertId,
            String description,
            List<String> responsibilities,
            String status,
            String version,
            List<Map<String, Object>> skillTargets,
            String rejectionReason,
            List<String> levels,
            Map<String, List<String>> levelCompetencies,
            List<String> competencyIds,
            Map<String, String> levelDurations) {
        this(name, "", assignedExpertId, description, responsibilities, status, version, skillTargets, rejectionReason, levels, levelCompetencies, competencyIds, levelDurations);
    }

    public UpdateTargetRoleRequest(
            String name,
            String assignedExpertId,
            String description,
            List<String> responsibilities,
            String status,
            String version,
            List<Map<String, Object>> skillTargets,
            String rejectionReason,
            List<String> levels,
            Map<String, List<String>> levelCompetencies,
            List<String> competencyIds) {
        this(name, assignedExpertId, description, responsibilities, status, version, skillTargets, rejectionReason, levels, levelCompetencies, competencyIds, null);
    }

    public UpdateTargetRoleRequest(
            String name,
            String assignedExpertId,
            String description,
            List<String> responsibilities,
            String status,
            String version,
            List<Map<String, Object>> skillTargets,
            String rejectionReason,
            List<String> levels) {
        this(name, assignedExpertId, description, responsibilities, status, version, skillTargets, rejectionReason, levels, null, null, null);
    }

    public UpdateTargetRoleRequest(
            String name,
            String assignedExpertId,
            String description,
            List<String> responsibilities,
            String status,
            String version,
            List<Map<String, Object>> skillTargets,
            String rejectionReason) {
        this(name, assignedExpertId, description, responsibilities, status, version, skillTargets, rejectionReason, null);
    }

    public UpdateTargetRoleRequest(
            String name,
            String assignedExpertId,
            String description,
            List<String> responsibilities,
            String status,
            String version,
            List<Map<String, Object>> skillTargets) {
        this(name, assignedExpertId, description, responsibilities, status, version, skillTargets, null, null);
    }

    public UpdateTargetRoleRequest(
            String name,
            String assignedExpertId,
            String description,
            String status,
            String version,
            List<Map<String, Object>> skillTargets,
            String rejectionReason) {
        this(name, assignedExpertId, description, List.of(), status, version, skillTargets, rejectionReason, null);
    }

    public UpdateTargetRoleRequest(
            String name,
            String assignedExpertId,
            String description,
            String status,
            String version,
            List<Map<String, Object>> skillTargets) {
        this(name, assignedExpertId, description, List.of(), status, version, skillTargets, null);
    }

    public UpdateTargetRoleRequest(
            String name,
            String assignedExpertId,
            String description,
            String status) {
        this(name, assignedExpertId, description, List.of(), status, null, null, null);
    }

    public UpdateTargetRoleRequest(
            String name,
            String assignedExpertId,
            String description) {
        this(name, assignedExpertId, description, List.of(), null, null, null, null);
    }
}
