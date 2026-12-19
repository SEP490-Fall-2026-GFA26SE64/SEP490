package com.adaptlearngraph.services;

import com.adaptlearngraph.dtos.CreateTargetRoleCommand;
import com.adaptlearngraph.dtos.CreateTargetRoleRequest;
import com.adaptlearngraph.dtos.TargetRoleResponse;
import com.adaptlearngraph.dtos.UpdateTargetRoleCommand;
import com.adaptlearngraph.dtos.UpdateTargetRoleRequest;
import com.adaptlearngraph.entities.domain.RoleStatus;
import com.adaptlearngraph.entities.domain.TargetRole;
import com.adaptlearngraph.entities.domain.TargetRoleId;
import com.adaptlearngraph.exception.DuplicateTargetRoleException;
import com.adaptlearngraph.exception.IncompleteRoleRequirementsException;
import com.adaptlearngraph.helper.ModelMapperFactory;
import com.adaptlearngraph.helper.TargetRoleMappings;
import com.adaptlearngraph.repository.EmployeeRoleSelectionJpaRepository;
import com.adaptlearngraph.repository.TargetRoleNodeRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.modelmapper.ModelMapper;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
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

    @Nested
    @DisplayName("Report 5 — UT-WF02-F12 & UT-WF02-F14: Expert Configure SENT / Reconfigure REJECTED Role")
    class UtWf02F12AndF14ConfigureRole {
        @Test
        void f12_and_f14_utcid01_03_04_07_08_savesAndSubmitsConfiguredRole() {
            TargetRole saved = TargetRole.createNew(ORG_ID, "DEVOPS-ENG", "DevOps Engineer", "expert-1", "Valid desc",
                    List.of(), "1.0", RoleStatus.SUBMITTED, "[]");
            when(manageUseCase.updateTargetRole(any(UpdateTargetRoleCommand.class))).thenReturn(Optional.of(saved));

            UpdateTargetRoleRequest req = new UpdateTargetRoleRequest(
                    "DevOps Engineer", "POS-DO", "expert-1", "Valid desc", List.of(), "SUBMITTED", "1.0",
                    List.of(Map.of("skillId", "MS-REST-DESIGN", "level", "LEVEL-02", "requiredKnowledgeLevels", List.of("INTERMEDIATE"))),
                    null, List.of("LEVEL-02"), Map.of("LEVEL-02", List.of("COMP-API")), List.of("COMP-API"), Map.of());

            Optional<TargetRoleResponse> res = appService.updateTargetRole(ORG_ID, "role-sent-1", req);
            assertTrue(res.isPresent());
            assertEquals("SUBMITTED", res.get().status());
        }

        @Test
        void f12_and_f14_utcid02_missingRoleReturnsEmpty() {
            when(manageUseCase.updateTargetRole(any(UpdateTargetRoleCommand.class))).thenReturn(Optional.empty());
            UpdateTargetRoleRequest req = new UpdateTargetRoleRequest(
                    "DevOps Engineer", null, "Valid desc", null, "SENT", "1.0", null, null);
            assertTrue(appService.updateTargetRole(ORG_ID, "role-nonexistent", req).isEmpty());
        }

        @Test
        void f12_and_f14_utcid05_nullRoleIdThrowsNullPointer() {
            UpdateTargetRoleRequest req = new UpdateTargetRoleRequest(
                    "DevOps Engineer", null, "Valid desc", null, "SENT", "1.0", null, null);
            NullPointerException ex = assertThrows(NullPointerException.class,
                    () -> appService.updateTargetRole(ORG_ID, null, req));
            assertEquals("id string cannot be null", ex.getMessage());
        }

        @Test
        void f12_and_f14_utcid06_invalidStatusThrowsIllegalArgument() {
            UpdateTargetRoleRequest req = new UpdateTargetRoleRequest(
                    "DevOps Engineer", null, "Valid desc", null, "UNKNOWN_STATUS", "1.0", null, null);
            IllegalArgumentException ex = assertThrows(IllegalArgumentException.class,
                    () -> appService.updateTargetRole(ORG_ID, "role-sent-1", req));
            assertEquals("No enum constant com.adaptlearngraph.entities.domain.RoleStatus.UNKNOWN_STATUS", ex.getMessage());
        }
    }

    @Nested
    @DisplayName("Report 5 — UT-WF02-F15: Publish Target Role Completeness Guard")
    class UtWf02F15PublishTargetRole {
        @Test
        void utcid05_missingRoleOnPublishReturnsEmpty() {
            when(viewUseCase.getTargetRole(ORG_ID, TargetRoleId.fromString("ROLE-INVALID"))).thenReturn(Optional.empty());
            when(manageUseCase.updateTargetRole(any(UpdateTargetRoleCommand.class))).thenReturn(Optional.empty());

            UpdateTargetRoleRequest req = new UpdateTargetRoleRequest(
                    "DevOps Engineer", "POS-DO", "expert-1", "Valid desc", List.of(), "PUBLISHED", "1.0",
                    List.of(Map.of("skillId", "ms-1", "level", "Senior", "requiredKnowledgeLevels", List.of("ADVANCED"))),
                    null, List.of("Senior"), Map.of("Senior", List.of("comp-1")), List.of("comp-1"), Map.of());

            assertTrue(appService.updateTargetRole(ORG_ID, "ROLE-INVALID", req).isEmpty());
        }
    }

    @Nested
    @DisplayName("Report 5 — UT-WF02-F16: Unpublish Target Role")
    class UtWf02F16UnpublishTargetRole {
        @Test
        void utcid03_acceptsUnpublishAlias() {
            TargetRole unpublished = TargetRole.createNew(ORG_ID, "DEVOPS-ENG", "DevOps Engineer", "expert-1", "Valid desc",
                    List.of(), "1.0", RoleStatus.UNPUBLISHED, "[]");
            when(manageUseCase.updateTargetRole(any(UpdateTargetRoleCommand.class))).thenReturn(Optional.of(unpublished));

            UpdateTargetRoleRequest req = new UpdateTargetRoleRequest(
                    "DevOps Engineer", null, "Valid desc", null, "UNPUBLISH", "1.0", null, null);
            Optional<TargetRoleResponse> res = appService.updateTargetRole(ORG_ID, "role-pub-1", req);
            assertTrue(res.isPresent());
            assertEquals("UNPUBLISHED", res.get().status());
        }

        @Test
        void utcid04_nullRoleIdThrowsNullPointer() {
            UpdateTargetRoleRequest req = new UpdateTargetRoleRequest(
                    "DevOps Engineer", null, "Valid desc", null, "UNPUBLISHED", "1.0", null, null);
            NullPointerException ex = assertThrows(NullPointerException.class,
                    () -> appService.updateTargetRole(ORG_ID, null, req));
            assertEquals("id string cannot be null", ex.getMessage());
        }

        @Test
        void utcid05_missingRoleReturnsEmpty() {
            when(manageUseCase.updateTargetRole(any(UpdateTargetRoleCommand.class))).thenReturn(Optional.empty());
            UpdateTargetRoleRequest req = new UpdateTargetRoleRequest(
                    "DevOps Engineer", null, "Valid desc", null, "UNPUBLISHED", "1.0", null, null);
            assertTrue(appService.updateTargetRole(ORG_ID, "ROLE-INVALID", req).isEmpty());
        }
    }

    @Nested
    @DisplayName("Report 5 — UT-WF02-F17: Create Next Version Draft")
    class UtWf02F17CreateNextVersionDraft {
        private TargetRoleNodeRepository nodeRepo;
        private OrganizationTargetRoleApplicationService serviceWithNodeRepo;

        @BeforeEach
        void setUpNodeRepo() {
            nodeRepo = mock(TargetRoleNodeRepository.class);
            @SuppressWarnings("unchecked")
            ObjectProvider<TargetRoleNodeRepository> nodeProvider = mock(ObjectProvider.class);
            when(nodeProvider.getIfAvailable()).thenReturn(nodeRepo);
            @SuppressWarnings("unchecked")
            ObjectProvider<EmployeeRoleSelectionJpaRepository> selProvider = mock(ObjectProvider.class);
            when(selProvider.getIfAvailable()).thenReturn(selectionRepository);
            ModelMapper mapper = ModelMapperFactory.create(List.of(new TargetRoleMappings()));
            serviceWithNodeRepo = new OrganizationTargetRoleApplicationService(
                    createUseCase, viewUseCase, manageUseCase, mapper, nodeProvider, selProvider);
        }

        @Test
        void utcid01_02_03_createsNextVersionDraftAndAutoGeneratesBlankCode() {
            when(nodeRepo.hasActiveNonReleasedVersion(ORG_ID, "DEVOPS-ENG")).thenReturn(false);
            TargetRole created = TargetRole.createNew(ORG_ID, "DEVOPS-ENG", "DevOps Engineer", "expert-1", "Valid desc",
                    List.of(), "1.1", RoleStatus.DRAFT, "[]");
            when(createUseCase.createTargetRole(any(CreateTargetRoleCommand.class))).thenReturn(created);

            CreateTargetRoleRequest req1 = new CreateTargetRoleRequest(
                    "DEVOPS-ENG", "DevOps Engineer", "POS-DO", List.of("Senior"), "expert-1", "Valid desc",
                    List.of(), "1.1", "DRAFT", List.of(), Map.of(), List.of(), Map.of());
            TargetRoleResponse res1 = serviceWithNodeRepo.createTargetRole(ORG_ID, req1);
            assertEquals("1.1", res1.version());
            assertEquals("DRAFT", res1.status());

            CreateTargetRoleRequest req3 = new CreateTargetRoleRequest(
                    "", "DevOps Engineer", "POS-DO", List.of("Senior"), "expert-1", "Valid desc",
                    List.of(), null, null, List.of(), Map.of(), List.of(), Map.of());
            TargetRoleResponse res3 = serviceWithNodeRepo.createTargetRole(ORG_ID, req3);
            assertNotNull(res3);
        }

        @Test
        void utcid04_invalidStatusThrowsIllegalArgument() {
            when(nodeRepo.hasActiveNonReleasedVersion(ORG_ID, "DEVOPS-ENG")).thenReturn(false);
            CreateTargetRoleRequest req = new CreateTargetRoleRequest(
                    "DEVOPS-ENG", "DevOps Engineer", "POS-DO", List.of("Senior"), "expert-1", "Valid desc",
                    List.of(), "1.1", "UNKNOWN_STATUS", List.of(), Map.of(), List.of(), Map.of());
            IllegalArgumentException ex = assertThrows(IllegalArgumentException.class,
                    () -> serviceWithNodeRepo.createTargetRole(ORG_ID, req));
            assertEquals("No enum constant com.adaptlearngraph.entities.domain.RoleStatus.UNKNOWN_STATUS", ex.getMessage());
        }

        @Test
        void utcid05_activeDraftConflictThrows409() {
            when(nodeRepo.hasActiveNonReleasedVersion(ORG_ID, "DEVOPS-ENG")).thenReturn(true);
            CreateTargetRoleRequest req = new CreateTargetRoleRequest(
                    "DEVOPS-ENG", "DevOps Engineer", "POS-DO", List.of("Senior"), "expert-1", "Valid desc",
                    List.of(), "1.1", "DRAFT", List.of(), Map.of(), List.of(), Map.of());
            ResponseStatusException ex = assertThrows(ResponseStatusException.class,
                    () -> serviceWithNodeRepo.createTargetRole(ORG_ID, req));
            assertEquals(HttpStatus.CONFLICT, ex.getStatusCode());
            assertEquals("An active draft or in-flight revision already exists for role 'DEVOPS-ENG'. Only one active revision is allowed at a time.",
                    ex.getReason());
        }

        @Test
        void utcid06_duplicateVersionThrowsDuplicateTargetRoleException() {
            when(nodeRepo.hasActiveNonReleasedVersion(ORG_ID, "DEVOPS-ENG")).thenReturn(false);
            when(createUseCase.createTargetRole(any(CreateTargetRoleCommand.class)))
                    .thenThrow(new DuplicateTargetRoleException(ORG_ID, "DEVOPS-ENG"));
            CreateTargetRoleRequest req = new CreateTargetRoleRequest(
                    "DEVOPS-ENG", "DevOps Engineer", "POS-DO", List.of("Senior"), "expert-1", "Valid desc",
                    List.of(), "1.0", "DRAFT", List.of(), Map.of(), List.of(), Map.of());
            DuplicateTargetRoleException ex = assertThrows(DuplicateTargetRoleException.class,
                    () -> serviceWithNodeRepo.createTargetRole(ORG_ID, req));
            assertEquals("Target role with code 'DEVOPS-ENG' already exists in organization '" + ORG_ID + "'", ex.getMessage());
        }
    }

    @Nested
    @DisplayName("Report 5 — UT-WF02-F22 (DRAFT -> SENT) & UT-WF02-F23 (STAGED -> SENT)")
    class UtWf02F22AndF23DispatchTransitions {
        @Test
        void f22_utcid01_and_02_draftToSentAndDraftToDraft() {
            TargetRole sentRole = TargetRole.createNew(ORG_ID, "DEVOPS-ENG", "DevOps Engineer", "expert-1", "Valid desc",
                    List.of(), "1.0", RoleStatus.SENT, "[]");
            when(manageUseCase.updateTargetRole(any(UpdateTargetRoleCommand.class))).thenReturn(Optional.of(sentRole));
            UpdateTargetRoleRequest sendReq = new UpdateTargetRoleRequest(
                    "DevOps Engineer", "expert-1", "Valid desc", null, "SENT", "1.0", null, null);
            Optional<TargetRoleResponse> res1 = appService.updateTargetRole(ORG_ID, "role-draft-1", sendReq);
            assertTrue(res1.isPresent());
            assertEquals("SENT", res1.get().status());

            TargetRole draftRole = TargetRole.createNew(ORG_ID, "DEVOPS-ENG", "DevOps Engineer", "expert-1", "Valid desc",
                    List.of(), "1.0", RoleStatus.DRAFT, "[]");
            when(manageUseCase.updateTargetRole(any(UpdateTargetRoleCommand.class))).thenReturn(Optional.of(draftRole));
            UpdateTargetRoleRequest draftReq = new UpdateTargetRoleRequest(
                    "DevOps Engineer", "expert-1", "Valid desc", null, "DRAFT", "1.0", null, null);
            Optional<TargetRoleResponse> res2 = appService.updateTargetRole(ORG_ID, "role-draft-1", draftReq);
            assertTrue(res2.isPresent());
            assertEquals("DRAFT", res2.get().status());
        }

        @Test
        void f23_utcid01_and_02_stagedToSentAndStagedToStaged() {
            TargetRole sentRole = TargetRole.createNew(ORG_ID, "DEVOPS-ENG", "DevOps Engineer", "expert-1", "Valid desc",
                    List.of(), "1.0", RoleStatus.SENT, "[]");
            when(manageUseCase.updateTargetRole(any(UpdateTargetRoleCommand.class))).thenReturn(Optional.of(sentRole));
            UpdateTargetRoleRequest sendReq = new UpdateTargetRoleRequest(
                    "DevOps Engineer", "expert-1", "Valid desc", null, "SENT", "1.0", null, null);
            Optional<TargetRoleResponse> res1 = appService.updateTargetRole(ORG_ID, "role-staged-1", sendReq);
            assertTrue(res1.isPresent());
            assertEquals("SENT", res1.get().status());

            TargetRole stagedRole = TargetRole.createNew(ORG_ID, "DEVOPS-ENG", "DevOps Engineer", "expert-1", "Valid desc",
                    List.of(), "1.0", RoleStatus.STAGED, "[]");
            when(manageUseCase.updateTargetRole(any(UpdateTargetRoleCommand.class))).thenReturn(Optional.of(stagedRole));
            UpdateTargetRoleRequest stagedReq = new UpdateTargetRoleRequest(
                    "DevOps Engineer", "expert-1", "Valid desc", null, "STAGED", "1.0", null, null);
            Optional<TargetRoleResponse> res2 = appService.updateTargetRole(ORG_ID, "role-staged-1", stagedReq);
            assertTrue(res2.isPresent());
            assertEquals("STAGED", res2.get().status());
        }

        @Test
        void f22_and_f23_utcid03_04_05_nullRoleIdInvalidStatusAndMissingRole() {
            UpdateTargetRoleRequest sendReq = new UpdateTargetRoleRequest(
                    "DevOps Engineer", "expert-1", "Valid desc", null, "SENT", "1.0", null, null);
            NullPointerException npe = assertThrows(NullPointerException.class,
                    () -> appService.updateTargetRole(ORG_ID, null, sendReq));
            assertEquals("id string cannot be null", npe.getMessage());

            UpdateTargetRoleRequest badStatusReq = new UpdateTargetRoleRequest(
                    "DevOps Engineer", "expert-1", "Valid desc", null, "UNKNOWN_STATUS", "1.0", null, null);
            IllegalArgumentException iae = assertThrows(IllegalArgumentException.class,
                    () -> appService.updateTargetRole(ORG_ID, "role-draft-1", badStatusReq));
            assertEquals("No enum constant com.adaptlearngraph.entities.domain.RoleStatus.UNKNOWN_STATUS", iae.getMessage());

            when(manageUseCase.updateTargetRole(any(UpdateTargetRoleCommand.class))).thenReturn(Optional.empty());
            assertTrue(appService.updateTargetRole(ORG_ID, "ROLE-INVALID", sendReq).isEmpty());
        }
    }
}
