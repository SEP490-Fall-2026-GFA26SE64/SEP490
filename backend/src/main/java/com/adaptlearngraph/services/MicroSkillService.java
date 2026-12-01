package com.adaptlearngraph.services;

import com.adaptlearngraph.exception.DuplicateMicroSkillException;
import com.adaptlearngraph.dtos.CreateMicroSkillCommand;
import com.adaptlearngraph.dtos.UpdateMicroSkillCommand;
import com.adaptlearngraph.repository.MicroSkillRepository;
import com.adaptlearngraph.entities.domain.MicroSkill;
import com.adaptlearngraph.entities.domain.MicroSkillId;
import com.adaptlearngraph.exception.MicroSkillInUseException;
import com.adaptlearngraph.entities.domain.SkillStatus;
import java.util.List;
import java.util.NoSuchElementException;
import java.util.Objects;
import java.util.Optional;

public class MicroSkillService
        implements CreateMicroSkillUseCase, GetMicroSkillsUseCase, UpdateMicroSkillUseCase, DeleteMicroSkillUseCase {
    private final MicroSkillRepository microSkillRepository;

    public MicroSkillService(MicroSkillRepository microSkillRepository) {
        this.microSkillRepository = Objects.requireNonNull(microSkillRepository, "microSkillRepository cannot be null");
    }

    @Override
    public List<MicroSkill> listMicroSkills(String organizationId) {
        Objects.requireNonNull(organizationId, "organizationId cannot be null");
        return microSkillRepository.findAll(organizationId);
    }

    @Override
    public List<MicroSkill> searchMicroSkills(String organizationId, String query, SkillStatus status) {
        Objects.requireNonNull(organizationId, "organizationId cannot be null");
        return microSkillRepository.search(organizationId, query, status);
    }

    @Override
    public Optional<MicroSkill> getMicroSkill(String organizationId, String skillId) {
        Objects.requireNonNull(organizationId, "organizationId cannot be null");
        Objects.requireNonNull(skillId, "skillId cannot be null");
        return microSkillRepository.findById(organizationId, MicroSkillId.fromString(skillId));
    }

    @Override
    public MicroSkill createMicroSkill(CreateMicroSkillCommand command) {
        Objects.requireNonNull(command, "command cannot be null");
        validateLength("Micro-skill name", command.name());
        validateLength("Micro-skill description", command.description());
        String normalizedCode = command.code() != null ? command.code().trim().toUpperCase() : "";
        if (microSkillRepository.existsByOrganizationIdAndCode(command.organizationId(), normalizedCode)) {
            throw new DuplicateMicroSkillException(command.organizationId(), normalizedCode);
        }

        MicroSkill skill = MicroSkill.createNew(
                command.organizationId(),
                command.code(),
                command.name(),
                command.description())
                .withProvision(command.provision())
                .withScope(command.departmentId(), command.departmentName(), command.jobPositionCode(), command.jobPositionTitle());

        return microSkillRepository.save(skill);
    }

    @Override
    public MicroSkill updateMicroSkill(UpdateMicroSkillCommand command) {
        Objects.requireNonNull(command, "command cannot be null");
        if (command.name() != null) {
            validateLength("Micro-skill name", command.name());
        }
        if (command.description() != null) {
            validateLength("Micro-skill description", command.description());
        }
        MicroSkillId id = MicroSkillId.fromString(command.skillId());
        MicroSkill existing = microSkillRepository.findById(command.organizationId(), id)
                .orElseThrow(() -> new NoSuchElementException("MicroSkill not found with id: " + command.skillId()));

        String nextCode = existing.getCode();
        if (command.code() != null && !command.code().isBlank()) {
            String normalizedCode = command.code().trim().toUpperCase();
            if (normalizedCode.length() < 2 || normalizedCode.length() > 64 || !normalizedCode.matches("^[A-Z0-9_-]+$")) {
                throw new IllegalArgumentException("Micro-skill code must be 2-64 characters and only contain letters, numbers, hyphens, and underscores.");
            }
            if (!normalizedCode.equals(existing.getCode())
                    && microSkillRepository.existsByOrganizationIdAndCodeAndIdNot(command.organizationId(), normalizedCode, existing.getId().toString())) {
                throw new DuplicateMicroSkillException(command.organizationId(), normalizedCode);
            }
            nextCode = normalizedCode;
        }

        MicroSkill updated = existing.update(
                nextCode,
                command.name(),
                command.description(),
                command.status());

        if (command.provision() != null && !Objects.equals(command.expectedVersion(),existing.getVersion()))
            throw new org.springframework.web.server.ResponseStatusException(org.springframework.http.HttpStatus.CONFLICT,"Skill changed; reload before configuring outcomes");

        return microSkillRepository.save(updated
                .withProvision(command.provision())
                .withScope(command.departmentId(), command.departmentName(), command.jobPositionCode(), command.jobPositionTitle()));
    }

    @Override
    public void deleteMicroSkill(String organizationId, String skillId) {
        Objects.requireNonNull(organizationId, "organizationId cannot be null");
        Objects.requireNonNull(skillId, "skillId cannot be null");
        MicroSkillId id = MicroSkillId.fromString(skillId);
        MicroSkill existing = microSkillRepository.findById(organizationId, id)
                .orElseThrow(() -> new NoSuchElementException("MicroSkill not found with id: " + skillId));

        List<String> blockers = microSkillRepository.describeDependencies(organizationId, id);
        if (!blockers.isEmpty()) {
            throw new MicroSkillInUseException(
                    "Cannot delete micro-skill " + existing.getCode() + " because it is still referenced by: "
                            + String.join("; ", blockers) + ". Remove these references first.");
        }

        microSkillRepository.delete(organizationId, id);
    }

    private static void validateLength(String field, String value) {
        String trimmed = value == null ? "" : value.trim();
        if (trimmed.length() < 2 || trimmed.length() > 128) {
            throw new IllegalArgumentException(field + " must be between 2 and 128 characters.");
        }
    }
}
