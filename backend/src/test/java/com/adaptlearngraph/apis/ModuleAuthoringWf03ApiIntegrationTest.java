package com.adaptlearngraph.apis;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doAnswer;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.adaptlearngraph.entities.domain.KnowledgeLevel;
import com.adaptlearngraph.entities.domain.ModuleAuthoring;
import com.adaptlearngraph.entities.domain.ModuleAuthoring.Actor;
import com.adaptlearngraph.entities.domain.ModuleAuthoring.Choice;
import com.adaptlearngraph.entities.domain.ModuleAuthoring.Content;
import com.adaptlearngraph.entities.domain.ModuleAuthoring.Document;
import com.adaptlearngraph.entities.domain.ModuleAuthoring.KnowledgeDefinition;
import com.adaptlearngraph.helper.ModelMapperFactory;
import com.adaptlearngraph.helper.ModuleAuthoringMappings;
import com.adaptlearngraph.repository.ModuleAuthoringPort;
import com.adaptlearngraph.repository.ReviewSubmissionNotifications;
import com.adaptlearngraph.services.ModuleAuthoringApplicationService;
import com.adaptlearngraph.services.ModuleAuthoringService;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.function.Supplier;
import org.flywaydb.core.Flyway;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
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
 * Report 5 — WF-03 Learning Module API integration tests TC-WF03-IT01..IT06 and the state transition TC-WF03-STT01.
 * Real HTTP handling through {@link ModuleAuthoringController} (MockMvc) and real persistence of the module document
 * in {@code platform.module_authoring} on a PostgreSQL Testcontainer migrated with the workspace Flyway scripts
 * (row lock {@code FOR UPDATE} inside a real transaction). The Neo4j skill catalog and catalog projection are stubbed.
 * Every rejected request is followed by a database read proving that nothing was written.
 */
class ModuleAuthoringWf03ApiIntegrationTest {
    private static final String PATH = "/api/v1/module-management";
    private static final PostgreSQLContainer<?> POSTGRES = new PostgreSQLContainer<>("postgres:17.6-alpine");
    private static final Actor EXPERT_A = new Actor("expert-a", "org", Set.of("EXPERT"));
    private static final Actor EXPERT_B = new Actor("expert-b", "org", Set.of("EXPERT"));
    private static final Actor LD = new Actor("ld-reviewer", "org", Set.of("LD_MANAGER"));
    private static final Actor FOREIGN_LD = new Actor("ld-other", "other-org", Set.of("LD_MANAGER"));
    private static final Actor EMPLOYEE = new Actor("employee-a", "org", Set.of("EMPLOYEE"));
    private static final ObjectMapper JSON = new ObjectMapper().findAndRegisterModules();

    private static JdbcTemplate jdbc;
    private static MockMvc mvc;
    private static volatile Actor actor = EXPERT_A;

    @BeforeAll
    static void start() {
        POSTGRES.start();
        var source = new DriverManagerDataSource(POSTGRES.getJdbcUrl(), POSTGRES.getUsername(), POSTGRES.getPassword());
        jdbc = new JdbcTemplate(source);
        Flyway.configure().dataSource(source).locations("classpath:db/workspace-migration").load().migrate();
        var tx = new TransactionTemplate(new DataSourceTransactionManager(source));
        Content content = new Content("content-sql", "SQL joins lesson", "# Joins\nPractice LEFT and INNER joins on sample tables.",
                "text/markdown", "1.0", List.of(), "expert-a", ModuleAuthoring.now());

        ModuleAuthoringPort port = mock(ModuleAuthoringPort.class);
        when(port.actor()).thenAnswer(c -> actor);
        when(port.transaction(any())).thenAnswer(c -> tx.execute(s -> c.<Supplier<?>>getArgument(0).get()));
        when(port.requireKnowledge(eq("org"), eq("skill"), eq("FOUNDATION"), any()))
                .thenReturn(new KnowledgeDefinition(KnowledgeLevel.FOUNDATION, "1.0", List.of()));
        when(port.catalog("MicroSkill")).thenReturn(List.of(new Choice("skill", "SQL joins"), new Choice("support", "Indexes")));
        when(port.catalog("Expert")).thenReturn(List.of(new Choice("expert-a", "Expert A"), new Choice("expert-b", "Expert B")));
        when(port.contents("org")).thenReturn(List.of(content));
        when(port.retainsCoverage(any())).thenReturn(true);
        when(port.lock(anyString(), anyString())).thenAnswer(c -> {
            var rows = jdbc.queryForList("SELECT document::text FROM platform.module_authoring WHERE organization_id=? AND module_id=? FOR UPDATE",
                    String.class, c.getArgument(0), c.getArgument(1));
            return rows.isEmpty() ? Optional.empty() : Optional.of(JSON.readValue(rows.getFirst(), Document.class));
        });
        when(port.managedModuleIds()).thenAnswer(c -> jdbc.queryForList("SELECT module_id FROM platform.module_authoring", String.class));
        when(port.documents(anyString())).thenAnswer(c -> jdbc.queryForList("SELECT document::text FROM platform.module_authoring WHERE organization_id=?",
                String.class, c.getArgument(0)).stream().map(ModuleAuthoringWf03ApiIntegrationTest::decode).toList());
        doAnswer(c -> {
            Document d = c.getArgument(0);
            jdbc.update("INSERT INTO platform.module_authoring(organization_id,module_id,document) VALUES (?,?,CAST(? AS jsonb)) "
                    + "ON CONFLICT (organization_id,module_id) DO UPDATE SET document=EXCLUDED.document",
                    d.organizationId(), d.id(), JSON.writeValueAsString(d));
            return null;
        }).when(port).save(any());

        var service = new ModuleAuthoringService(port, null, mock(ReviewSubmissionNotifications.class));
        mvc = MockMvcBuilders.standaloneSetup(new ModuleAuthoringController(new ModuleAuthoringApplicationService(service,
                ModelMapperFactory.create(List.of(new ModuleAuthoringMappings()))))).build();
    }

