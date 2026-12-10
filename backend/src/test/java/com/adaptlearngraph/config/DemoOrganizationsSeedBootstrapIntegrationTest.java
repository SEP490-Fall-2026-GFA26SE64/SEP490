package com.adaptlearngraph.config;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import com.adaptlearngraph.repository.Neo4jCypher;
import com.adaptlearngraph.repository.RegistrationSecrets;
import com.adaptlearngraph.services.RequirementPathwayAdmissionService.Frozen;
import com.adaptlearngraph.services.RoleBaselineFlow;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.Arrays;
import java.util.Map;
import org.flywaydb.core.Flyway;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.boot.DefaultApplicationArguments;
import org.springframework.http.converter.json.Jackson2ObjectMapperBuilder;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.datasource.DriverManagerDataSource;
import org.testcontainers.containers.PostgreSQLContainer;

class DemoOrganizationsSeedBootstrapIntegrationTest {
    private static final PostgreSQLContainer<?> POSTGRES = new PostgreSQLContainer<>("postgres:17.6-alpine");
    private static final String SEEDED = "SELECT r.request_id, r.planning_input_hash, r.frozen_input::text AS frozen FROM platform.initial_pathway_request r"
            + " JOIN platform.organization o ON o.organization_id = r.organization_id WHERE o.code LIKE 'SEED-%'";
    private static JdbcTemplate jdbc;
    private static final ObjectMapper json = Jackson2ObjectMapperBuilder.json().build();
    private static DemoOrganizationsSeedBootstrap seed;

    @BeforeAll
    static void start() {
        POSTGRES.start();
        var source = new DriverManagerDataSource(POSTGRES.getJdbcUrl(), POSTGRES.getUsername(), POSTGRES.getPassword());
        Flyway.configure().dataSource(source).locations("classpath:db/workspace-migration").load().migrate();
        jdbc = new JdbcTemplate(source);
        var secrets = mock(RegistrationSecrets.class);
        when(secrets.hashPassword(anyString())).thenReturn("seed-hash");
        @SuppressWarnings("unchecked") ObjectProvider<Neo4jCypher> graph = mock(ObjectProvider.class);
        seed = new DemoOrganizationsSeedBootstrap(jdbc, json, secrets, graph, true);
    }

    @AfterAll
    static void stop() { POSTGRES.stop(); }

    @Test
    void seededPathwayRequestsDecodeWithIntactPlanningHashesAndRepairLegacyRows() {
        seed.run(new DefaultApplicationArguments());
        var legacy = jdbc.queryForMap(SEEDED + " LIMIT 1");
        jdbc.execute((org.springframework.jdbc.core.ConnectionCallback<Void>) connection -> {
            try (var statement = connection.createStatement()) { statement.execute("SET session_replication_role = replica"); }
            try (var update = connection.prepareStatement(
                    "UPDATE platform.initial_pathway_request SET frozen_input = '{\"input\":{\"binding\":{\"roleName\":\"x\"}}}'::jsonb WHERE request_id = ?")) {
                update.setObject(1, legacy.get("request_id"));
                assertThat(update.executeUpdate()).isOne();
            }
            return null;
        });

        seed.run(new DefaultApplicationArguments());

        var rows = jdbc.queryForList(SEEDED);
        assertThat(rows).isNotEmpty();
        for (Map<String, Object> row : rows) {
            Frozen frozen = read((String) row.get("frozen"));
            String recomputed = RoleBaselineFlow.hash(write(Arrays.asList(frozen.selectionId(), frozen.selectionRevision(), frozen.input())));
            assertThat(frozen.planningHash()).isEqualTo(row.get("planning_input_hash")).isEqualTo(recomputed);
            assertThat(frozen.input().target()).isNotEmpty();
            assertThat(frozen.input().baseline().passed()).hasSameSizeAs(frozen.input().target());
            assertThat(frozen.input().roleSnapshot().levels()).anyMatch(level -> level.id().equals(frozen.input().binding().levelId()));
        }
    }

    @Test
    void seedNeverLeavesARunningAssessmentWithoutAPaper() {
        seed.run(new DefaultApplicationArguments());
        assertThat(jdbc.queryForObject("""
                SELECT count(*) FROM platform.rule_assessment_attempt a WHERE a.state = 'IN_PROGRESS'
                    AND NOT EXISTS (SELECT 1 FROM platform.rule_assessment_group g WHERE g.attempt_id = a.id)""", Integer.class)).isZero();
    }

    private static Frozen read(String value) {
        try { return json.readValue(value, Frozen.class); } catch (Exception e) { throw new AssertionError(e); }
    }

    private static String write(Object value) {
        try { return json.writeValueAsString(value); } catch (Exception e) { throw new AssertionError(e); }
    }
}
