package com.adaptlearngraph.repository;

import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.jdbc.datasource.DataSourceTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

/** PostgreSQL cleanup for one seeded learner. Foreign keys stay enabled throughout the transaction. */
public final class LotusHanhResetStore {
    private static final UUID ORGANIZATION = UUID.fromString("5eed0000-0000-4000-8000-000000000001");
    private static final UUID LEARNER = UUID.fromString("7cd19901-96f6-3fe9-8c6c-869b15c55a00");
    private static final Map<String, Object> SCOPE = Map.of(
            "org", ORGANIZATION, "learner", LEARNER, "orgText", ORGANIZATION.toString(),
            "learnerText", LEARNER.toString(), "filePrefix", ORGANIZATION + "/certificate-evidence/%");
    private static final String OWNER = "organization_id=:org AND learner_id=:learner";
    private static final String TEXT_OWNER = "organization_id=:orgText AND learner_id=:learnerText";
    private static final String PATHWAYS = "SELECT request_id FROM platform.initial_pathway_request WHERE " + OWNER;
    private static final String ATTEMPTS = "SELECT id FROM platform.rule_assessment_attempt WHERE " + OWNER;
    private static final String ADAPTIVE_BASELINES = "SELECT attempt_id FROM platform.baseline_adaptive_attempt WHERE " + OWNER;
    private static final String CERTIFICATES = "SELECT id FROM platform.certificate_submission WHERE " + OWNER;
    private static final String FILE_OWNER = "organization_id=:orgText AND created_by=:learnerText AND object_key LIKE :filePrefix";
    private static final String SEEDED_LEARNER = """
            SELECT a.account_id FROM platform.account a
            JOIN platform.organization o ON o.organization_id=a.organization_id AND o.code='SEED-LOTUS'
            JOIN platform.lotus_seed_release s ON s.organization_id=o.organization_id AND s.version=1 AND s.completed
            WHERE a.account_id=:learner AND a.organization_id=:org AND a.active
              AND a.normalized_identifier='hanh.do@lotus-digital.example.com'
              AND EXISTS (
                  SELECT 1 FROM platform.organization_membership m
                  JOIN platform.organization_membership_role r USING (membership_id)
                  WHERE m.organization_id=o.organization_id AND m.account_id=a.account_id AND m.active AND r.role_code='EMPLOYEE'
              )
            """;

    public record Result(int rows, int organizations, List<String> certificateFiles) {}

    private final JdbcTemplate jdbc;
    private final NamedParameterJdbcTemplate db;
    private final TransactionTemplate transactions;

    public LotusHanhResetStore(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
        this.db = new NamedParameterJdbcTemplate(jdbc);
        this.transactions = new TransactionTemplate(new DataSourceTransactionManager(jdbc.getDataSource()));
    }

    public Result clearLearningHistory() {
        return transactions.execute(status -> {
            jdbc.execute("SET LOCAL lock_timeout = '5s'");
            // A freshly seeded learner may not have selected a role or initialized their state yet.
            db.update("INSERT INTO platform.learner_state(learner_id) " + SEEDED_LEARNER + " ON CONFLICT DO NOTHING", SCOPE);
            if (!lockSeededLearner()) return null;
            var events = learningEventIds();
            int rows = clearNotificationsAndReceipts() + clearPathways()
                    + clearCertificates() + clearAssessments() + clearLearningProgress();
            rows += clearWorkerEvents(events);
            rows += deleteOwned(List.of("employee_role_selection_request", "employee_role_selection"), OWNER);
            db.update("""
                    UPDATE platform.learner_state SET target_revision=0
                    WHERE learner_id=:learner AND target_revision<>0
                      AND NOT EXISTS (SELECT 1 FROM platform.target_selection WHERE learner_id=:learner)
                    """, SCOPE);
            // Keep asset rows as retry records until object deletion has succeeded.
            var keys = db.queryForList("SELECT object_key FROM platform.learning_asset WHERE " + FILE_OWNER, SCOPE, String.class);
            int organizations = jdbc.queryForObject("SELECT count(*) FROM platform.organization", Integer.class);
            return new Result(rows, organizations, keys);
        });
    }

