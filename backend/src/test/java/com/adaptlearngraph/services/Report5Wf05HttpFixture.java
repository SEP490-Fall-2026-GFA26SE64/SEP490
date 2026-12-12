package com.adaptlearngraph.services;

import com.adaptlearngraph.apis.*;
import com.adaptlearngraph.advice.AssessmentPolicyExceptionHandler;
import com.adaptlearngraph.advice.CurrentRoleFlowExceptionHandler;
import com.adaptlearngraph.advice.RequirementPathwayExceptionHandler;
import com.adaptlearngraph.advice.RuleAssessmentExceptionHandler;
import com.adaptlearngraph.advice.SharedSkillAssessmentExceptionHandler;
import com.adaptlearngraph.config.ScopedAssessmentPolicySecurity;
import com.adaptlearngraph.config.WorkspaceEntitlementConfiguration;
import com.adaptlearngraph.config.WorkspaceInitialPathwaySecurity;
import com.adaptlearngraph.entities.domain.SubscriptionAccessPolicy;
import com.adaptlearngraph.exception.SubscriptionFailure;
import com.adaptlearngraph.repository.*;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.AfterEach;
import org.springframework.context.annotation.AnnotatedBeanDefinitionReader;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mock.web.MockServletContext;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.test.context.support.TestPropertySourceUtils;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.support.GenericWebApplicationContext;
import org.springframework.web.servlet.config.annotation.EnableWebMvc;

import java.util.UUID;

import static org.mockito.Mockito.mock;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

abstract class Report5Wf05HttpFixture {
    static final String BASE = "/api/v1/employee/baseline-attempts";
    static final String TARGET = "/api/v1/employee/target-role-selection";
    static final String PATH = "/api/v1/employee/initial-pathway-requests";
    static final String REVIEW = "/api/v1/expert/initial-pathways/";
    static final String SKILL = "/api/v1/assessment-policies/SKILL_ASSESSMENT/shared";
    static final String RIASEC = "/api/v1/employee/riasec";
    final ObjectMapper json = new ObjectMapper().findAndRegisterModules();
    private GenericWebApplicationContext web;
    MockMvc mvc;
    SubscriptionAccessPolicy.Actor identity;

    @EnableWebMvc
    @EnableWebSecurity
    static class WebConfiguration {}

    void connect(InitialPathwayPorts.Actors actors, Object... controllers) {
        closeWeb();
        web = new GenericWebApplicationContext(new MockServletContext());
        web.getEnvironment().setActiveProfiles("local", "workspace-baseline");
        TestPropertySourceUtils.addInlinedPropertiesToEnvironment(web,
                "assessment.baseline.workspace.enabled=true", "pathway.initial.enabled=true", "riasec.enabled=true");
        new AnnotatedBeanDefinitionReader(web).register(WebConfiguration.class, WorkspaceEntitlementConfiguration.class,
                ScopedAssessmentPolicySecurity.class, WorkspaceInitialPathwaySecurity.class,
                AssessmentPolicyExceptionHandler.class, CurrentRoleFlowExceptionHandler.class,
                RequirementPathwayExceptionHandler.class, RuleAssessmentExceptionHandler.class,
                SharedSkillAssessmentExceptionHandler.class);
        web.registerBean(ObjectMapper.class, () -> json);
        web.registerBean(SubscriptionIdentity.class, () -> () -> {
            if (identity == null) throw new SubscriptionFailure(SubscriptionFailure.Code.UNAUTHENTICATED, "Sign in required");
            return new SubscriptionIdentity.Context(identity, null);
        });
        // Trusted session and entitlement are fixture ports. Reuse the actual role/CSRF chains.
        web.registerBean(SubscriptionWorkspaceStore.class, () -> mock(SubscriptionWorkspaceStore.class));
        web.registerBean(TargetRoleRepository.class, () -> mock(TargetRoleRepository.class));
        web.registerBean(TargetRoleCatalogPort.class, () -> mock(TargetRoleCatalogPort.class));
        web.registerBean(InitialPathwayPorts.Actors.class, () -> actors);
        for (Object controller : controllers) registerController(controller);
        web.refresh();
        mvc = MockMvcBuilders.webAppContextSetup(web).apply(springSecurity()).build();
    }