    @AfterAll
    static void stop() { POSTGRES.stop(); }

    private static Document decode(String json) {
        try { return JSON.readValue(json, Document.class); } catch (Exception e) { throw new IllegalStateException(e); }
    }

    private static Map<String, Object> module(String title, List<String> skills, String level) {
        var input = new HashMap<String, Object>();
        input.put("title", title);
        input.put("moduleType", "LESSON_AND_PRACTICE");
        input.put("contentId", "content-sql");
        input.put("duration", 45);
        input.put("jobPositionIds", List.of());
        input.put("teachings", skills.stream().map(s -> Map.of("skillId", s)).toList());
        input.put("knowledgeLevel", level);
        input.put("outcomeCodes", List.of());
        return input;
    }

    private static ResultActions postJson(String path, Object body) throws Exception {
        return mvc.perform(post(PATH + path).contentType(MediaType.APPLICATION_JSON).content(JSON.writeValueAsString(body)));
    }

    private static JsonNode create(String title) throws Exception {
        actor = EXPERT_A;
        return JSON.readTree(postJson("/modules", module(title, List.of("skill"), "FOUNDATION"))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString());
    }

    private static ResultActions action(JsonNode doc, long expected, String action, String feedback) throws Exception {
        var body = new HashMap<String, Object>();
        body.put("expectedVersion", expected);
        body.put("action", action);
        body.put("feedback", feedback);
        return postJson("/modules/" + doc.get("id").asText() + "/actions", body);
    }

    private static JsonNode ok(JsonNode doc, Actor who, String name, String feedback) throws Exception {
        actor = who;
        JsonNode current = JSON.readTree(stored(doc.get("id").asText()));
        return JSON.readTree(action(current, current.get("lockVersion").asLong(), name, feedback)
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString());
    }

    private static String state(JsonNode doc) {
        JsonNode revisions = doc.get("revisions");
        return revisions.get(revisions.size() - 1).get("state").asText();
    }

    private static String stored(String id) {
        return jdbc.queryForObject("SELECT document::text FROM platform.module_authoring WHERE module_id=?", String.class, id);
    }

    private static int count() { return jdbc.queryForObject("SELECT count(*) FROM platform.module_authoring", Integer.class); }

    // ---------- FR-WF03-01 Author modules and content ----------

    @Test
    @DisplayName("TC-WF03-IT01 Rejected input: two skills or a missing knowledge level return 400 and no module row is created")
    void invalidModuleInputIsRejected() throws Exception {
        actor = EXPERT_A;
        int before = count();

        postJson("/modules", module("Two skills", List.of("skill", "support"), "FOUNDATION"))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.message").value("Select one skill and knowledge level"));
        postJson("/modules", module("No level", List.of("skill"), null))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.message").value("Select one skill and knowledge level"));

        assertThat(count()).isEqualTo(before);
    }

    @Test
    @DisplayName("TC-WF03-IT02 Missing permission: an Employee cannot create a module (403) and no row is created")
    void employeeCannotCreate() throws Exception {
        actor = EMPLOYEE;
        int before = count();

        postJson("/modules", module("Learner module", List.of("skill"), "FOUNDATION"))
                .andExpect(status().isForbidden()).andExpect(jsonPath("$.message").value("Expert or L&D access required"));

        assertThat(count()).isEqualTo(before);
    }

    // ---------- FR-WF03-02 Submit and enforce permissions ----------