    public boolean removeUnusedCertificateFile(String key, Runnable removeObject) {
        return Boolean.TRUE.equals(transactions.execute(status -> {
            jdbc.execute("SET LOCAL lock_timeout = '5s'");
            if (!lockSeededLearner()) throw new IllegalStateException("The seeded Lotus employee is unavailable");
            var values = Map.of("orgText", ORGANIZATION.toString(), "learnerText", LEARNER.toString(),
                    "filePrefix", SCOPE.get("filePrefix"), "key", key);
            int removed = db.update("""
                    DELETE FROM platform.learning_asset a WHERE %s
                      AND a.object_key=:key AND NOT EXISTS (
                          SELECT 1 FROM platform.certificate_submission_attachment s WHERE s.private_object_key=a.object_key
                      )
                    """.formatted(FILE_OWNER), values);
            if (removed == 0) return false;
            removeObject.run();
            return true;
        }));
    }

    private boolean lockSeededLearner() {
        return !db.queryForList("SELECT learner_id FROM platform.learner_state WHERE learner_id IN ("
                + SEEDED_LEARNER + ") FOR UPDATE", SCOPE, UUID.class).isEmpty();
    }

    private int clearNotificationsAndReceipts() {
        String pathwayIds = "SELECT request_id::text FROM platform.initial_pathway_request WHERE " + OWNER;
        String submissionIds = "SELECT id::text FROM platform.certificate_submission WHERE " + OWNER;
        int rows = delete("learning_notification", """
                organization_id=:orgText AND (recipient_id=:learnerText
                  OR (kind IN ('REVIEW_RULE_PATHWAY_REQUESTED','REVIEW_RULE_PATHWAY_APPROVED','REVIEW_RULE_PATHWAY_REJECTED')
                      AND split_part(event_key, ':', 3) IN (%s))
                  OR (kind IN ('REVIEW_CERTIFICATE_EVIDENCE_SUBMITTED','REVIEW_CERTIFICATE_APPROVED','REVIEW_CERTIFICATE_REJECTED')
                      AND split_part(event_key, ':', 3) IN (%s)))
                """.formatted(pathwayIds, submissionIds));
        return rows + delete("initial_pathway_receipt", """
                organization_id=:org AND (actor_id=:learner OR resource IN (%1$s)
                    OR (resource='RULE_PATHWAY_ACTION' AND response->>'requestId' IN (%1$s))
                    OR (operation='CERTIFICATE_DECIDE' AND resource='CERTIFICATE_REVIEW'
                        AND response->>'id' IN (%2$s)))
                """.formatted(pathwayIds, submissionIds));
    }

    private List<UUID> learningEventIds() {
        return db.queryForList("""
                SELECT event_id FROM platform.outbox_event
                WHERE (event_type IN ('TARGET_ROLE_SELECTED','TARGET_ROLE_CHANGED') AND aggregate_id=:learner
                       AND payload->>'organizationId'=:orgText AND payload->>'learnerId'=:learnerText)
                   OR aggregate_id IN (
                       %s UNION ALL %s UNION ALL %s
                       UNION ALL SELECT id FROM platform.skill_knowledge_evidence WHERE %s
                       UNION ALL SELECT id FROM platform.skill_knowledge_review WHERE %s
                   )
                   OR event_id IN (SELECT mastery_event_id FROM platform.baseline_attempt_result WHERE attempt_id IN (%s))
                """.formatted(PATHWAYS, ATTEMPTS, CERTIFICATES, OWNER, OWNER, ADAPTIVE_BASELINES), SCOPE, UUID.class);
    }

    private int clearWorkerEvents(List<UUID> events) {
        if (events.isEmpty()) return 0;
        var parameters = Map.of("events", events);
        int rows = db.update("DELETE FROM platform.processing_receipt WHERE event_id IN (:events)", parameters);
        rows += db.update("DELETE FROM platform.processing_job WHERE event_id IN (:events)", parameters);
        return rows + db.update("DELETE FROM platform.outbox_event WHERE event_id IN (:events)", parameters);
    }

