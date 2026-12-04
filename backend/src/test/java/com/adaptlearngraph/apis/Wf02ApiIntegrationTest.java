package com.adaptlearngraph.apis;

import com.adaptlearngraph.dtos.TargetRoleFilter;
import com.adaptlearngraph.entities.domain.TargetRole;
import com.adaptlearngraph.helper.CompetencyMappings;
import com.adaptlearngraph.helper.MicroSkillMappings;
import com.adaptlearngraph.helper.TargetRoleMappings;
import org.modelmapper.ModelMapper;
import com.adaptlearngraph.repository.*;
import com.adaptlearngraph.services.*;
import com.adaptlearngraph.support.Neo4jTestContext;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.datatype.jsr310.JavaTimeModule;
import org.junit.jupiter.api.*;
import org.neo4j.driver.AuthTokens;
import org.neo4j.driver.Driver;
import org.neo4j.driver.GraphDatabase;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.testcontainers.containers.Neo4jContainer;

import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/**
 * Report 5 — WF-02 API Integration & State Transition Tests (MockMvc + Testcontainers Neo4j).
 * Covers TC-WF02-IT01..IT08 and TC-WF02-STT01.
 */
@DisplayName("WF-02 API Integration & State Transition Tests (MockMvc + Testcontainers Neo4j)")
@TestMethodOrder(MethodOrderer.MethodName.class)
class Wf02ApiIntegrationTest {

    private static final String ORG = "org-wf02-it";
    private static final String OTHER_ORG = "org-other-tenant";
    private static final ObjectMapper JSON = new ObjectMapper().registerModule(new JavaTimeModule());

    private static Neo4jContainer<?> neo4j;
    private static Driver driver;
    private static Neo4jTestContext graph;

    private static Neo4jCompetencyRepository competencyRepo;
    private static Neo4jMicroSkillRepository skillRepo;
    private static Neo4jTargetRoleRepository roleRepo;
    private static MockMvc mvc;

    @BeforeAll
    static void startContainers() throws Exception {
        neo4j = new Neo4jContainer<>("neo4j:5.26-community");
        neo4j.start();
        driver = GraphDatabase.driver(neo4j.getBoltUrl(), AuthTokens.basic("neo4j", neo4j.getAdminPassword()));
        graph = Neo4jTestContext.start(driver);
        new GraphSchemaMigrator(driver).migrate();

        competencyRepo = new Neo4jCompetencyRepository(
                graph.bean(CompetencyNodeRepository.class), graph.client(), graph.transactionManager());
        skillRepo = new Neo4jMicroSkillRepository(
                graph.bean(MicroSkillNodeRepository.class), graph.client(), graph.mappingContext(), graph.transactionManager());
        var prereqRepo = new Neo4jPrerequisiteRepository(
                graph.bean(MicroSkillNodeRepository.class), graph.client(), graph.mappingContext(), graph.transactionManager());
        var graphAdapter = new Neo4jTargetRoleGraphAdapter(graph.client(), graph.transactionManager());
        roleRepo = new Neo4jTargetRoleRepository(
                graph.bean(TargetRoleNodeRepository.class), graph.client(), graph.mappingContext(), graph.transactionManager());

        var mapper = new ModelMapper();
        new CompetencyMappings().register(mapper);
        new MicroSkillMappings().register(mapper);
        new TargetRoleMappings().register(mapper);
        var competencySvc = new CompetencyService(competencyRepo);
        var competencyApp = new CompetencyApplicationService(competencySvc, mapper);
        var skillSvc = new MicroSkillService(skillRepo);
        var skillApp = new MicroSkillApplicationService(skillSvc, skillSvc, skillSvc, skillSvc, mapper);
        var prereqSvc = new PrerequisiteService(prereqRepo, graphAdapter);
        var roleSvc = new TargetRoleService(roleRepo);
        var roleApp = new OrganizationTargetRoleApplicationService(roleSvc, roleSvc, roleSvc, mapper);

        mvc = MockMvcBuilders.standaloneSetup(
                new CompetencyController(competencyApp),
                new MicroSkillController(skillApp),
                new OrganizationTargetRoleController(roleApp),
                new TargetRoleGraphController(prereqSvc)
        ).build();
    }

    @AfterAll
    static void stopContainers() {
        if (graph != null) graph.close();
        if (driver != null) driver.close();
        if (neo4j != null) neo4j.stop();
    }

