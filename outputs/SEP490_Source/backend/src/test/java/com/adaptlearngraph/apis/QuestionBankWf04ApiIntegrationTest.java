package com.adaptlearngraph.apis;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.adaptlearngraph.entities.domain.QuestionBank.Actor;
import com.adaptlearngraph.entities.domain.QuestionBank.Choice;
import com.adaptlearngraph.entities.domain.QuestionBank.Failure;
import com.adaptlearngraph.helper.ModelMapperFactory;
import com.adaptlearngraph.helper.QuestionBankMappings;
import com.adaptlearngraph.repository.AssessmentItemKnowledgeMappingJpaRepository;
import com.adaptlearngraph.repository.ItemVersionJpaRepository;
import com.adaptlearngraph.repository.JpaQuestionBankStore;
import com.adaptlearngraph.repository.PostgresAdvisoryLocks;
import com.adaptlearngraph.repository.QuestionBankJpaRepository;
import com.adaptlearngraph.repository.QuestionBankPorts.Catalog;
import com.adaptlearngraph.repository.ReviewSubmissionNotifications;
import com.adaptlearngraph.services.QuestionBankApplicationService;
import com.adaptlearngraph.services.QuestionBankService;
import com.adaptlearngraph.support.JpaTestContext;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.persistence.EntityManager;
import java.time.Clock;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import org.flywaydb.core.Flyway;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.mockito.Mockito;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.datasource.DataSourceTransactionManager;
import org.springframework.jdbc.datasource.DriverManagerDataSource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.transaction.support.TransactionTemplate;
import org.testcontainers.containers.PostgreSQLContainer;

/**
 * Report 5 — WF-04 Question Bank API integration tests TC-WF04-IT01..IT06 and the state transition TC-WF04-STT01.
 * Real HTTP handling through {@link QuestionBankController} (MockMvc) and the real {@link JpaQuestionBankStore}
 * on a PostgreSQL Testcontainer migrated with the workspace Flyway scripts. Only the Neo4j skill catalog is stubbed.
 * Every rejected request is followed by a database read proving that nothing was written.
 */
class QuestionBankWf04ApiIntegrationTest {
    private static final String PATH = "/api/v1/question-bank";
    private static final PostgreSQLContainer<?> POSTGRES = new PostgreSQLContainer<>("postgres:17.6-alpine");
    private static final UUID ORG = UUID.randomUUID();
    private static final UUID FOREIGN = UUID.randomUUID();
    private static final UUID EXPERT = UUID.randomUUID();
    private static final UUID PEER = UUID.randomUUID();
    private static final UUID LD = UUID.randomUUID();
    private static final UUID EMPLOYEE = UUID.randomUUID();
    private static final UUID FOREIGN_EXPERT = UUID.randomUUID();
    private static final ObjectMapper JSON = new ObjectMapper().findAndRegisterModules();

    private static JdbcTemplate jdbc;
    private static JpaTestContext persistence;
    private static MockMvc mvc;
    private static volatile Actor actor;