    private <T> void registerController(T controller) {
        @SuppressWarnings("unchecked")
        Class<T> type = (Class<T>) controller.getClass();
        web.registerBean(type, () -> controller);
    }

    @AfterEach
    void closeWeb() {
        if (web != null) {
            web.close();
            web = null;
        }
    }

    void employee(RuleAssessmentAttemptPersistenceTest fixture) {
        employee(fixture, fixture.f.org, fixture.f.actor);
    }

    void employee(RuleAssessmentAttemptPersistenceTest fixture, UUID organization, UUID account) {
        fixture.current = new RoleBaselineFlow.Actor(organization, account);
        identity = new SubscriptionAccessPolicy.Actor(account, organization, true, true,
                java.util.Set.of(SubscriptionAccessPolicy.Role.EMPLOYEE), true);
    }

    void pathwayEmployee(RequirementPathwayPersistenceTest fixture) {
        employee(fixture.a);
        fixture.actor = new InitialPathwayPorts.Actor(fixture.a.f.org, fixture.a.f.actor, InitialPathwayPorts.Role.EMPLOYEE);
    }

    RuleAssessmentController assessments(RuleAssessmentAttemptService service) {
        return new RuleAssessmentController(service, json, new RuleAssessmentDemoService(service, database().bean(OrganizationMembershipJpaRepository.class)));
    }

    RequirementPathwayController pathway(RequirementPathwayPersistenceTest fixture) {
        var access = new RequirementPathwayAccess(() -> fixture.actor, fixture.a.selections, fixture.rules,
                fixture.revisions, fixture.admission, fixture.assignments, fixture.data, fixture.catalog,
                mock(ModuleAuthoringPort.class), json);
        var view = new RequirementPathwayView(() -> fixture.actor, fixture.rules, fixture.revisions, fixture.admission, access);
        return new RequirementPathwayController(fixture.admission, view, fixture.review, json, null);
    }

    static com.adaptlearngraph.support.JpaTestContext database() {
        return ScopedAssessmentPolicyPersistenceTest.db;
    }

    static JdbcTemplate sql() {
        return ScopedAssessmentPolicyPersistenceTest.sql;
    }

    String rows(String table, String field, Object value) {
        return sql().queryForObject("SELECT coalesce(jsonb_agg(to_jsonb(t) ORDER BY to_jsonb(t)::text)::text, '[]') "
                + "FROM platform." + table + " t WHERE " + field + "=?", String.class, value);
    }

    ResultActions mutation(MockHttpServletRequestBuilder request, Object body, UUID key) throws Exception {
        request.with(csrf()).header("Idempotency-Key", key.toString());
        if (body != null) request.contentType("application/json").content(json.writeValueAsBytes(body));
        return mvc.perform(request);
    }

    ResultActions mutation(MockHttpServletRequestBuilder request, Object body) throws Exception {
        return mutation(request, body, UUID.randomUUID());
    }

    MvcResult error(ResultActions response, int status, String code) throws Exception {
        return response.andExpect(status().is(status)).andExpect(jsonPath("$.code").value(code)).andReturn();
    }

    JsonNode body(ResultActions response, int status) throws Exception {
        var result = response.andReturn().getResponse();
        org.assertj.core.api.Assertions.assertThat(result.getStatus()).as("Response: %s", result.getContentAsString())
                .isEqualTo(status);
        return json.readTree(result.getContentAsByteArray());
    }

    RuleAssessmentAttemptService.View attempt(ResultActions response) throws Exception {
        return json.treeToValue(body(response, 200), RuleAssessmentAttemptService.View.class);
    }
}