    private int clearPathways() {
        String request = "request_id IN (" + PATHWAYS + ")";
        int rows = deleteOwned(List.of("initial_pathway_current", "pathway_requirement_dependency", "pathway_requirement_option"), request);
        // Steps and bypass receipts can reference each other. Check both foreign keys at the end of one statement.
        var bypassGuards = disableHistoryGuards("pathway_requirement_bypass");
        var stepGuards = disableHistoryGuards("pathway_requirement_step");
        rows += db.queryForObject("""
                WITH bypasses AS (DELETE FROM platform.pathway_requirement_bypass WHERE %s RETURNING 1),
                     steps AS (DELETE FROM platform.pathway_requirement_step WHERE %s RETURNING 1)
                SELECT (SELECT count(*) FROM bypasses) + (SELECT count(*) FROM steps)
                """.formatted(OWNER, OWNER), SCOPE, Integer.class);
        enableHistoryGuards("pathway_requirement_step", stepGuards);
        enableHistoryGuards("pathway_requirement_bypass", bypassGuards);
        rows += deleteOwned(List.of("initial_pathway_teaching_v2", "initial_pathway_dependency", "initial_pathway_target",
                "initial_pathway_module", "initial_pathway_override", "initial_pathway_approval", "initial_pathway_revision",
                "initial_pathway_run"), request);
        return rows + deleteOwned(List.of("initial_pathway_request", "pathway_requirement_snapshot", "initial_gap_snapshot"), OWNER);
    }

    private int clearCertificates() {
        String submission = "submission_id IN (" + CERTIFICATES + ")";
        int rows = deleteOwned(List.of("certificate_submission_decision", "certificate_submission_attachment"), submission);
        return rows + delete("certificate_submission", OWNER);
    }

    private int clearAssessments() {
        int rows = deleteOwned(List.of("skill_knowledge_review", "skill_knowledge_evidence"), OWNER);
        rows += deleteOwned(List.of("rule_assessment_answer", "rule_assessment_group_result", "rule_assessment_item",
                "rule_assessment_group"), "attempt_id IN (" + ATTEMPTS + ")");
        rows += delete("rule_assessment_command", "organization_id=:org AND actor_id=:learner");
        rows += delete("rule_assessment_attempt", OWNER);
        rows += delete("employee_job_position_profile", OWNER);
        rows += deleteOwned(List.of("baseline_mastery_evidence", "baseline_attempt_response", "baseline_attempt_item",
                "baseline_attempt_skill_result", "baseline_attempt_result", "baseline_attempt_pool_item",
                "baseline_attempt_skill_state", "baseline_attempt_command"), "attempt_id IN (" + ADAPTIVE_BASELINES + ")");
        return rows + delete("baseline_adaptive_attempt", OWNER);
    }

    private int clearLearningProgress() {
        return deleteOwned(List.of("learning_completion_requirement", "learning_module_completion", "learning_self_study",
                "learning_lesson_progress", "learning_resume", "learning_version_switch", "module_learning_pin"), TEXT_OWNER)
                + delete("manual_learning_pathway", OWNER);
    }

    private int deleteOwned(List<String> tables, String predicate) {
        int rows = 0;
        for (String table : tables) rows += delete(table, predicate);
        return rows;
    }

    private int delete(String table, String predicate) {
        var guards = disableHistoryGuards(table);
        int rows = db.update("DELETE FROM platform." + table + " WHERE " + predicate, SCOPE);
        enableHistoryGuards(table, guards);
        return rows;
    }

    private List<String> disableHistoryGuards(String table) {
        var guards = jdbc.queryForList("""
                SELECT quote_ident(tgname) FROM pg_trigger
                WHERE tgrelid=to_regclass(?) AND NOT tgisinternal AND tgenabled='O' AND (tgtype & 8)<>0
                """, String.class, "platform." + table);
        for (String guard : guards) jdbc.execute("ALTER TABLE platform." + table + " DISABLE TRIGGER " + guard);
        return guards;
    }

    private void enableHistoryGuards(String table, List<String> guards) {
        for (String guard : guards) jdbc.execute("ALTER TABLE platform." + table + " ENABLE TRIGGER " + guard);
    }
}
