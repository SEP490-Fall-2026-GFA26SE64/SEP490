package com.adaptlearngraph.services;

import com.adaptlearngraph.dtos.TargetRoleResponse;
import com.adaptlearngraph.dtos.UpdateTargetRoleCommand;
import com.adaptlearngraph.dtos.UpdateTargetRoleRequest;
import com.adaptlearngraph.entities.domain.RoleStatus;
import com.adaptlearngraph.entities.domain.TargetRole;
import com.adaptlearngraph.exception.IncompleteRoleRequirementsException;
import com.adaptlearngraph.helper.ModelMapperFactory;
import com.adaptlearngraph.helper.TargetRoleMappings;
import com.adaptlearngraph.repository.EmployeeRoleSelectionJpaRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.modelmapper.ModelMapper;
import org.springframework.beans.factory.ObjectProvider;

import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class OrganizationTargetRoleApplicationServiceTest {

    private static final UUID ORG_UUID = UUID.fromString("11111111-1111-4111-8111-111111111111");
    private static final String ORG_ID = ORG_UUID.toString();

    private CreateTargetRoleUseCase createUseCase;
    private ViewTargetRolesUseCase viewUseCase;
    private ManageTargetRoleUseCase manageUseCase;
    private EmployeeRoleSelectionJpaRepository selectionRepository;
    private OrganizationTargetRoleApplicationService appService;

    @BeforeEach
    void setUp() {
        createUseCase = mock(CreateTargetRoleUseCase.class);
        viewUseCase = mock(ViewTargetRolesUseCase.class);
        manageUseCase = mock(ManageTargetRoleUseCase.class);
        selectionRepository = mock(EmployeeRoleSelectionJpaRepository.class);

        ModelMapper mapper = ModelMapperFactory.create(List.of(new TargetRoleMappings()));
        @SuppressWarnings("unchecked")
        ObjectProvider<EmployeeRoleSelectionJpaRepository> selectionProvider = mock(ObjectProvider.class);
        when(selectionProvider.getIfAvailable()).thenReturn(selectionRepository);

        appService = new OrganizationTargetRoleApplicationService(
                createUseCase, viewUseCase, manageUseCase, mapper, null, selectionProvider);
    }

    @Test
    @DisplayName("Reports active learner count for warning while allowing soft-unpublish")
    void reportsActiveLearnerCountAndAllowsSoftUnpublish() {
        TargetRole published = TargetRole.createNew(
                ORG_ID, "TR-BE", "Java Backend Developer", "expert-1", "Builds Java services",
                List.of(), "1.0", RoleStatus.ACTIVE, "[]");
        TargetRole unpublished = published.unpublish();

        when(viewUseCase.getTargetRole(ORG_ID, published.getId())).thenReturn(Optional.of(published));
        when(selectionRepository.countActiveLearnersForRole(ORG_UUID, published.getId().value(), "TR-BE"))
                .thenReturn(2L);
        when(manageUseCase.updateTargetRole(any(UpdateTargetRoleCommand.class)))
                .thenReturn(Optional.of(unpublished));

        long activeCount = appService.countActiveLearners(ORG_ID, published.getId().value());
        assertEquals(2L, activeCount);

        UpdateTargetRoleRequest request = new UpdateTargetRoleRequest(
                "Java Backend Developer", null, "Builds Java services", null, "UNPUBLISHED", "1.0", null, null);

        Optional<TargetRoleResponse> result = appService.updateTargetRole(ORG_ID, published.getId().value(), request);
        assertTrue(result.isPresent());
        assertEquals("UNPUBLISHED", result.get().status());
        verify(manageUseCase).updateTargetRole(any(UpdateTargetRoleCommand.class));
    }

    @Test
    @DisplayName("Allows unpublishing a target role when no employees have learning in progress")
    void allowsUnpublishWhenNoActiveLearners() {
        TargetRole published = TargetRole.createNew(
                ORG_ID, "TR-BE", "Java Backend Developer", "expert-1", "Builds Java services",
                List.of(), "1.0", RoleStatus.ACTIVE, "[]");
        TargetRole unpublished = published.unpublish();

        when(viewUseCase.getTargetRole(ORG_ID, published.getId())).thenReturn(Optional.of(published));
        when(selectionRepository.countActiveLearnersForRole(ORG_UUID, published.getId().value(), "TR-BE"))
                .thenReturn(0L);
        when(manageUseCase.updateTargetRole(any(UpdateTargetRoleCommand.class)))
                .thenReturn(Optional.of(unpublished));

        UpdateTargetRoleRequest request = new UpdateTargetRoleRequest(
                "Java Backend Developer", null, "Builds Java services", null, "UNPUBLISHED", "1.0", null, null);

        Optional<TargetRoleResponse> result = appService.updateTargetRole(ORG_ID, published.getId().value(), request);
        assertTrue(result.isPresent());
        assertEquals("UNPUBLISHED", result.get().status());
        verify(manageUseCase).updateTargetRole(any(UpdateTargetRoleCommand.class));
    }

    @Test
    @DisplayName("Blocks publish when any level is missing a competency or micro-skill")
    void blocksPublishWhenAnyLevelMissingCompetencyOrMicroSkill() {
        TargetRole submitted = TargetRole.createNew(
                ORG_ID, "TR-BE", "Java Backend Developer", "expert-1", "Builds Java services",
                List.of(), "1.0", RoleStatus.SUBMITTED, "[]");
        when(viewUseCase.getTargetRole(ORG_ID, submitted.getId())).thenReturn(Optional.of(submitted));

        // Junior has competency + micro-skill, but Senior is missing competency and Middle is missing micro-skill
        UpdateTargetRoleRequest request = new UpdateTargetRoleRequest(
                "Java Backend Developer",
                "POS-BE",
                "expert-1",
                "Builds Java services",
                List.of(),
                "ACTIVE",
                "1.0",
                List.of(
                        Map.of("skillId", "ms-1", "level", "Junior", "requiredKnowledgeLevels", List.of("FOUNDATION")),
                        Map.of("skillId", "ms-2", "level", "Senior", "requiredKnowledgeLevels", List.of("ADVANCED"))),
                null,
                List.of("Junior", "Middle", "Senior"),
                Map.of(
                        "Junior", List.of("comp-1"),
                        "Middle", List.of("comp-1"),
                        "Senior", List.of()),
                List.of("comp-1"),
                Map.of());

        IncompleteRoleRequirementsException ex = assertThrows(
                IncompleteRoleRequirementsException.class,
                () -> appService.updateTargetRole(ORG_ID, submitted.getId().value(), request));

        assertEquals(List.of("Middle", "Senior"), ex.getLevels());
        assertTrue(ex.getMessage().contains("missing competencies for Senior"));
        assertTrue(ex.getMessage().contains("missing micro-skills for Middle"));
        verify(manageUseCase, never()).updateTargetRole(any(UpdateTargetRoleCommand.class));
    }

    @Test
    @DisplayName("Allows publish when every level has at least one competency and one micro-skill")
    void allowsPublishWhenAllLevelsHaveCompetencyAndMicroSkill() {
        TargetRole submitted = TargetRole.createNew(
                ORG_ID, "TR-BE", "Java Backend Developer", "expert-1", "Builds Java services",
                List.of(), "1.0", RoleStatus.SUBMITTED, "[]");
        TargetRole published = TargetRole.createNew(
                ORG_ID, "TR-BE", "Java Backend Developer", "expert-1", "Builds Java services",
                List.of(), "1.0", RoleStatus.ACTIVE, "[]");
        when(viewUseCase.getTargetRole(ORG_ID, submitted.getId())).thenReturn(Optional.of(submitted));
        when(manageUseCase.updateTargetRole(any(UpdateTargetRoleCommand.class))).thenReturn(Optional.of(published));

        UpdateTargetRoleRequest request = new UpdateTargetRoleRequest(
                "Java Backend Developer",
                "POS-BE",
                "expert-1",
                "Builds Java services",
                List.of(),
                "ACTIVE",
                "1.0",
                List.of(
                        Map.of("skillId", "ms-1", "level", "Junior", "requiredKnowledgeLevels", List.of("FOUNDATION")),
                        Map.of("skillId", "ms-2", "level", "Senior", "requiredKnowledgeLevels", List.of("ADVANCED"))),
                null,
                List.of("Junior", "Senior"),
                Map.of(
                        "Junior", List.of("comp-1"),
                        "Senior", List.of("comp-2")),
                List.of("comp-1", "comp-2"),
                Map.of());

        Optional<TargetRoleResponse> result = appService.updateTargetRole(ORG_ID, submitted.getId().value(), request);
        assertTrue(result.isPresent());
        assertEquals("ACTIVE", result.get().status());
        verify(manageUseCase).updateTargetRole(any(UpdateTargetRoleCommand.class));
    }
}