    @BeforeAll
    static void start() {
        POSTGRES.start();
        var source = new DriverManagerDataSource(POSTGRES.getJdbcUrl(), POSTGRES.getUsername(), POSTGRES.getPassword());
        jdbc = new JdbcTemplate(source);
        Flyway.configure().dataSource(source).locations("classpath:db/workspace-migration").load().migrate();
        jdbc.update("INSERT INTO platform.organization(organization_id,code,name) VALUES (?,'QB_WF04_A','A'),(?,'QB_WF04_B','B')", ORG, FOREIGN);
        var members = new TransactionTemplate(new DataSourceTransactionManager(source));
        members.executeWithoutResult(s -> {
            member(EXPERT, ORG, "DOMAIN_EXPERT");
            member(PEER, ORG, "DOMAIN_EXPERT");
            member(LD, ORG, "LD_MANAGER");
            // The Employee actor is refused by the staff role check before any store access, so no membership row is needed.
            member(FOREIGN_EXPERT, FOREIGN, "DOMAIN_EXPERT");
        });
        persistence = JpaTestContext.start(source);
        var store = new JpaQuestionBankStore(persistence.bean(QuestionBankJpaRepository.class),
                persistence.bean(ItemVersionJpaRepository.class),
                new PostgresAdvisoryLocks(persistence.bean(EntityManager.class)),
                new TransactionTemplate(persistence.transactionManager()), JSON,
                persistence.bean(AssessmentItemKnowledgeMappingJpaRepository.class));
        Catalog catalog = new Catalog() {
            @Override public List<Choice> skills(Actor a) { return List.of(new Choice("skill", "SQL joins")); }
            @Override public String requireSkill(Actor a, String id) {
                if (!"skill".equals(id)) throw new Failure(400, "Invalid skill");
                return "SQL joins";
            }
            @Override public String requireKnowledge(Actor a, String skill, String level) {
                requireSkill(a, skill);
                if (!Set.of("FOUNDATION", "INTERMEDIATE", "ADVANCED").contains(level)) throw new Failure(400, "Invalid knowledge");
                return "1.0";
            }
            @Override public List<Choice> experts(Actor a) { return List.of(new Choice(EXPERT.toString(), "Expert"), new Choice(PEER.toString(), "Peer")); }
            @Override public List<Choice> managers(Actor a) { return List.of(new Choice(LD.toString(), "L&D")); }
            @Override public void requireExpert(Actor a, UUID id) {
                if (!List.of(EXPERT, PEER, FOREIGN_EXPERT).contains(id)) throw new Failure(409, "Inactive Expert");
            }
        };
        var service = new QuestionBankService(() -> actor, catalog, store, Clock.systemUTC(), 500, 10_485_760,
                Mockito.mock(ReviewSubmissionNotifications.class));
        mvc = MockMvcBuilders.standaloneSetup(new QuestionBankController(new QuestionBankApplicationService(service,
                ModelMapperFactory.create(List.of(new QuestionBankMappings()))))).build();
    }

    @AfterAll
    static void stop() {
        if (persistence != null) persistence.close();
        POSTGRES.stop();
    }

    private static void member(UUID id, UUID organization, String role) {
        UUID membership = UUID.randomUUID();
        jdbc.update("INSERT INTO platform.account(account_id,organization_id,identifier,normalized_identifier,password_hash) VALUES (?,?,?,?, 'test-only')",
                id, organization, id + "@example.test", id + "@example.test");
        jdbc.update("INSERT INTO platform.organization_membership(membership_id,account_id,organization_id,active,created_at,updated_at) VALUES (?,?,?,true,now(),now())",
                membership, id, organization);
        jdbc.update("INSERT INTO platform.organization_membership_role VALUES (?,?)", membership, role);
    }

    private static void as(UUID id, String role) { actor = new Actor(id, id.equals(FOREIGN_EXPERT) ? FOREIGN : ORG, role); }
    private static void asExpert() { as(EXPERT, "DOMAIN_EXPERT"); }
    private static void asManager() { as(LD, "LD_MANAGER"); }

    private static Map<String, Object> content(String prompt) {
        return Map.of("prompt", prompt, "options", List.of("LEFT JOIN", "INNER JOIN", "CROSS JOIN", "SELF JOIN"),
                "correctAnswer", 0, "skillId", "skill", "knowledgeLevel", "FOUNDATION", "mandatory", false,
                "explanation", "LEFT JOIN keeps every row of the left table.");
    }

    private static ResultActions postJson(String path, Object body) throws Exception {
        return mvc.perform(post(PATH + path).contentType(MediaType.APPLICATION_JSON).content(JSON.writeValueAsString(body)));
    }

    /** Creates a complete draft as the responsible Expert and returns the created question node. */
    private static JsonNode create(String prompt) throws Exception {
        asExpert();
        String body = postJson("/questions", Map.of("content", content(prompt), "acknowledgeDuplicates", true))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        return find(JSON.readTree(body), prompt);
    }

    private static JsonNode find(JsonNode view, String prompt) {
        for (JsonNode q : view.get("questions")) {
            if (q.get("versions").get(q.get("versions").size() - 1).get("content").get("prompt").asText().equals(prompt)) return q;
        }
        throw new AssertionError("Question not found: " + prompt);
    }

    private static JsonNode reload(String prompt) throws Exception {
        UUID saved = actor.id();
        String role = actor.role();
        asExpert();
        JsonNode view = JSON.readTree(mvc.perform(get(PATH)).andExpect(status().isOk()).andReturn().getResponse().getContentAsString());
        as(saved, role);
        return find(view, prompt);
    }

