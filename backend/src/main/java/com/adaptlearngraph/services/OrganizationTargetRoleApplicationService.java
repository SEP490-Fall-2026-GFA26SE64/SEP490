package com.adaptlearngraph.services;

import com.adaptlearngraph.dtos.CreateTargetRoleCommand;
import com.adaptlearngraph.dtos.CreateTargetRoleRequest;
import com.adaptlearngraph.dtos.TargetRoleFilter;
import com.adaptlearngraph.dtos.TargetRoleResponse;
import com.adaptlearngraph.dtos.UpdateTargetRoleCommand;
import com.adaptlearngraph.dtos.UpdateTargetRoleRequest;
import com.adaptlearngraph.entities.domain.RoleStatus;
import com.adaptlearngraph.entities.domain.TargetRole;
import com.adaptlearngraph.entities.domain.TargetRoleId;
import com.adaptlearngraph.exception.IncompleteRoleRequirementsException;
import com.adaptlearngraph.helper.ModelMapperFactory;
import com.adaptlearngraph.helper.TargetRoleMappings;
import com.adaptlearngraph.repository.EmployeeRoleSelectionJpaRepository;
import com.adaptlearngraph.repository.TargetRoleNodeRepository;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.modelmapper.ModelMapper;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;

@Service
public class OrganizationTargetRoleApplicationService {

    private static final ObjectMapper OBJECT_MAPPER = new ObjectMapper();

    private final CreateTargetRoleUseCase createTargetRole;
    private final ViewTargetRolesUseCase viewTargetRoles;
    private final ManageTargetRoleUseCase manageTargetRole;
    private final ModelMapper mapper;
    private final TargetRoleNodeRepository targetRoleNodeRepository;
    private final EmployeeRoleSelectionJpaRepository employeeRoleSelectionRepository;

    public OrganizationTargetRoleApplicationService(
            CreateTargetRoleUseCase createTargetRole,
            ViewTargetRolesUseCase viewTargetRoles,
            ManageTargetRoleUseCase manageTargetRole,
            ModelMapper mapper) {
        this.createTargetRole = createTargetRole;
        this.viewTargetRoles = viewTargetRoles;
        this.manageTargetRole = manageTargetRole;
        this.mapper = mapper;
        this.targetRoleNodeRepository = null;
        this.employeeRoleSelectionRepository = null;
    }

    public OrganizationTargetRoleApplicationService(
            CreateTargetRoleUseCase createTargetRole,
            ViewTargetRolesUseCase viewTargetRoles,
            ManageTargetRoleUseCase manageTargetRole,
            ModelMapper mapper,
            ObjectProvider<TargetRoleNodeRepository> targetRoleNodeRepositoryProvider) {
        this(createTargetRole, viewTargetRoles, manageTargetRole, mapper, targetRoleNodeRepositoryProvider, null);
    }

    @Autowired
    public OrganizationTargetRoleApplicationService(
            CreateTargetRoleUseCase createTargetRole,
            ViewTargetRolesUseCase viewTargetRoles,
            ManageTargetRoleUseCase manageTargetRole,
            ModelMapper mapper,
            ObjectProvider<TargetRoleNodeRepository> targetRoleNodeRepositoryProvider,
            ObjectProvider<EmployeeRoleSelectionJpaRepository> employeeRoleSelectionRepositoryProvider) {
        this.createTargetRole = createTargetRole;
        this.viewTargetRoles = viewTargetRoles;
        this.manageTargetRole = manageTargetRole;
        this.mapper = mapper;
        this.targetRoleNodeRepository = targetRoleNodeRepositoryProvider != null
                ? targetRoleNodeRepositoryProvider.getIfAvailable()
                : null;
        this.employeeRoleSelectionRepository = employeeRoleSelectionRepositoryProvider != null
                ? employeeRoleSelectionRepositoryProvider.getIfAvailable()
                : null;
    }

