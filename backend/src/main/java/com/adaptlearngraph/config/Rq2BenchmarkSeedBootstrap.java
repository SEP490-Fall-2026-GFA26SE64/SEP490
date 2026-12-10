package com.adaptlearngraph.config;

import org.neo4j.driver.Driver;
import org.neo4j.driver.Session;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.boot.autoconfigure.condition.ConditionalOnWebApplication;
import org.springframework.context.ConfigurableApplicationContext;
import org.springframework.context.annotation.Profile;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;

/**
 * Idempotent automatic seed bootstrap for Research Question 2 (Graph Latency Benchmark).
 * Runs at application startup only when {@code rq2-benchmark.seed-enabled=true}, provisioning 1k and 10k
 * isolated multi-layer benchmark subgraphs in both Neo4j and PostgreSQL covering all 8 catalog layers
 * (Department, JobPosition, TargetRole, Level, Competency, MicroSkill, LearningModule, Certificate)
 * and all 9 relationship types without affecting real business entities.
 */
@Component
@Profile("!migrate")
@ConditionalOnWebApplication(type = ConditionalOnWebApplication.Type.SERVLET)
@ConditionalOnProperty(name = "rq2-benchmark.seed-enabled", havingValue = "true")
@Order(Ordered.LOWEST_PRECEDENCE)
public class Rq2BenchmarkSeedBootstrap implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(Rq2BenchmarkSeedBootstrap.class);

    public static final String RQ2_ORGANIZATION_ID = "rq2-benchmark-isolated";
    public static final int EXPECTED_LAYER_COUNT = 8;

    private final ObjectProvider<Driver> driverProvider;
    private final ObjectProvider<JdbcTemplate> jdbcProvider;
    private final ConfigurableApplicationContext context;

    public Rq2BenchmarkSeedBootstrap(ObjectProvider<Driver> driverProvider,
                                     ObjectProvider<JdbcTemplate> jdbcProvider,
                                     ConfigurableApplicationContext context) {
        this.driverProvider = driverProvider;
        this.jdbcProvider = jdbcProvider;
        this.context = context;
    }

    @Override
    public void run(ApplicationArguments args) {
        if (!context.isActive()) {
            return;
        }
        try {
            Driver driver = driverProvider.getIfAvailable();
            if (driver != null) {
                ensureAllBenchmarkScalesSeeded(driver);
            } else {
                log.info("Neo4j driver not available, skipping Neo4j RQ2 benchmark seed bootstrap.");
            }
        } catch (Exception e) {
            log.warn("Non-fatal Neo4j RQ2 benchmark seed bootstrap notice: {}", e.getMessage());
        }
        try {
            JdbcTemplate jdbc = jdbcProvider.getIfAvailable();
            if (jdbc != null) {
                ensureAllPostgresScalesSeeded(jdbc);
            } else {
                log.info("JdbcTemplate not available, skipping PostgreSQL RQ2 benchmark seed bootstrap.");
            }
        } catch (Exception e) {
            log.warn("Non-fatal PostgreSQL RQ2 benchmark seed bootstrap notice: {}", e.getMessage());
        }
    }

    public static void ensureAllBenchmarkScalesSeeded(Driver driver) {
        pruneUnusedNeo4jScales(driver);
        ensureScaleSeeded(driver, "1k", 1000);
        ensureScaleSeeded(driver, "10k", 10000);
        preWarmAllScales(driver);
    }

    public static void ensureAllPostgresScalesSeeded(JdbcTemplate jdbc) {
        pruneUnusedPostgresScales(jdbc);
        ensurePostgresScaleSeeded(jdbc, "1k", 1000);
        ensurePostgresScaleSeeded(jdbc, "10k", 10000);
    }

    /**
     * Removes legacy 5k and any non-1k/10k RQ2 partitions from Neo4j to conserve local storage.
     */
    public static void pruneUnusedNeo4jScales(Driver driver) {
        try (Session session = driver.session()) {
            long deletedRels;
            do {
                deletedRels = session.run(
                        """
                        MATCH (n:RQ2Benchmark)-[r]-()
                        WHERE (n.dataset IS NULL OR NOT n.dataset IN ['1k', '10k'])
                           OR n.id STARTS WITH 'RQ2-5K-'
                        WITH r LIMIT 10000 DELETE r RETURN count(r) AS cnt
                        """
                ).single().get("cnt").asLong();
            } while (deletedRels > 0);

            long deletedNodes;
            do {
                deletedNodes = session.run(
                        """
                        MATCH (n:RQ2Benchmark)
                        WHERE (n.dataset IS NULL OR NOT n.dataset IN ['1k', '10k'])
                           OR n.id STARTS WITH 'RQ2-5K-'
                        WITH n LIMIT 2000 DELETE n RETURN count(n) AS cnt
                        """
                ).single().get("cnt").asLong();
            } while (deletedNodes > 0);
        } catch (Exception e) {
            log.warn("Non-fatal RQ2 Neo4j prune notice: {}", e.getMessage());
        }
    }

    public static void pruneUnusedPostgresScales(JdbcTemplate jdbc) {
        for (String table : List.of(
                "rq2_benchmark_edge", "rq2_department", "rq2_job_position", "rq2_target_role",
                "rq2_level", "rq2_competency", "rq2_micro_skill", "rq2_learning_module", "rq2_certificate")) {
            jdbc.update("DELETE FROM " + table + " WHERE dataset NOT IN ('1k', '10k')");
        }
    }

    public static synchronized void ensurePostgresScaleSeeded(JdbcTemplate jdbc, String scale, int expectedNodes) {
        String scaleLower = scale.toLowerCase();
        String scaleUpper = scale.toUpperCase();
        String prefix = "RQ2-" + scaleUpper + "-";
        int chains = expectedNodes / 10;
        int crossBranching = Math.max(2, expectedNodes / 100);
        int upperBranching = Math.max(2, crossBranching / 2);
        long expectedRels = expectedRelationshipCount(expectedNodes);

        Long currentDepts = jdbc.queryForObject(
                "SELECT count(*) FROM rq2_department WHERE dataset = ?", Long.class, scaleLower);
        Long currentEdges = jdbc.queryForObject(
                "SELECT count(*) FROM rq2_benchmark_edge WHERE dataset = ?", Long.class, scaleLower);
        if (currentDepts != null && currentDepts == chains && currentEdges != null && currentEdges == expectedRels) {
            return;
        }

        log.info("Seeding PostgreSQL RQ2 benchmark partition for scale {} ({} nodes across 8 tables, {} edges)...",
                scaleLower, expectedNodes, expectedRels);

        for (String table : List.of(
                "rq2_benchmark_edge", "rq2_department", "rq2_job_position", "rq2_target_role",
                "rq2_level", "rq2_competency", "rq2_micro_skill", "rq2_learning_module", "rq2_certificate")) {
            jdbc.update("DELETE FROM " + table + " WHERE dataset = ?", scaleLower);
        }

        List<Object[]> depts = new ArrayList<>(chains);
        List<Object[]> jps = new ArrayList<>(chains);
        List<Object[]> roles = new ArrayList<>(chains);
        List<Object[]> levels = new ArrayList<>(chains);
        List<Object[]> comps = new ArrayList<>(chains);
        List<Object[]> skills = new ArrayList<>(chains * 3);
        List<Object[]> mods = new ArrayList<>(chains);
        List<Object[]> certs = new ArrayList<>(chains);
        List<Object[]> edges = new ArrayList<>((int) Math.min(Integer.MAX_VALUE, expectedRels));

        for (int c = 0; c < chains; c++) {
            String deptId = prefix + "DEPT-" + c;
            String jpId = prefix + "JP-" + c;
            String trId = prefix + "TR-" + c;
            String lvId = prefix + "LV-" + c;
            String compId = prefix + "COMP-" + c;
            String msAId = prefix + "MS-A-" + c;
            String msBId = prefix + "MS-B-" + c;
            String msCId = prefix + "MS-C-" + c;
            String modId = prefix + "MOD-" + c;
            String certId = prefix + "CERT-" + c;

            depts.add(new Object[]{deptId, scaleLower, deptId, "Benchmark Department " + c, "ACTIVE"});
            jps.add(new Object[]{jpId, scaleLower, jpId, "Benchmark Job Position " + c, "ACTIVE"});
            roles.add(new Object[]{trId, scaleLower, trId, "Benchmark Target Role " + c, "PUBLISHED"});
            levels.add(new Object[]{lvId, scaleLower, lvId, "Senior Level " + c, 1, "ACTIVE"});
            comps.add(new Object[]{compId, scaleLower, compId, "Benchmark Competency " + c, "ACTIVE"});
            skills.add(new Object[]{msAId, scaleLower, msAId, "Advanced Micro-Skill " + c, "ADVANCED", "ACTIVE"});
            skills.add(new Object[]{msBId, scaleLower, msBId, "Intermediate Micro-Skill " + c, "INTERMEDIATE", "ACTIVE"});
            skills.add(new Object[]{msCId, scaleLower, msCId, "Foundation Micro-Skill " + c, "FOUNDATION", "ACTIVE"});
            mods.add(new Object[]{modId, scaleLower, modId, "Benchmark Learning Module " + c, 45, "ACTIVE"});
            certs.add(new Object[]{certId, scaleLower, certId, "Benchmark Certificate " + c, "ACTIVE"});

            edges.add(new Object[]{scaleLower, deptId, jpId, "HAS_JOB_POSITION"});
            edges.add(new Object[]{scaleLower, jpId, trId, "HAS_ROLE"});
            edges.add(new Object[]{scaleLower, trId, lvId, "HAS_LEVEL"});
            edges.add(new Object[]{scaleLower, lvId, compId, "HAS_COMPETENCY"});
            edges.add(new Object[]{scaleLower, compId, msAId, "HAS_SKILL"});
            edges.add(new Object[]{scaleLower, lvId, msAId, "REQUIRES_SKILL"});
            edges.add(new Object[]{scaleLower, trId, msAId, "REQUIRES_SKILL"});
            edges.add(new Object[]{scaleLower, modId, msAId, "TEACHES"});
            edges.add(new Object[]{scaleLower, msAId, msBId, "HAS_SKILL_PREREQUISITE"});
            edges.add(new Object[]{scaleLower, msBId, msCId, "HAS_SKILL_PREREQUISITE"});
            edges.add(new Object[]{scaleLower, msCId, certId, "REQUIRES_CERTIFICATE"});
        }

        for (int c = 0; c < chains; c++) {
            String lvId = prefix + "LV-" + c;
            String compId = prefix + "COMP-" + c;
            String msAId = prefix + "MS-A-" + c;
            String msBId = prefix + "MS-B-" + c;
            for (int k = 1; k <= crossBranching; k++) {
                int nextC = (c + k) % chains;
                edges.add(new Object[]{scaleLower, lvId, prefix + "COMP-" + nextC, "HAS_COMPETENCY"});
                edges.add(new Object[]{scaleLower, compId, prefix + "MS-A-" + nextC, "HAS_SKILL"});
                edges.add(new Object[]{scaleLower, msAId, prefix + "MS-B-" + nextC, "HAS_SKILL_PREREQUISITE"});
                edges.add(new Object[]{scaleLower, msBId, prefix + "MS-C-" + nextC, "HAS_SKILL_PREREQUISITE"});
            }
            String jpId = prefix + "JP-" + c;
            String trId = prefix + "TR-" + c;
            for (int k = 1; k <= upperBranching; k++) {
                int nextC = (c + k) % chains;
                edges.add(new Object[]{scaleLower, jpId, prefix + "TR-" + nextC, "HAS_ROLE"});
                edges.add(new Object[]{scaleLower, trId, prefix + "LV-" + nextC, "HAS_LEVEL"});
            }
        }

        final int batchSize = 1000;
        jdbc.batchUpdate("INSERT INTO rq2_department (id, dataset, code, name, status) VALUES (?, ?, ?, ?, ?)", depts, batchSize, (ps, r) -> {
            ps.setString(1, (String) r[0]); ps.setString(2, (String) r[1]); ps.setString(3, (String) r[2]); ps.setString(4, (String) r[3]); ps.setString(5, (String) r[4]);
        });
        jdbc.batchUpdate("INSERT INTO rq2_job_position (id, dataset, code, name, status) VALUES (?, ?, ?, ?, ?)", jps, batchSize, (ps, r) -> {
            ps.setString(1, (String) r[0]); ps.setString(2, (String) r[1]); ps.setString(3, (String) r[2]); ps.setString(4, (String) r[3]); ps.setString(5, (String) r[4]);
        });
        jdbc.batchUpdate("INSERT INTO rq2_target_role (id, dataset, code, name, status) VALUES (?, ?, ?, ?, ?)", roles, batchSize, (ps, r) -> {
            ps.setString(1, (String) r[0]); ps.setString(2, (String) r[1]); ps.setString(3, (String) r[2]); ps.setString(4, (String) r[3]); ps.setString(5, (String) r[4]);
        });
        jdbc.batchUpdate("INSERT INTO rq2_level (id, dataset, code, name, rank, status) VALUES (?, ?, ?, ?, ?, ?)", levels, batchSize, (ps, r) -> {
            ps.setString(1, (String) r[0]); ps.setString(2, (String) r[1]); ps.setString(3, (String) r[2]); ps.setString(4, (String) r[3]); ps.setInt(5, (Integer) r[4]); ps.setString(6, (String) r[5]);
        });
        jdbc.batchUpdate("INSERT INTO rq2_competency (id, dataset, code, name, status) VALUES (?, ?, ?, ?, ?)", comps, batchSize, (ps, r) -> {
            ps.setString(1, (String) r[0]); ps.setString(2, (String) r[1]); ps.setString(3, (String) r[2]); ps.setString(4, (String) r[3]); ps.setString(5, (String) r[4]);
        });
        jdbc.batchUpdate("INSERT INTO rq2_micro_skill (id, dataset, code, name, tier, status) VALUES (?, ?, ?, ?, ?, ?)", skills, batchSize, (ps, r) -> {
            ps.setString(1, (String) r[0]); ps.setString(2, (String) r[1]); ps.setString(3, (String) r[2]); ps.setString(4, (String) r[3]); ps.setString(5, (String) r[4]); ps.setString(6, (String) r[5]);
        });
        jdbc.batchUpdate("INSERT INTO rq2_learning_module (id, dataset, code, name, duration_minutes, status) VALUES (?, ?, ?, ?, ?, ?)", mods, batchSize, (ps, r) -> {
            ps.setString(1, (String) r[0]); ps.setString(2, (String) r[1]); ps.setString(3, (String) r[2]); ps.setString(4, (String) r[3]); ps.setInt(5, (Integer) r[4]); ps.setString(6, (String) r[5]);
        });
        jdbc.batchUpdate("INSERT INTO rq2_certificate (id, dataset, code, name, status) VALUES (?, ?, ?, ?, ?)", certs, batchSize, (ps, r) -> {
            ps.setString(1, (String) r[0]); ps.setString(2, (String) r[1]); ps.setString(3, (String) r[2]); ps.setString(4, (String) r[3]); ps.setString(5, (String) r[4]);
        });
        jdbc.batchUpdate("INSERT INTO rq2_benchmark_edge (dataset, source_id, target_id, rel_type) VALUES (?, ?, ?, ?) ON CONFLICT DO NOTHING", edges, batchSize, (ps, r) -> {
            ps.setString(1, (String) r[0]); ps.setString(2, (String) r[1]); ps.setString(3, (String) r[2]); ps.setString(4, (String) r[3]);
        });
        try {
            jdbc.execute("ANALYZE rq2_benchmark_edge");
        } catch (Exception ignored) {}
    }

    /**
     * Pre-warms Neo4j page cache, Cypher query plan cache, and JVM JIT paths across 1k and 10k scales
     * so the very first benchmark run from the UI is consistent and free of cold-start skew.
     */
    public static void preWarmAllScales(Driver driver) {
        String warmupCypher = """
                MATCH (start:RQ2Benchmark {id: $startId}), (target:RQ2Benchmark {id: $targetId})
                MATCH p = allShortestPaths((start)-[:HAS_JOB_POSITION|HAS_ROLE|HAS_LEVEL|HAS_COMPETENCY|HAS_SKILL|REQUIRES_SKILL|TEACHES|HAS_SKILL_PREREQUISITE|REQUIRES_CERTIFICATE*1..5]->(target))
                RETURN p, length(p) AS hops
                """;
        try (Session session = driver.session()) {
            for (String scale : new String[]{"1K", "10K"}) {
                String p = "RQ2-" + scale + "-";
                for (int c = 0; c < 30; c++) {
                    session.run(warmupCypher, Map.of("startId", p + "DEPT-" + c, "targetId", p + "LV-" + c)).consume();
                    session.run(warmupCypher, Map.of("startId", p + "COMP-" + c, "targetId", p + "CERT-" + c)).consume();
                    session.run(warmupCypher, Map.of("startId", p + "JP-" + c, "targetId", p + "CERT-" + c)).consume();
                }
            }
            log.info("RQ2 benchmark pre-warm completed across 1k and 10k partitions.");
        } catch (Exception e) {
            log.warn("Non-fatal RQ2 benchmark pre-warm notice: {}", e.getMessage());
        }
    }

    /**
     * Computes the exact relationship count for a given multi-layer RQ2 benchmark scale.
     * Uses constant 1% relative graph density (crossBranching = expectedNodes / 100: 1k -> 10, 5k -> 50, 10k -> 100)
     * across lower ontology layers and half-density fan-out across upper layers (JobPosition -> TargetRole -> Level),
     * preserving a strictly layered DAG for exact 3-hop, 4-hop, and 5-hop shortest-path depths.
     */
    public static long expectedRelationshipCount(int expectedNodes) {
        int chains = expectedNodes / 10;
        int crossBranching = Math.max(2, expectedNodes / 100);
        int upperBranching = Math.max(2, crossBranching / 2);
        long intraClusterRels = 11L * chains;
        long lowerCrossRels = 4L * chains * crossBranching;
        long upperCrossRels = 2L * chains * upperBranching;
        return intraClusterRels + lowerCrossRels + upperCrossRels;
    }

    public static synchronized void ensureScaleSeeded(Driver driver, String scale, int expectedNodes) {
        String scaleLower = scale.toLowerCase();
        String scaleUpper = scale.toUpperCase();
        String prefix = "RQ2-" + scaleUpper + "-";
        int chains = expectedNodes / 10;
        int crossBranching = Math.max(2, expectedNodes / 100);
        int upperBranching = Math.max(2, crossBranching / 2);
        long expectedRels = expectedRelationshipCount(expectedNodes);

        try (Session session = driver.session()) {
            long currentNodes = session.run(
                    "MATCH (n:RQ2Benchmark) WHERE n.dataset = $dataset RETURN count(n) AS cnt",
                    Map.of("dataset", scaleLower)
            ).single().get("cnt").asLong();

            long currentRels = session.run(
                    "MATCH (s:RQ2Benchmark)-[r]->(t:RQ2Benchmark) WHERE s.dataset = $dataset AND t.dataset = $dataset RETURN count(r) AS cnt",
                    Map.of("dataset", scaleLower)
            ).single().get("cnt").asLong();

            long currentLayerCount = session.run(
                    """
                    MATCH (n:RQ2Benchmark)
                    WHERE n.dataset = $dataset
                    UNWIND labels(n) AS lbl
                    WITH DISTINCT lbl
                    WHERE lbl IN ['Department', 'JobPosition', 'TargetRole', 'Level', 'Competency', 'MicroSkill', 'LearningModule', 'Certificate']
                    RETURN count(lbl) AS cnt
                    """,
                    Map.of("dataset", scaleLower)
            ).single().get("cnt").asLong();

            if (currentNodes == expectedNodes
                    && currentRels == expectedRels
                    && currentLayerCount == EXPECTED_LAYER_COUNT) {
                return; // Already fully seeded with all 8 layers
            }

            // Clean up any legacy MicroSkill-only or mismatched partition for this scale in small memory-safe batches
            if (currentNodes > 0 || currentRels > 0) {
                log.info("Resetting RQ2 benchmark partition for scale {} (nodes: {} -> {}, rels: {} -> {}, layers: {} -> {})...",
                        scale, currentNodes, expectedNodes, currentRels, expectedRels, currentLayerCount, EXPECTED_LAYER_COUNT);
                long deletedRels;
                do {
                    deletedRels = session.run(
                            "MATCH (n:RQ2Benchmark {dataset: $dataset})-[r]-() WITH r LIMIT 10000 DELETE r RETURN count(r) AS cnt",
                            Map.of("dataset", scaleLower)
                    ).single().get("cnt").asLong();
                } while (deletedRels > 0);

                long deletedNodes;
                do {
                    deletedNodes = session.run(
                            "MATCH (n:RQ2Benchmark {dataset: $dataset}) WITH n LIMIT 2000 DELETE n RETURN count(n) AS cnt",
                            Map.of("dataset", scaleLower)
                    ).single().get("cnt").asLong();
                } while (deletedNodes > 0);
            }

            // Also clean any legacy nodes created without dataset property (prefix match)
            long legacyRels;
            do {
                legacyRels = session.run(
                        "MATCH (n:RQ2Benchmark)-[r]-() WHERE n.id STARTS WITH $prefix WITH r LIMIT 10000 DELETE r RETURN count(r) AS cnt",
                        Map.of("prefix", prefix)
                ).single().get("cnt").asLong();
            } while (legacyRels > 0);

            long legacyNodes;
            do {
                legacyNodes = session.run(
                        "MATCH (n:RQ2Benchmark) WHERE n.id STARTS WITH $prefix WITH n LIMIT 2000 DELETE n RETURN count(n) AS cnt",
                        Map.of("prefix", prefix)
                ).single().get("cnt").asLong();
            } while (legacyNodes > 0);

            log.info("Seeding multi-layer RQ2 benchmark partition for scale {} (target: {} nodes across 8 layers, {} rels across 9 types)...",
                    scale, expectedNodes, expectedRels);

            session.run("CREATE CONSTRAINT rq2_benchmark_id IF NOT EXISTS FOR (n:RQ2Benchmark) REQUIRE n.id IS UNIQUE;");
            session.run("CREATE CONSTRAINT rq2_microskill_id IF NOT EXISTS FOR (n:MicroSkill) REQUIRE n.id IS UNIQUE;");

            // Seed all 8 Neo4j layers in batches of 100 clusters (= 1,000 nodes per batch)
            int clusterBatchSize = 100;
            for (int start = 0; start < chains; start += clusterBatchSize) {
                int end = Math.min(chains - 1, start + clusterBatchSize - 1);
                String seedBatchCypher = """
                        UNWIND range($start, $end) AS c
                        WITH c, $prefix AS p, $dataset AS ds, $orgId AS org
                        MERGE (dept:Department:RQ2Benchmark {id: p + 'DEPT-' + toString(c)})
                        SET dept.organizationId = org,
                            dept.code = p + 'DEPT-' + toString(c),
                            dept.name = 'Benchmark Department ' + toString(c),
                            dept.status = 'ACTIVE',
                            dept.dataset = ds,
                            dept.version = 'rq2-benchmark-v2'
                        MERGE (jp:JobPosition:RQ2Benchmark {id: p + 'JP-' + toString(c)})
                        SET jp.organizationId = org,
                            jp.code = p + 'JP-' + toString(c),
                            jp.name = 'Benchmark Job Position ' + toString(c),
                            jp.status = 'ACTIVE',
                            jp.dataset = ds,
                            jp.version = 'rq2-benchmark-v2'
                        MERGE (tr:TargetRole:RQ2Benchmark {id: p + 'TR-' + toString(c)})
                        SET tr.organizationId = org,
                            tr.code = p + 'TR-' + toString(c),
                            tr.baseCode = p + 'TR-' + toString(c),
                            tr.name = 'Benchmark Target Role ' + toString(c),
                            tr.status = 'PUBLISHED',
                            tr.dataset = ds,
                            tr.version = 'rq2-benchmark-v2'
                        MERGE (lv:Level:RQ2Benchmark {id: p + 'LV-' + toString(c)})
                        SET lv.organizationId = org,
                            lv.code = p + 'LV-' + toString(c),
                            lv.name = 'Senior Level ' + toString(c),
                            lv.rank = 1,
                            lv.duration = '6 months',
                            lv.attainmentRule = 'ALL_MANDATORY_SKILLS',
                            lv.status = 'ACTIVE',
                            lv.dataset = ds,
                            lv.version = 'rq2-benchmark-v2'
                        MERGE (comp:Competency:RQ2Benchmark {id: p + 'COMP-' + toString(c)})
                        SET comp.organizationId = org,
                            comp.code = p + 'COMP-' + toString(c),
                            comp.name = 'Benchmark Competency ' + toString(c),
                            comp.status = 'ACTIVE',
                            comp.dataset = ds,
                            comp.version = 'rq2-benchmark-v2'
                        MERGE (msA:MicroSkill:RQ2Benchmark {id: p + 'MS-A-' + toString(c)})
                        SET msA.organizationId = org,
                            msA.code = p + 'MS-A-' + toString(c),
                            msA.name = 'Advanced Micro-Skill ' + toString(c),
                            msA.status = 'ACTIVE',
                            msA.dataset = ds,
                            msA.version = 'rq2-benchmark-v2'
                        MERGE (msB:MicroSkill:RQ2Benchmark {id: p + 'MS-B-' + toString(c)})
                        SET msB.organizationId = org,
                            msB.code = p + 'MS-B-' + toString(c),
                            msB.name = 'Intermediate Micro-Skill ' + toString(c),
                            msB.status = 'ACTIVE',
                            msB.dataset = ds,
                            msB.version = 'rq2-benchmark-v2'
                        MERGE (msC:MicroSkill:RQ2Benchmark {id: p + 'MS-C-' + toString(c)})
                        SET msC.organizationId = org,
                            msC.code = p + 'MS-C-' + toString(c),
                            msC.name = 'Foundation Micro-Skill ' + toString(c),
                            msC.status = 'ACTIVE',
                            msC.dataset = ds,
                            msC.version = 'rq2-benchmark-v2'
                        MERGE (mod:LearningModule:RQ2Benchmark {id: p + 'MOD-' + toString(c)})
                        SET mod.organizationId = org,
                            mod.code = p + 'MOD-' + toString(c),
                            mod.name = 'Benchmark Learning Module ' + toString(c),
                            mod.duration = 45,
                            mod.status = 'ACTIVE',
                            mod.dataset = ds,
                            mod.version = 'rq2-benchmark-v2'
                        MERGE (cert:Certificate:RQ2Benchmark {id: p + 'CERT-' + toString(c)})
                        SET cert.organizationId = org,
                            cert.code = p + 'CERT-' + toString(c),
                            cert.name = 'Benchmark Certificate ' + toString(c),
                            cert.status = 'ACTIVE',
                            cert.dataset = ds,
                            cert.version = 'rq2-benchmark-v2'
                        MERGE (dept)-[:HAS_JOB_POSITION {organizationId: org, dataset: ds}]->(jp)
                        MERGE (jp)-[:HAS_ROLE {organizationId: org, dataset: ds}]->(tr)
                        MERGE (tr)-[:HAS_LEVEL {organizationId: org, dataset: ds}]->(lv)
                        MERGE (lv)-[:HAS_COMPETENCY {organizationId: org, dataset: ds}]->(comp)
                        MERGE (comp)-[:HAS_SKILL {organizationId: org, dataset: ds}]->(msA)
                        MERGE (lv)-[:REQUIRES_SKILL {organizationId: org, dataset: ds, requiredKnowledgeLevels: ['ADVANCED']}]->(msA)
                        MERGE (tr)-[:REQUIRES_SKILL {organizationId: org, dataset: ds, requiredKnowledgeLevels: ['ADVANCED']}]->(msA)
                        MERGE (mod)-[:TEACHES {organizationId: org, dataset: ds, knowledgeLevel: 'ADVANCED'}]->(msA)
                        MERGE (msA)-[:HAS_SKILL_PREREQUISITE {organizationId: org, dataset: ds}]->(msB)
                        MERGE (msB)-[:HAS_SKILL_PREREQUISITE {organizationId: org, dataset: ds}]->(msC)
                        MERGE (msC)-[:REQUIRES_CERTIFICATE {organizationId: org, dataset: ds}]->(cert)
                        """;
                session.run(seedBatchCypher, Map.of(
                        "start", start,
                        "end", end,
                        "prefix", prefix,
                        "dataset", scaleLower,
                        "orgId", RQ2_ORGANIZATION_ID
                ));
            }

            // Seed scale-proportional cross-cluster layered edges in small memory-safe batches
            // Lower layers (1% relative density: 1k -> 10, 5k -> 50, 10k -> 100)
            int relBatchSize = 5;
            for (int start = 0; start < chains; start += relBatchSize) {
                int end = Math.min(chains - 1, start + relBatchSize - 1);
                String lowerCrossRelsCypher = """
                        UNWIND range($start, $end) AS c
                        UNWIND range(1, $branching) AS k
                        WITH c, (c + k) % $chains AS nextC, $prefix AS p, $dataset AS ds, $orgId AS org
                        MATCH (lv:Level:RQ2Benchmark {id: p + 'LV-' + toString(c)})
                        MATCH (compNext:Competency:RQ2Benchmark {id: p + 'COMP-' + toString(nextC)})
                        MATCH (comp:Competency:RQ2Benchmark {id: p + 'COMP-' + toString(c)})
                        MATCH (msANext:MicroSkill:RQ2Benchmark {id: p + 'MS-A-' + toString(nextC)})
                        MATCH (msA:MicroSkill:RQ2Benchmark {id: p + 'MS-A-' + toString(c)})
                        MATCH (msBNext:MicroSkill:RQ2Benchmark {id: p + 'MS-B-' + toString(nextC)})
                        MATCH (msB:MicroSkill:RQ2Benchmark {id: p + 'MS-B-' + toString(c)})
                        MATCH (msCNext:MicroSkill:RQ2Benchmark {id: p + 'MS-C-' + toString(nextC)})
                        MERGE (lv)-[:HAS_COMPETENCY {organizationId: org, dataset: ds}]->(compNext)
                        MERGE (comp)-[:HAS_SKILL {organizationId: org, dataset: ds}]->(msANext)
                        MERGE (msA)-[:HAS_SKILL_PREREQUISITE {organizationId: org, dataset: ds}]->(msBNext)
                        MERGE (msB)-[:HAS_SKILL_PREREQUISITE {organizationId: org, dataset: ds}]->(msCNext)
                        """;
                session.run(lowerCrossRelsCypher, Map.of(
                        "start", start,
                        "end", end,
                        "branching", crossBranching,
                        "chains", chains,
                        "prefix", prefix,
                        "dataset", scaleLower,
                        "orgId", RQ2_ORGANIZATION_ID
                ));
            }

            // Upper layers (half-density fan-out: JobPosition -> TargetRole -> Level)
            int upperBatchSize = 10;
            for (int start = 0; start < chains; start += upperBatchSize) {
                int end = Math.min(chains - 1, start + upperBatchSize - 1);
                String upperCrossRelsCypher = """
                        UNWIND range($start, $end) AS c
                        UNWIND range(1, $upperBranching) AS k
                        WITH c, (c + k) % $chains AS nextC, $prefix AS p, $dataset AS ds, $orgId AS org
                        MATCH (jp:JobPosition:RQ2Benchmark {id: p + 'JP-' + toString(c)})
                        MATCH (trNext:TargetRole:RQ2Benchmark {id: p + 'TR-' + toString(nextC)})
                        MATCH (tr:TargetRole:RQ2Benchmark {id: p + 'TR-' + toString(c)})
                        MATCH (lvNext:Level:RQ2Benchmark {id: p + 'LV-' + toString(nextC)})
                        MERGE (jp)-[:HAS_ROLE {organizationId: org, dataset: ds}]->(trNext)
                        MERGE (tr)-[:HAS_LEVEL {organizationId: org, dataset: ds}]->(lvNext)
                        """;
                session.run(upperCrossRelsCypher, Map.of(
                        "start", start,
                        "end", end,
                        "upperBranching", upperBranching,
                        "chains", chains,
                        "prefix", prefix,
                        "dataset", scaleLower,
                        "orgId", RQ2_ORGANIZATION_ID
                ));
            }

            log.info("Multi-layer RQ2 benchmark partition for scale {} seeded successfully ({} nodes across 8 layers, {} relationships across 9 types).",
                    scale, expectedNodes, expectedRels);
        } catch (Exception e) {
            log.error("Failed to seed RQ2 benchmark partition for scale {}: {}", scale, e.getMessage(), e);
            throw new IllegalStateException("Failed to seed RQ2 benchmark partition for " + scale + ": " + e.getMessage(), e);
        }
    }
}
