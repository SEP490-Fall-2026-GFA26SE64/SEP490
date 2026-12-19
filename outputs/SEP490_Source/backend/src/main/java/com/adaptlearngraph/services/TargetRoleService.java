package com.adaptlearngraph.services;

import com.adaptlearngraph.exception.DuplicateTargetRoleException;
import com.adaptlearngraph.dtos.CreateTargetRoleCommand;
import com.adaptlearngraph.dtos.TargetRoleFilter;
import com.adaptlearngraph.dtos.UpdateTargetRoleCommand;
import com.adaptlearngraph.repository.TargetRoleRepository;
import com.adaptlearngraph.entities.domain.RoleStatus;
import com.adaptlearngraph.entities.domain.TargetRole;
import com.adaptlearngraph.entities.domain.TargetRoleId;

import java.util.List;
import java.util.Objects;
import java.util.Optional;

public class TargetRoleService implements CreateTargetRoleUseCase, ViewTargetRolesUseCase, ManageTargetRoleUseCase {
    private final TargetRoleRepository targetRoleRepository;

    public TargetRoleService(TargetRoleRepository targetRoleRepository) {
        this.targetRoleRepository = Objects.requireNonNull(targetRoleRepository, "targetRoleRepository cannot be null");
    }

    @Override
    public TargetRole createTargetRole(CreateTargetRoleCommand command) {
        Objects.requireNonNull(command, "command cannot be null");
        validateLength("Role title", command.name());
        if (command.description() != null) {
            validateLength("Role description", command.description());
        }
        String normalizedCode = command.code() != null ? command.code().trim().toUpperCase() : "";
        String version = command.version() != null && !command.version().isBlank() ? command.version().trim() : "1.0";
        if (targetRoleRepository.existsByOrganizationIdAndCodeAndVersion(command.organizationId(), normalizedCode, version)) {
            throw new DuplicateTargetRoleException(command.organizationId(), normalizedCode);
        }

        TargetRole targetRole = TargetRole.createNew(
                command.organizationId(),
                command.code(),
                command.name(),
                command.familyCode(),
                command.assignedExpertId(),
                command.description(),
                command.responsibilities(),
                version,
                command.status(),
                command.skillTargets(),
                command.levels(),
                command.levelCompetencies(),
                command.competencyIds(),
                command.levelDurations());

        return targetRoleRepository.save(targetRole);
    }

    @Override
    public List<TargetRole> listTargetRoles(String organizationId, TargetRoleFilter filter) {
        Objects.requireNonNull(organizationId, "organizationId cannot be null");
        TargetRoleFilter safeFilter = filter != null ? filter : TargetRoleFilter.empty();
        return targetRoleRepository.findByOrganizationId(organizationId, safeFilter);
    }

    @Override
    public Optional<TargetRole> getTargetRole(String organizationId, TargetRoleId roleId) {
        Objects.requireNonNull(organizationId, "organizationId cannot be null");
        Objects.requireNonNull(roleId, "roleId cannot be null");
        return targetRoleRepository.findById(organizationId, roleId);
    }

    @Override
    public Optional<TargetRole> updateTargetRole(UpdateTargetRoleCommand command) {
        Objects.requireNonNull(command, "command cannot be null");
        if (command.name() != null) {
            validateLength("Role title", command.name());
        }
        if (command.description() != null && !command.description().isBlank()) {
            validateLength("Role description", command.description());
        }
        if (command.rejectionReason() != null && !command.rejectionReason().isEmpty()) {
            validateFeedbackLength(command.rejectionReason());
        }
        Optional<TargetRole> existingOpt = targetRoleRepository.findById(command.organizationId(), command.roleId());
        if (existingOpt.isEmpty()) {
            return Optional.empty();
        }

        TargetRole existing = existingOpt.get();
        TargetRole updated = existing.updateDetails(
                command.name(),
                command.familyCode() != null && !command.familyCode().isBlank() ? command.familyCode() : existing.getFamilyCode(),
                command.assignedExpertId(),
                command.description(),
                command.responsibilities(),
                command.status(),
                command.version(),
                command.skillTargets(),
                command.rejectionReason(),
                command.levels(),
                command.levelCompetencies(),
                command.competencyIds(),
                command.levelDurations());

        return Optional.of(targetRoleRepository.save(updated));
    }

    @Override
    public boolean deleteTargetRole(String organizationId, TargetRoleId roleId) {
        Objects.requireNonNull(organizationId, "organizationId cannot be null");
        Objects.requireNonNull(roleId, "roleId cannot be null");
        Optional<TargetRole> existingOpt = targetRoleRepository.findById(organizationId, roleId);
        if (existingOpt.isEmpty()) {
            return false;
        }

        TargetRole existing = existingOpt.get();
        if (existing.getStatus() == RoleStatus.STAGED || existing.isStaffingEnabled()) {
            throw new IllegalArgumentException("Staged target roles cannot be deleted to preserve workforce staffing integrity.");
        }

        // L&D Managers have the privilege to delete target roles (both DRAFT and PUBLISHED/ACTIVE)
        targetRoleRepository.deleteById(organizationId, roleId);
        return true;
    }

    private static void validateLength(String field, String value) {
        String trimmed = value == null ? "" : value.trim();
        if (trimmed.length() < 2 || trimmed.length() > 128) {
            throw new IllegalArgumentException(field + " must be between 2 and 128 characters.");
        }
    }

    private static void validateFeedbackLength(String rejectionReason) {
        String body = rejectionReason.trim();
        if (body.startsWith("[LD_MANAGER]:")) {
            body = body.substring("[LD_MANAGER]:".length()).trim();
        } else if (body.startsWith("[EXPERT]:")) {
            body = body.substring("[EXPERT]:".length()).trim();
        }
        if (body.length() < 2 || body.length() > 500) {
            throw new IllegalArgumentException("Revision feedback must be between 2 and 500 characters.");
        }
    }
}