    @Test
    void tcWf02It01_competencyRejectedInputDoesNotMutateDb() throws Exception {
        String createBody = """
                {"code":"COMP-IT01","name":"Cloud Architecture","description":"Cloud architecture fundamentals"}
                """;
        mvc.perform(post("/api/v1/organizations/" + ORG + "/competencies")
                        .contentType(MediaType.APPLICATION_JSON).content(createBody))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.code").value("COMP-IT01"));

        int beforeCount = competencyRepo.findAllCompetencies(ORG, null).size();

        // Duplicate code -> 409 Conflict, DB count unchanged
        mvc.perform(post("/api/v1/organizations/" + ORG + "/competencies")
                        .contentType(MediaType.APPLICATION_JSON).content(createBody))
                .andExpect(status().isConflict());

        assertEquals(beforeCount, competencyRepo.findAllCompetencies(ORG, null).size());
    }

    @Test
    void tcWf02It02_competencyMissingPermissionOrInvalidTarget() throws Exception {
        int beforeCount = competencyRepo.findAllCompetencies(ORG, null).size();
        // Blank name on create -> 400 Bad Request, DB unchanged
        mvc.perform(post("/api/v1/organizations/" + ORG + "/competencies")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"code":"COMP-BAD","name":"","description":"Invalid blank name"}
                                """))
                .andExpect(status().isBadRequest());
        assertEquals(beforeCount, competencyRepo.findAllCompetencies(ORG, null).size());
    }

    @Test
    void tcWf02It03_microSkillRejectedInputDoesNotMutateDb() throws Exception {
        String createSkill = """
                {"code":"MS-IT03","name":"Docker Containers","description":"Containerization","status":"ACTIVE"}
                """;
        mvc.perform(post("/api/v1/organizations/" + ORG + "/micro-skills")
                        .header("X-User-Role", "DOMAIN_EXPERT")
                        .contentType(MediaType.APPLICATION_JSON).content(createSkill))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.code").value("MS-IT03"));

        int beforeCount = skillRepo.search(ORG, null, null).size();

        // Duplicate code -> 409 Conflict, DB count unchanged
        mvc.perform(post("/api/v1/organizations/" + ORG + "/micro-skills")
                        .header("X-User-Role", "DOMAIN_EXPERT")
                        .contentType(MediaType.APPLICATION_JSON).content(createSkill))
                .andExpect(status().isConflict());

        assertEquals(beforeCount, skillRepo.search(ORG, null, null).size());
    }

    @Test
    void tcWf02It04_microSkillMissingPermissionReturns403() throws Exception {
        String createSkill = """
                {"code":"MS-FORBID","name":"Unauthorized Skill","description":"Should fail","status":"ACTIVE"}
                """;
        mvc.perform(post("/api/v1/organizations/" + ORG + "/micro-skills")
                        .header("X-User-Role", "EMPLOYEE")
                        .contentType(MediaType.APPLICATION_JSON).content(createSkill))
                .andExpect(status().isForbidden());

        assertTrue(skillRepo.search(ORG, null, null).stream().noneMatch(s -> "MS-FORBID".equals(s.getCode())));
    }

    @Test
    void tcWf02It05_targetRoleRejectedInputDoesNotMutateDb() throws Exception {
        String createRole = """
                {"code":"ROLE-IT05","name":"Platform Engineer","description":"Builds platform","levels":["Junior"],"levelDurations":{"Junior":"2 weeks"}}
                """;
        mvc.perform(post("/api/v1/organizations/" + ORG + "/target-roles")
                        .header("X-User-Role", "LD_MANAGER")
                        .contentType(MediaType.APPLICATION_JSON).content(createRole))
                .andExpect(status().isCreated());

        int beforeCount = roleRepo.findByOrganizationId(ORG, new TargetRoleFilter(null, null)).size();

        // Duplicate code -> 409 Conflict, DB unchanged
        mvc.perform(post("/api/v1/organizations/" + ORG + "/target-roles")
                        .header("X-User-Role", "LD_MANAGER")
                        .contentType(MediaType.APPLICATION_JSON).content(createRole))
                .andExpect(status().isConflict());

        assertEquals(beforeCount, roleRepo.findByOrganizationId(ORG, new TargetRoleFilter(null, null)).size());
    }

    @Test
    void tcWf02It06_targetRoleMissingPermissionReturns403() throws Exception {
        String createRole = """
                {"code":"ROLE-EMP-FORBID","name":"Forbidden Role","description":"Should fail","levels":["Junior"]}
                """;
        mvc.perform(post("/api/v1/organizations/" + ORG + "/target-roles")
                        .header("X-User-Role", "EMPLOYEE")
                        .contentType(MediaType.APPLICATION_JSON).content(createRole))
                .andExpect(status().isForbidden());

        assertTrue(roleRepo.findByOrganizationId(ORG, new TargetRoleFilter(null, null)).stream().noneMatch(r -> "ROLE-EMP-FORBID".equals(r.getCode())));
    }

    @Test
    void tcWf02It07_targetRoleGraphNotFoundReturns404() throws Exception {
        mvc.perform(get("/api/v1/organizations/" + ORG + "/target-roles/non-existent-role/graph"))
                .andExpect(status().isNotFound());
    }

    @Test
    void tcWf02It08_targetRoleGraphCrossTenantReturns404() throws Exception {
        TargetRole role = TargetRole.createNew(ORG, "ROLE-IT08", "Graph Tenant Role", "Tenant isolated");
        TargetRole saved = roleRepo.save(role);

        mvc.perform(get("/api/v1/organizations/" + OTHER_ORG + "/target-roles/" + saved.getId().value() + "/graph"))
                .andExpect(status().isNotFound());
    }

    @Test
    void tcWf02Stt01_targetRoleStateTransitionsEndToEnd() throws Exception {
        // Setup competency & skill in Neo4j
        MvcResult compRes = mvc.perform(post("/api/v1/organizations/" + ORG + "/competencies")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"code":"COMP-STT01","name":"Backend Systems","description":"Backend engineering"}
                                """))
                .andExpect(status().isCreated()).andReturn();
        String compId = JSON.readTree(compRes.getResponse().getContentAsString()).get("id").asText();

        MvcResult skillRes = mvc.perform(post("/api/v1/organizations/" + ORG + "/micro-skills")
                        .header("X-User-Role", "DOMAIN_EXPERT")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"code":"MS-STT01","name":"Spring Data","description":"Spring Data JPA/Neo4j","status":"ACTIVE"}
                                """))
                .andExpect(status().isCreated()).andReturn();
        String skillId = JSON.readTree(skillRes.getResponse().getContentAsString()).get("id").asText();

        // 1. L&D Manager creates DRAFT
        MvcResult roleRes = mvc.perform(post("/api/v1/organizations/" + ORG + "/target-roles")
                        .header("X-User-Role", "LD_MANAGER")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"code":"ROLE-STT01","name":"Backend Architect","description":"Designs backend","assignedExpertId":"expert-1","levels":["Junior"],"levelDurations":{"Junior":"4 weeks"}}
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("DRAFT"))
                .andReturn();
        JsonNode roleJson = JSON.readTree(roleRes.getResponse().getContentAsString());
        String roleId = roleJson.get("id").asText();

        // Invalid skip: DRAFT -> ACTIVE directly must fail (Incomplete or invalid)
        mvc.perform(put("/api/v1/organizations/" + ORG + "/target-roles/" + roleId)
                        .header("X-User-Role", "LD_MANAGER")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"status":"ACTIVE"}
                                """))
                .andExpect(status().is4xxClientError());

        // 2. DRAFT -> SENT
        mvc.perform(put("/api/v1/organizations/" + ORG + "/target-roles/" + roleId)
                        .header("X-User-Role", "LD_MANAGER")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"status":"SENT"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("SENT"));

        // 3. Expert configures & submits: SENT -> SUBMITTED
        String configBody = String.format("""
                {"status":"SUBMITTED","levelCompetencies":{"Junior":["%s"]},"competencyIds":["%s"],"skillTargets":[{"skillId":"%s","skillCode":"MS-STT01","skillName":"Spring Data","level":"Junior","requiredKnowledgeLevels":["FOUNDATION"]}]}
                """, compId, compId, skillId);
        mvc.perform(put("/api/v1/organizations/" + ORG + "/target-roles/" + roleId)
                        .header("X-User-Role", "DOMAIN_EXPERT")
                        .header("X-User-Id", "expert-1")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(configBody))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("SUBMITTED"));

        // 4. L&D returns with feedback: SUBMITTED -> REJECTED
        mvc.perform(put("/api/v1/organizations/" + ORG + "/target-roles/" + roleId)
                        .header("X-User-Role", "LD_MANAGER")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"status":"REJECTED","rejectionReason":"Add Intermediate knowledge level"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("REJECTED"));

        // 5. Expert resubmits: REJECTED -> SUBMITTED
        mvc.perform(put("/api/v1/organizations/" + ORG + "/target-roles/" + roleId)
                        .header("X-User-Role", "DOMAIN_EXPERT")
                        .header("X-User-Id", "expert-1")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(configBody))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("SUBMITTED"));

        // 6. L&D publishes: SUBMITTED -> ACTIVE (PUBLISHED)
        mvc.perform(put("/api/v1/organizations/" + ORG + "/target-roles/" + roleId)
                        .header("X-User-Role", "LD_MANAGER")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"status":"ACTIVE"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("ACTIVE"));

        // 7. L&D unpublishes: ACTIVE -> UNPUBLISHED
        mvc.perform(put("/api/v1/organizations/" + ORG + "/target-roles/" + roleId)
                        .header("X-User-Role", "LD_MANAGER")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"status":"UNPUBLISHED"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("UNPUBLISHED"));
    }
}