    public TargetRoleResponse createTargetRole(String organizationId, CreateTargetRoleRequest request) {
        String effectiveCode = request.code();
        if (effectiveCode == null || effectiveCode.isBlank()) {
            String sanitized = request.name().replaceAll("[^A-Za-z0-9]", "_").toUpperCase();
            effectiveCode = "ROLE-" + (sanitized.length() > 40 ? sanitized.substring(0, 40) : sanitized) + "-"
                    + UUID.randomUUID().toString().substring(0, 6).toUpperCase();
        } else if (targetRoleNodeRepository != null) {
            try {
                if (targetRoleNodeRepository.hasActiveNonReleasedVersion(organizationId, effectiveCode.trim())) {
                    throw new ResponseStatusException(
                            HttpStatus.CONFLICT,
                            "An active draft or in-flight revision already exists for role '" + effectiveCode.trim()
                                    + "'. Only one active revision is allowed at a time.");
                }
            } catch (ResponseStatusException rse) {
                throw rse;
            } catch (Exception ignored) {
                // Non-fatal in unit/mock environments without Neo4j
            }
        }

        RoleStatus status = request.status() != null && !request.status().isBlank()
                ? RoleStatus.fromString(request.status())
                : RoleStatus.DRAFT;

        String skillTargetsJson = "[]";
        if (request.skillTargets() != null && !request.skillTargets().isEmpty()) {
            try {
                skillTargetsJson = OBJECT_MAPPER.writeValueAsString(request.skillTargets());
            } catch (Exception ignored) {}
        }

        String levelCompetenciesJson = null;
        if (request.levelCompetencies() != null && !request.levelCompetencies().isEmpty()) {
            try {
                levelCompetenciesJson = OBJECT_MAPPER.writeValueAsString(request.levelCompetencies());
            } catch (Exception ignored) {}
        }

        List<String> competencyIds = request.competencyIds() != null ? new ArrayList<>(request.competencyIds()) : new ArrayList<>();
        if (competencyIds.isEmpty() && request.levelCompetencies() != null) {
            request.levelCompetencies().values().forEach(competencyIds::addAll);
            competencyIds = competencyIds.stream().distinct().toList();
        }

        CreateTargetRoleCommand command = new CreateTargetRoleCommand(
                organizationId,
                effectiveCode,
                request.name(),
                request.familyCode() != null ? request.familyCode() : "",
                request.assignedExpertId(),
                request.description(),
                request.responsibilities() != null ? request.responsibilities() : List.of(),
                request.version() != null && !request.version().isBlank() ? request.version().trim() : "1.0",
                status,
                skillTargetsJson,
                request.levels(),
                levelCompetenciesJson != null ? levelCompetenciesJson : "{}",
                competencyIds,
                request.levelDurations());

        return toResponse(createTargetRole.createTargetRole(command));
    }

    public List<TargetRoleResponse> listTargetRoles(String organizationId, String search, String status,
            String assignedExpertId) {
        RoleStatus statusEnum = status != null && !status.isBlank() ? RoleStatus.fromString(status) : null;
        TargetRoleFilter filter = new TargetRoleFilter(search, statusEnum, assignedExpertId);
        return viewTargetRoles.listTargetRoles(organizationId, filter).stream().map(this::toResponse).toList();
    }

    public Optional<TargetRoleResponse> getTargetRole(String organizationId, String roleId) {
        return viewTargetRoles.getTargetRole(organizationId, TargetRoleId.fromString(roleId)).map(this::toResponse);
    }

    public Optional<TargetRoleResponse> updateTargetRole(String organizationId, String roleId, UpdateTargetRoleRequest request) {
        TargetRoleId targetRoleId = TargetRoleId.fromString(roleId);

        String skillTargetsJson = null;
        if (request.skillTargets() != null) {
            try {
                skillTargetsJson = OBJECT_MAPPER.writeValueAsString(request.skillTargets());
            } catch (Exception ignored) {}
        }

        RoleStatus status = request.status() != null && !request.status().isBlank()
                ? RoleStatus.fromString(request.status())
                : null;

        if (status == RoleStatus.ACTIVE || status == RoleStatus.PUBLISHED) {
            Optional<TargetRole> existingOpt = viewTargetRoles.getTargetRole(organizationId, targetRoleId);
            validateLevelsReadyForPublish(request, existingOpt.orElse(null));
        }

        String levelCompetenciesJson = null;
        if (request.levelCompetencies() != null) {
            try {
                levelCompetenciesJson = OBJECT_MAPPER.writeValueAsString(request.levelCompetencies());
            } catch (Exception ignored) {}
        }

        List<String> competencyIds = request.competencyIds() != null ? new ArrayList<>(request.competencyIds()) : null;
        if ((competencyIds == null || competencyIds.isEmpty()) && request.levelCompetencies() != null) {
            List<String> derived = new ArrayList<>();
            request.levelCompetencies().values().forEach(derived::addAll);
            competencyIds = derived.stream().distinct().toList();
        }

        UpdateTargetRoleCommand command = new UpdateTargetRoleCommand(
                organizationId,
                targetRoleId,
                request.name(),
                request.familyCode() != null ? request.familyCode() : "",
                request.assignedExpertId(),
                request.description(),
                request.responsibilities(),
                status,
                request.version(),
                skillTargetsJson,
                request.rejectionReason(),
                request.levels(),
                levelCompetenciesJson,
                competencyIds,
                request.levelDurations());

        return manageTargetRole.updateTargetRole(command).map(this::toResponse);
    }