    @Test
    @DisplayName("TC-WF03-IT03 Rejected input: submit with a stale expectedVersion returns 409 and the draft is unchanged")
    void staleSubmitIsRejected() throws Exception {
        JsonNode doc = create("IT03 stale submit");
        String before = stored(doc.get("id").asText());

        action(doc, doc.get("lockVersion").asLong() - 1, "submit", null)
                .andExpect(status().isConflict()).andExpect(jsonPath("$.message").value("Module changed. Reload and review the latest revision"));

        assertThat(stored(doc.get("id").asText())).isEqualTo(before);
        assertThat(state(JSON.readTree(before))).isEqualTo("DRAFT");
    }

    @Test
    @DisplayName("TC-WF03-IT04 Missing permission: a peer Expert cannot submit or edit another Expert's module (403)")
    void peerExpertCannotSubmit() throws Exception {
        JsonNode doc = create("IT04 peer submit");
        String before = stored(doc.get("id").asText());

        actor = EXPERT_B;
        action(doc, doc.get("lockVersion").asLong(), "submit", null)
                .andExpect(status().isForbidden()).andExpect(jsonPath("$.message").value("Only the responsible Expert can manage this module"));

        assertThat(stored(doc.get("id").asText())).isEqualTo(before);
    }

    // ---------- FR-WF03-03 Review, release and archive ----------

    @Test
    @DisplayName("TC-WF03-IT05 Rejected input: L&D return without feedback returns 400 and the module stays SUBMITTED")
    void returnWithoutFeedbackIsRejected() throws Exception {
        JsonNode submitted = ok(create("IT05 blank feedback"), EXPERT_A, "submit", null);
        String before = stored(submitted.get("id").asText());

        actor = LD;
        action(submitted, submitted.get("lockVersion").asLong(), "return", " ")
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.message").value("Invalid feedback"));

        assertThat(stored(submitted.get("id").asText())).isEqualTo(before);
        assertThat(state(JSON.readTree(before))).isEqualTo("SUBMITTED");
    }

    @Test
    @DisplayName("TC-WF03-IT06 Missing permission: an Expert cannot approve (403) and another organization's L&D sees 404")
    void expertAndForeignManagerCannotApprove() throws Exception {
        JsonNode submitted = ok(create("IT06 approve permission"), EXPERT_A, "submit", null);
        String before = stored(submitted.get("id").asText());

        actor = EXPERT_A;
        action(submitted, submitted.get("lockVersion").asLong(), "approve", null)
                .andExpect(status().isForbidden()).andExpect(jsonPath("$.message").value("L&D approval required"));
        actor = FOREIGN_LD;
        action(submitted, submitted.get("lockVersion").asLong(), "approve", null)
                .andExpect(status().isNotFound()).andExpect(jsonPath("$.message").value("Module not found"));

        assertThat(stored(submitted.get("id").asText())).isEqualTo(before);
    }

    // ---------- TR-WF03-01 Learning Module lifecycle ----------

    @Test
    @DisplayName("TC-WF03-STT01 DRAFT→SUBMITTED→RETURNED→SUBMITTED→RELEASED→ARCHIVE_REQUESTED→ARCHIVED→restored DRAFT")
    void moduleLifecycleTransitions() throws Exception {
        JsonNode doc = create("STT01 lifecycle");
        assertThat(state(doc)).isEqualTo("DRAFT");

        actor = LD;
        action(doc, doc.get("lockVersion").asLong(), "approve", null)
                .andExpect(status().isConflict()).andExpect(jsonPath("$.message").value("Action is not available in the current state"));

        assertThat(state(ok(doc, EXPERT_A, "submit", null))).isEqualTo("SUBMITTED");
        JsonNode returned = ok(doc, LD, "return", "Add a practice exercise");
        assertThat(state(returned)).isEqualTo("RETURNED");
        assertThat(state(ok(doc, EXPERT_A, "submit", null))).isEqualTo("SUBMITTED");
        JsonNode released = ok(doc, LD, "approve", null);
        assertThat(state(released)).isEqualTo("RELEASED");
        assertThat(released.get("releasedRevision").asInt()).isEqualTo(1);
        assertThat(state(ok(doc, EXPERT_A, "request-archive", null))).isEqualTo("ARCHIVE_REQUESTED");
        JsonNode archived = ok(doc, LD, "approve-archive", null);
        assertThat(state(archived)).isEqualTo("ARCHIVED");
        assertThat(archived.get("archived").asBoolean()).isTrue();
        JsonNode restored = ok(doc, EXPERT_A, "restore", null);
        assertThat(state(restored)).isEqualTo("DRAFT");
        assertThat(restored.get("revisions")).hasSize(2);

        JsonNode persisted = JSON.readTree(stored(doc.get("id").asText()));
        List<String> actions = new java.util.ArrayList<>();
        persisted.get("history").forEach(e -> actions.add(e.get("action").asText()));
        assertThat(actions).containsExactly("CREATE", "SUBMIT", "RETURN", "SUBMIT", "APPROVE", "RELEASED",
                "REQUEST-ARCHIVE", "APPROVE-ARCHIVE", "ARCHIVED", "RESTORE");
    }
}