    private static ResultActions command(JsonNode q, long revision, String action, String reason) throws Exception {
        var body = new java.util.HashMap<String, Object>();
        body.put("id", q.get("id").asText());
        body.put("expectedRevision", revision);
        body.put("action", action);
        body.put("reason", reason);
        return postJson("/commands", body);
    }

    private static JsonNode ok(JsonNode q, String action, String reason, String prompt) throws Exception {
        JsonNode current = reload(prompt);
        command(current, current.get("revision").asLong(), action, reason).andExpect(status().isOk());
        return reload(prompt);
    }

    private static String latestState(JsonNode q) { return q.get("versions").get(q.get("versions").size() - 1).get("state").asText(); }
    private static String document() { return jdbc.queryForObject("SELECT document::text FROM platform.question_bank_workspace WHERE organization_id=?", String.class, ORG); }
    private static int identities() { return jdbc.queryForObject("SELECT count(*) FROM platform.question_bank_identity", Integer.class); }

    // ---------- FR-WF04-01 Author and import questions ----------

    @Test
    @DisplayName("TC-WF04-IT01 Rejected input: a client-supplied question code is refused with 400 and nothing is stored")
    void suppliedCodeIsRejected() throws Exception {
        create("IT01 seed question");
        String before = document();
        int codes = identities();

        postJson("/questions", Map.of("code", "CUSTOM-001", "content", content("IT01 custom code"), "acknowledgeDuplicates", true))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Question codes are generated automatically. Remove code and use the latest template."));

        assertThat(document()).isEqualTo(before);
        assertThat(identities()).isEqualTo(codes);
    }

    @Test
    @DisplayName("TC-WF04-IT02 Missing permission: L&D cannot author and an Employee cannot read the bank (403)")
    void managerCannotAuthorAndEmployeeCannotRead() throws Exception {
        create("IT02 seed question");
        String before = document();

        asManager();
        postJson("/questions", Map.of("content", content("IT02 by manager"), "acknowledgeDuplicates", true))
                .andExpect(status().isForbidden()).andExpect(jsonPath("$.message").value("Expert authoring required"));
        as(EMPLOYEE, "EMPLOYEE");
        mvc.perform(get(PATH)).andExpect(status().isForbidden())
                .andExpect(jsonPath("$.message").value("Question Bank staff access required"))
                .andExpect(jsonPath("$.questions").doesNotExist());

        assertThat(document()).isEqualTo(before);
    }

    // ---------- FR-WF04-02 Review and version ----------

    @Test
    @DisplayName("TC-WF04-IT03 Rejected input: approval with a stale revision returns 409 and the version stays SUBMITTED")
    void staleApprovalIsRejected() throws Exception {
        String prompt = "IT03 stale approval";
        create(prompt);
        ok(null, "SUBMIT", null, prompt);
        asManager();
        JsonNode viewed = ok(null, "VIEW", null, prompt);
        String before = document();

        command(viewed, viewed.get("revision").asLong() - 1, "APPROVE", null)
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.message").value("Question changed. Reload and review the current version."));

        assertThat(document()).isEqualTo(before);
        assertThat(latestState(reload(prompt))).isEqualTo("SUBMITTED");
    }

    @Test
    @DisplayName("TC-WF04-IT04 Missing permission: an Expert calling bulk approval receives 403")
    void expertCannotBulkApprove() throws Exception {
        String prompt = "IT04 bulk approval";
        create(prompt);
        JsonNode submitted = ok(null, "SUBMIT", null, prompt);
        String before = document();

        asExpert();
        postJson("/approve", Map.of("questions", List.of(Map.of("id", submitted.get("id").asText(),
                "expectedRevision", submitted.get("revision").asLong(), "action", "APPROVE")), "markReviewed", true))
                .andExpect(status().isForbidden()).andExpect(jsonPath("$.message").value("L&D Manager required"));

        assertThat(document()).isEqualTo(before);
        assertThat(latestState(reload(prompt))).isEqualTo("SUBMITTED");
    }

    // ---------- FR-WF04-03 Security, history and availability ----------