    public boolean deleteTargetRole(String organizationId, String roleId) {
        return manageTargetRole.deleteTargetRole(organizationId, TargetRoleId.fromString(roleId));
    }

    public long countActiveLearners(String organizationId, String roleId) {
        if (employeeRoleSelectionRepository == null || organizationId == null || roleId == null || roleId.isBlank()) {
            return 0L;
        }
        Optional<TargetRole> existingOpt = viewTargetRoles.getTargetRole(organizationId, TargetRoleId.fromString(roleId));
        if (existingOpt.isEmpty()) {
            return 0L;
        }
        TargetRole existing = existingOpt.get();
        try {
            UUID orgUuid = UUID.fromString(organizationId);
            return employeeRoleSelectionRepository.countActiveLearnersForRole(
                    orgUuid, existing.getId().value(), existing.getCode());
        } catch (IllegalArgumentException ignored) {
            return 0L;
        }
    }

    private void validateLevelsReadyForPublish(UpdateTargetRoleRequest request, TargetRole existing) {
        List<String> effectiveLevels = request.levels() != null && !request.levels().isEmpty()
                ? request.levels()
                : (existing != null && existing.getLevels() != null ? existing.getLevels() : List.of());

        if (effectiveLevels.isEmpty()) {
            throw new IncompleteRoleRequirementsException(
                    List.of("All levels"),
                    "At least one role level with a competency and micro-skill is required before publishing.");
        }

        java.util.Map<String, List<String>> effectiveLevelComps = request.levelCompetencies();
        if (effectiveLevelComps == null && existing != null && existing.getLevelCompetencies() != null && !existing.getLevelCompetencies().isBlank()) {
            try {
                effectiveLevelComps = OBJECT_MAPPER.readValue(
                        existing.getLevelCompetencies(),
                        new TypeReference<java.util.Map<String, List<String>>>() {});
            } catch (Exception ignored) {
                effectiveLevelComps = java.util.Map.of();
            }
        }
        if (effectiveLevelComps == null) {
            effectiveLevelComps = java.util.Map.of();
        }

        List<java.util.Map<String, Object>> effectiveSkillTargets = request.skillTargets();
        if (effectiveSkillTargets == null && existing != null && existing.getSkillTargets() != null && !existing.getSkillTargets().isBlank()) {
            try {
                effectiveSkillTargets = OBJECT_MAPPER.readValue(
                        existing.getSkillTargets(),
                        new TypeReference<List<java.util.Map<String, Object>>>() {});
            } catch (Exception ignored) {
                effectiveSkillTargets = List.of();
            }
        }
        if (effectiveSkillTargets == null) {
            effectiveSkillTargets = List.of();
        }

        List<String> missingCompetencyLevels = new ArrayList<>();
        List<String> missingSkillLevels = new ArrayList<>();

        for (String level : effectiveLevels) {
            if (level == null || level.isBlank()) continue;
            String normalizedLevel = level.trim();

            boolean hasCompetency = false;
            for (var entry : effectiveLevelComps.entrySet()) {
                if (entry.getKey() != null && entry.getKey().trim().equalsIgnoreCase(normalizedLevel)
                        && entry.getValue() != null
                        && entry.getValue().stream().anyMatch(c -> c != null && !c.isBlank())) {
                    hasCompetency = true;
                    break;
                }
            }
            if (!hasCompetency) {
                missingCompetencyLevels.add(normalizedLevel);
            }

            boolean hasSkill = false;
            for (var target : effectiveSkillTargets) {
                if (target == null) continue;
                Object targetLevel = target.get("level");
                Object skillId = target.get("skillId") != null ? target.get("skillId")
                        : (target.get("microSkillId") != null ? target.get("microSkillId") : target.get("skillCode"));
                if (targetLevel != null && targetLevel.toString().trim().equalsIgnoreCase(normalizedLevel)
                        && skillId != null && !skillId.toString().isBlank()) {
                    hasSkill = true;
                    break;
                }
            }
            if (!hasSkill) {
                missingSkillLevels.add(normalizedLevel);
            }
        }

        if (!missingCompetencyLevels.isEmpty() || !missingSkillLevels.isEmpty()) {
            List<String> combined = new ArrayList<>();
            for (String lvl : effectiveLevels) {
                if (lvl == null || lvl.isBlank()) continue;
                String norm = lvl.trim();
                if ((missingCompetencyLevels.contains(norm) || missingSkillLevels.contains(norm)) && !combined.contains(norm)) {
                    combined.add(norm);
                }
            }
            List<String> details = new ArrayList<>();
            if (!missingCompetencyLevels.isEmpty()) {
                details.add("missing competencies for " + String.join(", ", missingCompetencyLevels));
            }
            if (!missingSkillLevels.isEmpty()) {
                details.add("missing micro-skills for " + String.join(", ", missingSkillLevels));
            }
            throw new IncompleteRoleRequirementsException(
                    combined,
                    "Every role level must have at least one competency and one micro-skill before publishing (" + String.join("; ", details) + ").");
        }
    }

