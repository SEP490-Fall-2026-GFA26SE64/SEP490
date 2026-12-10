package com.adaptlearngraph.apis;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import com.adaptlearngraph.config.WorkspaceEntitlementConfiguration;
import com.adaptlearngraph.entities.domain.SubscriptionAccessPolicy.Actor;
import com.adaptlearngraph.entities.domain.SubscriptionAccessPolicy.Role;
import com.adaptlearngraph.repository.CurrentRoleSelectionStore;
import com.adaptlearngraph.repository.DevelopmentReportJpaRepository;
import com.adaptlearngraph.repository.SubscriptionIdentity;
import com.adaptlearngraph.repository.SubscriptionWorkspaceStore;
import com.adaptlearngraph.repository.TargetRoleCatalogPort;
import com.adaptlearngraph.repository.TargetRoleRepository;
import com.adaptlearngraph.services.EmployeeDevelopmentReportService;
import com.adaptlearngraph.services.RequirementPathwayAdmissionService;
import com.adaptlearngraph.services.RequirementPathwayView;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

/**
 * FR-04.07 L&D employee development routes through real MVC parsing, the workspace SecurityFilterChain and its
 * entitlement filter, and the real report service; identity, workspace and report stores are test doubles.
 */
@WebMvcTest(controllers = EmployeeDevelopmentController.class,
        properties = {"pathway.initial.enabled=true", "assessment.baseline.workspace.enabled=true"})
@Import({WorkspaceEntitlementConfiguration.class, EmployeeDevelopmentApiIntegrationTest.Reports.class})
@ActiveProfiles({"local", "workspace-baseline"})
class EmployeeDevelopmentApiIntegrationTest {
    static final UUID ORGANIZATION = new UUID(0, 701);
    static final String BASE = "/api/v1/ld/development/employees";

    @TestConfiguration(proxyBeanMethods = false)
    static class Reports {
        @Bean EmployeeDevelopmentReportService employeeDevelopmentReportService(EmployeeDevelopmentReportService.Managers managers,
                SubscriptionWorkspaceStore workspaces, CurrentRoleSelectionStore selections, DevelopmentReportJpaRepository reports,
                RequirementPathwayView pathways, RequirementPathwayAdmissionService admission) {
            return new EmployeeDevelopmentReportService(managers, workspaces, selections, reports, pathways, admission);
        }
    }

    @Autowired MockMvc mvc;
    @MockitoBean SubscriptionIdentity identity;
    @MockitoBean SubscriptionWorkspaceStore workspaces;
    @MockitoBean TargetRoleRepository targetRoles;
    @MockitoBean TargetRoleCatalogPort targetRoleCatalog;
    @MockitoBean EmployeeDevelopmentReportService.Managers managers;
    @MockitoBean CurrentRoleSelectionStore selections;
    @MockitoBean DevelopmentReportJpaRepository reports;
    @MockitoBean RequirementPathwayView pathways;
    @MockitoBean RequirementPathwayAdmissionService admission;

    private void signedInAs(Role role) {
        var actor = new Actor(new UUID(0, 702), ORGANIZATION, true, true, Set.of(role), true);
        when(identity.current()).thenReturn(new SubscriptionIdentity.Context(actor, null));
        when(managers.requireOrganization()).thenReturn(ORGANIZATION);
    }

    @Test
    void employeeDetailRejectsANonUuidIdentifierWithASafeNoStore400BeforeAnyOrganizationRead() throws Exception {
        signedInAs(Role.LD_MANAGER);
        mvc.perform(get(BASE + "/not-a-uuid"))
                .andExpect(status().isBadRequest())
                .andExpect(header().string("Cache-Control", "no-store"))
                .andExpect(jsonPath("$.code").value("INVALID_REQUEST"))
                .andExpect(jsonPath("$.retryable").value(false))
                .andExpect(jsonPath("$.correlationId").isNotEmpty())
                .andExpect(jsonPath("$.employee").doesNotExist());
        verify(workspaces).require(any(), eq(ORGANIZATION), any(), any());
        verifyNoInteractions(managers, reports, selections, pathways, admission);
        verify(workspaces, never()).members(any());
    }

    @Test
    void competencyIsReadOnlyAndAcceptsOnlyScopedDepartmentAndPositionFilters() throws Exception {
        String path="/api/v1/ld/development/competency";
        signedInAs(Role.EMPLOYEE);
        mvc.perform(get(path)).andExpect(status().isForbidden());
        verifyNoInteractions(reports,admission);
        signedInAs(Role.LD_MANAGER);
        mvc.perform(get(path).param("department","bad")).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_REQUEST"));
        mvc.perform(get(path).param("department","__none__").param("jobPosition",UUID.randomUUID().toString()))
                .andExpect(status().isOk()).andExpect(header().string("Cache-Control","no-store"))
                .andExpect(jsonPath("$.employees").value(0)).andExpect(jsonPath("$.skills").isEmpty());
    }

    @Test
    void employeeRoleIsForbiddenFromTheListAndDetailWhileTheLdManagerCanReadTheList() throws Exception {
        signedInAs(Role.EMPLOYEE);
        mvc.perform(get(BASE)).andExpect(status().isForbidden()).andExpect(jsonPath("$.employees").doesNotExist());
        mvc.perform(get(BASE + "/" + UUID.randomUUID())).andExpect(status().isForbidden())
                .andExpect(jsonPath("$.employee").doesNotExist());
        verifyNoInteractions(managers, reports, selections, pathways, admission);
        verify(workspaces, never()).members(any());

        signedInAs(Role.LD_MANAGER);
        when(workspaces.members(ORGANIZATION)).thenReturn(List.of());
        mvc.perform(get(BASE)).andExpect(status().isOk())
                .andExpect(header().string("Cache-Control", "no-store"))
                .andExpect(jsonPath("$.employees").isArray());
        verify(managers).requireOrganization();
    }
}