    @Test
    @DisplayName("TC-WF04-IT05 Rejected input: retirement of a never-published question returns 409")
    void retirementOfDraftIsRejected() throws Exception {
        String prompt = "IT05 draft retirement";
        JsonNode draft = create(prompt);
        String before = document();

        command(draft, draft.get("revision").asLong(), "REQUEST_RETIRE", "Outdated")
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.message").value("Publish a question before requesting availability changes"));

        assertThat(document()).isEqualTo(before);
        assertThat(reload(prompt).get("request").isNull()).isTrue();
    }

    @Test
    @DisplayName("TC-WF04-IT06 Missing permission: a peer Expert gets 403 and another organization's Expert gets 404")
    void peerAndForeignExpertAreDenied() throws Exception {
        String prompt = "IT06 permission";
        create(prompt);
        ok(null, "SUBMIT", null, prompt);
        asManager();
        ok(null, "VIEW", null, prompt);
        JsonNode published = ok(null, "APPROVE", null, prompt);
        String before = document();

        as(PEER, "DOMAIN_EXPERT");
        command(published, published.get("revision").asLong(), "REQUEST_RETIRE", "Not mine")
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.message").value("Only the responsible Expert can change this question"));
        as(FOREIGN_EXPERT, "DOMAIN_EXPERT");
        mvc.perform(get(PATH)).andExpect(status().isOk()).andExpect(jsonPath("$.questions.length()").value(0));
        command(published, published.get("revision").asLong(), "REQUEST_RETIRE", "Other organization")
                .andExpect(status().isNotFound()).andExpect(jsonPath("$.message").value("Question not found"));

        assertThat(document()).isEqualTo(before);
    }

    // ---------- TR-WF04-01 Question version and availability states ----------

    @Test
    @DisplayName("TC-WF04-STT01 DRAFT→SUBMITTED→DRAFT(returned)→SUBMITTED→PUBLISHED→successor DRAFT; NOT_RETIRED→RETIREMENT_REQUESTED→RETIRED")
    void questionLifecycleTransitions() throws Exception {
        String prompt = "STT01 lifecycle";
        JsonNode q = create(prompt);
        assertThat(latestState(q)).isEqualTo("DRAFT");

        asManager();
        command(q, q.get("revision").asLong(), "APPROVE", null)
                .andExpect(status().isConflict()).andExpect(jsonPath("$.message").value("Question is not eligible for approval"));

        asExpert();
        assertThat(latestState(ok(q, "SUBMIT", null, prompt))).isEqualTo("SUBMITTED");
        asManager();
        JsonNode returned = ok(q, "RETURN", "Clarify the explanation", prompt);
        assertThat(latestState(returned)).isEqualTo("DRAFT");
        assertThat(returned.get("versions").get(0).get("reason").asText()).isEqualTo("Clarify the explanation");
        asExpert();
        assertThat(latestState(ok(q, "SUBMIT", null, prompt))).isEqualTo("SUBMITTED");
        asManager();
        ok(q, "VIEW", null, prompt);
        JsonNode published = ok(q, "APPROVE", null, prompt);
        assertThat(latestState(published)).isEqualTo("PUBLISHED");
        assertThat(published.get("versions").get(0).get("reviewedBy").asText()).isEqualTo(LD.toString());

        asExpert();
        JsonNode successor = ok(q, "SUCCESSOR", null, prompt);
        assertThat(successor.get("versions")).hasSize(2);
        assertThat(successor.get("versions").get(0).get("state").asText()).isEqualTo("PUBLISHED");
        assertThat(successor.get("versions").get(1).get("state").asText()).isEqualTo("DRAFT");

        JsonNode requested = ok(q, "REQUEST_RETIRE", "Outdated syntax", prompt);
        assertThat(requested.get("request").asText()).isEqualTo("RETIRE");
        assertThat(requested.get("retired").asBoolean()).isFalse();
        asManager();
        JsonNode retired = ok(q, "CONFIRM_AVAILABILITY", "Confirmed", prompt);
        assertThat(retired.get("retired").asBoolean()).isTrue();
        assertThat(retired.get("request").isNull()).isTrue();
        assertThat(jdbc.queryForObject("SELECT retired FROM platform.question_bank_identity WHERE question_id=?::uuid",
                Boolean.class, q.get("id").asText())).isTrue();
    }
}