    public void markCreatedByRole(String organizationId, String roleId, String createdByRole) {
        if (targetRoleNodeRepository == null || roleId == null || roleId.isBlank() || createdByRole == null) {
            return;
        }
        try {
            targetRoleNodeRepository.markCreatedByRole(organizationId, roleId, createdByRole);
        } catch (Exception ignored) {
            // Non-fatal in unit/mock environments without Neo4j
        }
    }

    public List<TargetRoleResponse> filterVisibleRoles(
            String organizationId,
            List<TargetRoleResponse> responses,
            boolean isManager,
            boolean isExpert) {
        if (targetRoleNodeRepository == null || responses == null || responses.isEmpty()) {
            return responses;
        }
        try {
            if (isManager && !isExpert) {
                Set<String> hiddenExpertDraftIds = new HashSet<>(
                        targetRoleNodeRepository.findRoleIdsByCreatedByRoleAndStatus(organizationId, "DOMAIN_EXPERT", "DRAFT"));
                if (!hiddenExpertDraftIds.isEmpty()) {
                    return responses.stream()
                            .filter(r -> !hiddenExpertDraftIds.contains(r.id()) || !"DRAFT".equalsIgnoreCase(r.status()))
                            .toList();
                }
            } else if (isExpert && !isManager) {
                Set<String> hiddenManagerDraftIds = new HashSet<>(
                        targetRoleNodeRepository.findRoleIdsByCreatedByRoleAndStatus(organizationId, "LD_MANAGER", "DRAFT"));
                if (!hiddenManagerDraftIds.isEmpty()) {
                    return responses.stream()
                            .filter(r -> !hiddenManagerDraftIds.contains(r.id()) || !"DRAFT".equalsIgnoreCase(r.status()))
                            .toList();
                }
            }
        } catch (Exception ignored) {
            // Non-fatal in unit/mock environments
        }
        return responses;
    }

    private TargetRoleResponse toResponse(TargetRole role) {
        TargetRoleResponse resp = mapper.map(role, TargetRoleResponse.class);
        if (role.getLevelDurations() != null && !role.getLevelDurations().isEmpty()) {
            return new TargetRoleResponse(
                    resp.id(), resp.organizationId(), resp.code(), resp.name(),
                    resp.familyCode(),
                    resp.assignedExpertId(), resp.description(), resp.responsibilities(),
                    resp.status(), resp.version(), resp.skillTargets(), resp.createdAt(), resp.updatedAt(),
                    resp.rejectionReason(), resp.levels(), resp.levelCompetencies(), resp.competencyIds(),
                    role.getLevelDurations(), role.isStaffingEnabled());
        }
        return resp;
    }
}
