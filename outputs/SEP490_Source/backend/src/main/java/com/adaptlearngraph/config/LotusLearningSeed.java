package com.adaptlearngraph.config;

import com.adaptlearngraph.config.DemoOrganizationsSeedBootstrap.Person;
import com.adaptlearngraph.config.DemoOrganizationsSeedData.Org;
import com.adaptlearngraph.constants.TransactionManagers;
import com.adaptlearngraph.entities.AssessmentRulePolicyEntity;
import com.adaptlearngraph.entities.domain.AssessmentPolicyScope;
import com.adaptlearngraph.entities.domain.KnowledgeLevel;
import com.adaptlearngraph.entities.domain.ModuleAuthoring;
import com.adaptlearngraph.entities.domain.OrganizationStructure;
import com.adaptlearngraph.entities.domain.QuestionBank;
import com.adaptlearngraph.entities.domain.RuleAssessment;
import com.adaptlearngraph.entities.domain.SubscriptionAccessPolicy;
import com.adaptlearngraph.repository.*;
import com.adaptlearngraph.services.BaselinePolicyEditor;
import com.adaptlearngraph.services.CertificateCatalogService;
import com.adaptlearngraph.services.RoleBaselineFlow;
import com.adaptlearngraph.services.SharedSkillAssessmentService;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.*;
import org.springframework.beans.factory.BeanFactory;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

/** Versioned, synthetic catalog for the single Lotus tenant. Only the bootstrap release may call this loader. */
final class LotusLearningSeed {
    private static final UUID ORGANIZATION = DemoOrganizationsSeedData.organizationId(1);
    private static final String ORG = ORGANIZATION.toString();
    private static final String SOURCE = "LOTUS_LEARNING_SEED_V1";
    private static final String VERSION = "1.0";
    private static final List<String> SHARED_SKILLS = List.of("Change Verification", "Technical Handoff", "Workflow Documentation");
    private static final List<String> LEVELS = List.of("Associate", "Professional", "Senior");
    private static final List<String> INTEREST_FIELDS = List.of("interestRealistic", "interestInvestigative", "interestArtistic",
            "interestSocial", "interestEnterprising", "interestConventional");
    private static final Map<String, List<Integer>> INTERESTS = Map.of(
            "BACKEND-DEV", List.of(22, 36, 17, 12, 16, 29), "FRONTEND-DEV", List.of(17, 31, 36, 17, 18, 22),
            "QA-ENGINEER", List.of(17, 34, 12, 18, 15, 36), "ML-ENGINEER", List.of(16, 39, 18, 15, 16, 28),
            "PROJECT-MANAGER", List.of(13, 22, 15, 34, 37, 29), "UX-DESIGNER", List.of(12, 26, 39, 34, 19, 18),
            "DEVOPS-ENGINEER", List.of(29, 35, 12, 15, 19, 32));

    private record Manifest(int version, Map<String, List<String>> skills) {}
    private record RoleSeed(String id, String jobId, String name, String scope, Person expert, List<String> skills) {}
    private record QuestionSeed(UUID identity, UUID version, Person expert, QuestionBank.Content content) {}
    private final BeanFactory beans;
    private final JdbcTemplate db;
    private final ObjectMapper json;
    private final Neo4jCypher graph;
    private final TransactionTemplate tx;

    LotusLearningSeed(BeanFactory beans, JdbcTemplate db, ObjectMapper json, Neo4jCypher graph) {
        this.beans = beans;
        this.db = db;
        this.json = json;
        this.graph = graph;
        this.tx = new TransactionTemplate(beans.getBean(TransactionManagers.JPA, PlatformTransactionManager.class));
    }

    /** Lotus-only catalog expansion; never changes the shared definitions of other tenants. */
    static Org expanded(Org org) {
        require(ORGANIZATION.equals(org.id()), "Unexpected Lotus seed tenant");
        var departments = org.departments().stream().map(department -> new DemoOrganizationsSeedData.Dept(
                department.code(), department.name(), department.description(), department.jobs().stream().map(job -> {
                    if (!job.code().equals("BACKEND-DEV")) return job;
                    var roles = new ArrayList<>(job.roles());
                    roles.add(new DemoOrganizationsSeedData.Role("BE-API", "Backend API Engineer", "Designs reliable service APIs", List.of("Java Core", "Express and NestJS")));
                    roles.add(new DemoOrganizationsSeedData.Role("BE-INTEGRATION", "Backend Integration Engineer", "Integrates Java and asynchronous services", List.of("JavaScript Runtime", "Spring Boot")));
                    roles.add(new DemoOrganizationsSeedData.Role("BE-PLATFORM", "Backend Platform Engineer", "Builds reusable backend service foundations", List.of("Java Core", "Spring Boot")));
                    roles.add(new DemoOrganizationsSeedData.Role("BE-LEAD", "Backend Technical Lead", "Guides backend delivery and technical handoff", List.of("JavaScript Runtime", "Express and NestJS")));
                    return new DemoOrganizationsSeedData.Job(job.code(), job.name(), List.copyOf(roles));
                }).toList())).toList();
        return new Org(org.number(), org.code(), org.name(), org.slug(), org.domain(), org.industry(), org.headcount(),
                org.country(), org.plan(), org.billing(), org.suspended(), org.employees(), org.experts(), departments);
    }

    /** Opt-in append for completed v1: keep learner history, original roles, resources and policies intact. */
    void expandBackendDemo(Org org, List<Person> people) {
        require(ORGANIZATION.equals(org.id()), "Unexpected Lotus seed tenant");
        tx.executeWithoutResult(status -> {
            db.execute("SELECT pg_advisory_xact_lock(hashtext('lotus-learning-seed-v1'))");
            require(Boolean.TRUE.equals(db.queryForObject("SELECT completed FROM platform.lotus_seed_release WHERE organization_id=? AND version=1", Boolean.class, ORGANIZATION)), "Completed Lotus v1 required");
            var additions = roles(org, people).stream().filter(role -> Set.of("BE-API", "BE-INTEGRATION", "BE-PLATFORM", "BE-LEAD").stream().anyMatch(code -> imported("TargetRole", code).equals(role.id()))).toList();
            require(additions.size() == 4, "Missing Lotus Backend expansion");
            appendBackendStructure(org, additions);
            var activations = beans.getBean(ScopedAssessmentPolicyJpaRepository.class);
            var fresh = additions.stream().filter(role -> activations.active(ORGANIZATION, "BASELINE", AssessmentPolicyScope.roleKey(role.id())).isEmpty()).toList();
            if (fresh.isEmpty()) return;
            for (var role : fresh) db.update("""
                    INSERT INTO platform.module_job_position_grant(organization_id,expert_id,job_position_id,active)
                    VALUES (?,?,?,true) ON CONFLICT DO NOTHING
                    """, ORG, role.expert().id().toString(), role.jobId());
            ontology(fresh, false);
            var manager = people.stream().filter(p -> p.role().equals("LD_MANAGER")).findFirst().orElseThrow();
            policies(manager, fresh, true);
        });
    }

    private void appendBackendStructure(Org org, List<RoleSeed> additions) {
            var rows = additions.stream().map(role -> {
                var code = org.departments().stream().flatMap(d -> d.jobs().stream()).flatMap(j -> j.roles().stream())
                        .filter(r -> imported("TargetRole", r.code()).equals(role.id())).findFirst().orElseThrow().code();
                return Map.of("id", role.id(), "job", role.jobId(), "name", role.name(), "scope", role.scope(), "code", code,
                        "levels", java.util.stream.IntStream.range(0, LEVELS.size()).mapToObj(i -> Map.of("id", imported("Level", code+":"+(i+1)),
                                "name", LEVELS.get(i), "code", "L"+(i+1), "rank", i+1)).toList());
            }).toList();
            graph.write(g -> {
                // Refuse to overwrite a Role authored independently under a reserved demo ID.
                require(!g.single("UNWIND $rows AS row MATCH (r:TargetRole {id:row.id}) WHERE coalesce(r.organizationId,'')<>$org OR (coalesce(r.lotusSeedSource,'')<>$source AND NOT (r.source='REGISTRATION_IMPORT' AND r.status='STAGED' AND r.assignedExpertId IS NULL AND r.skillTargets='[]')) RETURN count(r)>0 AS conflict", Map.of("rows", rows, "org", ORG, "source", SOURCE)).get("conflict").asBoolean(), "Existing authored expansion Roles must be preserved");
                g.execute("""
                        UNWIND $rows AS row
                        MATCH (j:JobPosition {id:row.job,organizationId:$org})
                        MERGE (r:TargetRole {id:row.id,organizationId:$org})
                        ON CREATE SET r.code=row.code,r.name=row.name,r.scope=row.scope,r.description=row.scope,
                            r.source='REGISTRATION_IMPORT',r.lotusSeedSource=$source,r.status='STAGED',r.version=$version,
                            r.isStaffingEnabled=true,r.skillTargets='[]',r.createdAt=$at,r.updatedAt=$at
                        MERGE (j)-[jr:HAS_ROLE]->(r)
                        ON CREATE SET jr.id=j.id+':'+r.id,jr.organizationId=$org,jr.status='ACTIVE',jr.version=$version
                        WITH row,r UNWIND row.levels AS level
                        MERGE (l:Level {id:level.id,organizationId:$org})
                        ON CREATE SET l.name=level.name,l.code=level.code,l.rank=level.rank,l.status='ACTIVE',l.version=$version,
                            l.source='REGISTRATION_IMPORT',l.attainmentRule='ALL_MANDATORY_SKILLS'
                        MERGE (r)-[rl:HAS_LEVEL]->(l)
                        ON CREATE SET rl.id=r.id+':'+l.id,rl.organizationId=$org,rl.status='ACTIVE',rl.version=$version
                        """, Map.of("rows", rows, "org", ORG, "source", SOURCE, "version", VERSION, "at", Instant.now().toString()));
                return null;
            });
    }

    void apply(Org org, List<Person> people) {
        require(ORGANIZATION.equals(org.id()), "Unexpected Lotus seed tenant");
        var manifest = manifest();
        var roles = roles(org, people);
        var manager = people.stream().filter(p -> p.role().equals("LD_MANAGER")).findFirst().orElseThrow();
        require(roles.size() == 12 && roles.stream().allMatch(role -> manifest.skills().keySet().containsAll(role.skills())),
                "Incomplete Lotus Role inventory");

        tx.executeWithoutResult(status -> {
            db.execute("SELECT pg_advisory_xact_lock(hashtext('lotus-learning-seed-v1'))");
            var pending = db.queryForList("SELECT completed,replaces_legacy FROM platform.lotus_seed_release WHERE organization_id=? AND version=1",
                    ORGANIZATION);
            require(pending.size() == 1, "Lotus release marker missing");
            if (Boolean.TRUE.equals(pending.getFirst().get("completed"))) return;
            boolean replacing = Boolean.TRUE.equals(pending.getFirst().get("replaces_legacy"));
            if (replacing) replaceLegacyHistory(org, people, manager);
            else require(db.update("""
                    UPDATE platform.organization_workspace SET setup_state='READY',ready_at=clock_timestamp()
                    WHERE organization_id=? AND setup_state='PROVISIONING'
                    """, ORGANIZATION) == 1, "Pending Lotus workspace missing");
            structure(org);
            appendBackendStructure(org, roles.stream().filter(role -> Set.of("BE-API", "BE-INTEGRATION", "BE-PLATFORM", "BE-LEAD").stream().anyMatch(code -> imported("TargetRole", code).equals(role.id()))).toList());
            ontology(roles, replacing);
            for (var role : roles) {
                db.update("""
                        INSERT INTO platform.module_job_position_grant(organization_id,expert_id,job_position_id,active)
                        VALUES (?,?,?,true) ON CONFLICT DO NOTHING
                        """, ORG, role.expert().id().toString(), role.jobId());
            }
            modules(roles, manifest);
            certificates(roles);
            var questions = questions(roles, manifest);
            publishQuestions(manager, questions);
            policies(manager, roles);
            validateCoverage(people);
            seedLearners(people, roles, questions);
            // Keep demo notifications in the workspace. Synthetic accounts have no working mailbox.
            db.update("""
                    UPDATE platform.learning_notification SET mail_attempts=8,mail_error='LOTUS_DEMO_NO_MAIL'
                    WHERE organization_id=? AND mail_sent_at IS NULL AND recipient_id=ANY(?::text[])
                    """, ORG, array(people.stream().filter(p -> p.role().equals("EMPLOYEE")).map(Person::id).toList()));
            require(db.update("UPDATE platform.lotus_seed_release SET completed=true WHERE organization_id=? AND version=1",
                    ORGANIZATION) == 1, "Lotus release receipt missing");
        });
    }

    /** The legacy release contained generated attempts and projections only. Refuse a tenant that has since been authored. */
    private void replaceLegacyHistory(Org org, List<Person> people, Person manager) {
        var accounts = db.queryForList("SELECT account_id FROM platform.account WHERE organization_id=? FOR UPDATE",
                UUID.class, ORGANIZATION);
        require(new HashSet<>(accounts).equals(people.stream().map(Person::id).collect(java.util.stream.Collectors.toSet())),
                "Lotus membership differs from the legacy seed; review before replacing it");
        var employees = people.stream().filter(p -> p.role().equals("EMPLOYEE")).toList();
        var learnerIds = array(employees.stream().map(Person::id).toList());
        var selections = array(employees.stream().map(p -> DemoOrganizationsSeedBootstrap.id("selection", p.id())).toList());
        var requests = array(employees.stream().map(p -> DemoOrganizationsSeedBootstrap.id("request", p.id())).toList());
        var attempts = array(employees.stream().flatMap(p -> java.util.stream.Stream.of(
                DemoOrganizationsSeedBootstrap.id("attempt", p.id(), "baseline"),
                DemoOrganizationsSeedBootstrap.id("attempt", p.id(), "skill"))).toList());
        requireEmpty("SELECT count(*) FROM platform.employee_role_selection WHERE organization_id=? AND NOT selection_id=ANY(?::uuid[])", ORGANIZATION, selections);
        requireEmpty("SELECT count(*) FROM platform.initial_pathway_request WHERE organization_id=? AND (NOT request_id=ANY(?::uuid[]) OR configuration_version<>'seed-1')", ORGANIZATION, requests);
        requireEmpty("SELECT count(*) FROM platform.initial_pathway_revision WHERE organization_id=? AND revision<>1", ORGANIZATION);
        requireEmpty("SELECT count(*) FROM platform.rule_assessment_attempt WHERE organization_id=? AND (NOT id=ANY(?::uuid[]) OR context_key NOT LIKE 'seed:%')", ORGANIZATION, attempts);
        requireEmpty("SELECT count(*) FROM platform.rule_assessment_item WHERE organization_id=?", ORGANIZATION);
        for (var table : List.of("certificate_submission", "certificate_authoring", "learning_asset",
                "learning_module_completion", "learning_lesson_progress", "learning_resume", "learning_version_switch",
                "module_authoring", "module_authoring_content", "module_learning_pin", "learning_self_study",
                "manual_learning_pathway", "employee_job_position_profile", "employee_role_selection_request",
                "pathway_requirement_bypass", "assessment_rule_scoped_activation")) {
            requireEmpty("SELECT count(*) FROM platform." + table + " WHERE organization_id::text=?", ORG);
        }
        requireEmpty("SELECT count(*) FROM platform.baseline_adaptive_attempt WHERE organization_id=? AND learner_id=ANY(?::uuid[])",
                ORGANIZATION, learnerIds);

        // Disable history guards for the exact legacy rows. FK constraints remain active and abort on unknown dependencies.
        for (var table : List.of("initial_pathway_current","pathway_requirement_step","initial_pathway_approval",
                "initial_pathway_revision","initial_pathway_request","pathway_requirement_snapshot","skill_knowledge_review",
                "skill_knowledge_evidence","rule_assessment_group","rule_assessment_attempt","employee_role_selection")) {
            String predicate = switch (table) {
                case "initial_pathway_approval" -> "request_id=ANY(?::uuid[])";
                default -> "learner_id=ANY(?::uuid[])";
            };
            if (table.equals("initial_pathway_request")) {
                deleteLegacy("initial_pathway_run", "request_id=ANY(?::uuid[])", requests);
            }
            if (table.equals("rule_assessment_group")) {
                deleteLegacy("rule_assessment_group_result", "attempt_id=ANY(?::uuid[])", attempts);
            }
            deleteLegacy(table, "organization_id=? AND " + predicate, ORGANIZATION,
                    table.equals("initial_pathway_approval") ? requests : learnerIds);
        }
        db.update("DELETE FROM platform.riasec_result WHERE organization_id=? AND account_id=ANY(?::uuid[])", ORGANIZATION, learnerIds);
        db.update("DELETE FROM platform.riasec_workspace WHERE organization_id=? AND account_id=ANY(?::uuid[])", ORGANIZATION, learnerIds);
        db.update("DELETE FROM platform.learning_notification WHERE organization_id=? AND recipient_id=ANY(?::text[])", ORG, learnerIds);
        db.update("UPDATE platform.learner_state SET target_revision=0 WHERE learner_id=ANY(?::uuid[])", learnerIds);
        deleteLegacy("assessment_rule_policy_version", "organization_id=? AND id IN (?,?)", ORGANIZATION,
                DemoOrganizationsSeedBootstrap.id("policy", ORGANIZATION, "BASELINE"),
                DemoOrganizationsSeedBootstrap.id("policy", ORGANIZATION, "SKILL_ASSESSMENT"));
        for (var dept : org.departments()) for (var job : dept.jobs()) {
            var role = job.roles().getFirst();
            var legacy = job.name() + " || TR:" + imported("TargetRole", role.code()) + "::" + role.code() + "::" + role.name() + "::";
            db.update("""
                    UPDATE platform.job_position_department_reference SET name=?
                    WHERE organization_id=? AND job_position_reference_id=? AND name=?
                    """, legacy + LEVELS.getFirst(), ORGANIZATION, UUID.fromString(imported("JobPosition", job.code())), legacy);
        }
        db.update("""
                UPDATE platform.organization_membership SET department_id=?
                WHERE organization_id=? AND account_id=? AND department_id IS NULL
                """, UUID.fromString(imported("Department", org.departments().getFirst().code())), ORGANIZATION, manager.id());
    }

    private void validateCoverage(List<Person> people) {
        var interests = new RiasecCatalog(beans.getBean(org.springframework.data.neo4j.core.Neo4jClient.class));
        require(interests.candidates(ORGANIZATION).size() == INTERESTS.size(), "Missing Lotus Job Position RIASEC profile");
        var learner = people.stream().filter(p -> p.active() && p.role().equals("EMPLOYEE")).findFirst().orElseThrow();
        var actor = new RoleBaselineFlow.Actor(ORGANIZATION, learner.id());
        var current = beans.getBean(RoleBaselineFlow.Catalog.class).roles(ORGANIZATION);
        var pathwayCatalog = beans.getBean(RulePathwayCatalog.class);
        for (var role : current) for (var level : role.levels()) {
            require(level.skills().size() == 5, "Lotus Role lacks its complete Skill set: " + role.name());
            var snapshot = pathwayCatalog.resolve(actor, role, level.id());
            for (var item : snapshot.requirements()) {
                boolean covered = switch (item.provision()) {
                    case MODULE_ONLY -> !snapshot.options().getOrDefault(item.key(), List.of()).isEmpty();
                    case CERTIFICATE_ONLY -> snapshot.certificates().containsKey(item.key());
                    case UNCONFIGURED -> false;
                };
                require(covered, "Missing Lotus learning resource: " + item.key());
            }
        }
        var bank = beans.getBean(AssessmentItemKnowledgeMappingJpaRepository.class);
        var catalog = beans.getBean(AssessmentPolicyCatalog.class);
        for (var scope : catalog.scopes(ORGANIZATION, RuleAssessment.Purpose.SKILL_ASSESSMENT)) {
            require(scope.ready(), "Lotus Skill Assessment scope incomplete: " + scope.ownerName());
            for (var group : scope.groups()) {
                var need = group.requirement();
                var pool = bank.poolCounts(ORGANIZATION, need.skillId(), need.knowledgeLevel().name(), group.skillVersion());
                require(pool != null && pool.getTotal() >= 6 && pool.getMandatory() >= 1,
                        "Lotus Skill Assessment bank incomplete: " + need.key());
            }
        }
    }

    private void requireEmpty(String query, Object... args) {
        require(Long.valueOf(0).equals(db.queryForObject(query, Long.class, args)),
                "Lotus contains data beyond the supported legacy fixture: " + query);
    }

    private void deleteLegacy(String table, String predicate, Object... args) {
        var name = "platform." + table;
        var triggers = db.queryForList("""
                SELECT quote_ident(tgname) FROM pg_trigger
                WHERE tgrelid=to_regclass(?) AND NOT tgisinternal AND tgenabled='O'
                """, String.class, name);
        for (var trigger : triggers) db.execute("ALTER TABLE " + name + " DISABLE TRIGGER " + trigger);
        db.update("DELETE FROM " + name + " WHERE " + predicate, args);
        for (var trigger : triggers) db.execute("ALTER TABLE " + name + " ENABLE TRIGGER " + trigger);
    }

    private static String array(List<UUID> ids) {
        return ids.stream().map(UUID::toString).collect(java.util.stream.Collectors.joining(",", "{", "}"));
    }

    private Manifest manifest() {
        try (var source = LotusLearningSeed.class.getResourceAsStream("/db/seed/lotus-learning.json")) {
            require(source != null, "Lotus learning material missing");
            var value = json.readValue(source, Manifest.class);
            require(value.version() == 1 && value.skills().values().stream().allMatch(lines ->
                    lines.size() == 4 && lines.stream().noneMatch(String::isBlank)
                            && new HashSet<>(lines).size() == lines.size()), "Invalid Lotus learning material");
            return value;
        } catch (IOException invalid) {
            throw new IllegalStateException("Cannot read Lotus learning material", invalid);
        }
    }

    private List<RoleSeed> roles(Org org, List<Person> people) {
        var experts = people.stream().filter(p -> p.role().equals("DOMAIN_EXPERT") && p.active()).toList();
        var result = new ArrayList<RoleSeed>();
        // Keep the original eight Role/Expert assignments stable when appending demo Roles.
        for (boolean extra : List.of(false, true)) for (var department : org.departments()) for (var job : department.jobs()) for (var role : job.roles()) {
            if (extra != Set.of("BE-API", "BE-INTEGRATION", "BE-PLATFORM", "BE-LEAD").contains(role.code())) continue;
            var skills = new ArrayList<>(role.skills().subList(0, 2));
            skills.addAll(SHARED_SKILLS);
            result.add(new RoleSeed(imported("TargetRole", role.code()), imported("JobPosition", job.code()),
                    role.name(), role.scope(), experts.get(result.size() % experts.size()), List.copyOf(skills)));
        }
        return List.copyOf(result);
    }

    private void structure(Org org) {
        boolean alreadyWritten = graph.read(tx -> tx.single("MATCH (d:Department {organizationId:$org}) RETURN count(d)>0 AS found",
                Map.of("org", ORG)).get("found").asBoolean());
        if (alreadyWritten) return; // The structure writer commits the entire hierarchy in one graph transaction.
        var departments = org.departments().stream().map(department -> new OrganizationStructure.Department(
                department.code(), department.name(), department.description(), department.jobs().stream().map(job -> {
                    var scores = INTERESTS.get(job.code());
                    var profile = new LinkedHashMap<String, Integer>();
                    for (int i = 0; i < INTEREST_FIELDS.size(); i++) profile.put(INTEREST_FIELDS.get(i), scores.get(i));
                    var roles = job.roles().stream().map(role -> new OrganizationStructure.TargetRole(role.code(), role.name(),
                            role.scope(), java.util.stream.IntStream.range(0, LEVELS.size()).mapToObj(i ->
                                    new OrganizationStructure.Level("L" + (i + 1), LEVELS.get(i), i + 1)).toList())).toList();
                    return new OrganizationStructure.JobPosition(job.code(), job.name(), roles, profile);
                }).toList())).toList();
        new Neo4jWorkspaceCatalogWriter(() -> graph).writeStructure(ORG, new OrganizationStructure(departments), Instant.now());
    }

    private void ontology(List<RoleSeed> roles, boolean replacing) {
        var targets = new ArrayList<Map<String, Object>>();
        var skills = new TreeSet<String>();
        for (var role : roles) {
            skills.addAll(role.skills());
            String competency = id("competency", role.id()).toString();
            targets.add(Map.of("role", role.id(), "job", role.jobId(), "expert", role.expert().id().toString(),
                    "expertName", role.expert().fullName(), "competency", competency, "name", role.name() + " Practice",
                    "scope", role.scope(), "levels", write(LEVELS.stream().collect(java.util.stream.Collectors.toMap(
                            name -> name, name -> List.of(competency)))), "skills", role.skills().stream().map(LotusLearningSeed::skill).toList()));
        }
        var definitions = skills.stream().map(name -> Map.of("id", skill(name), "name", name, "code", "LOTUS-" + name.toUpperCase(Locale.ROOT).replaceAll("[^A-Z0-9]+", "-"),
                "modules", certificateSkill(name) ? List.of("FOUNDATION", "INTERMEDIATE") : List.of("FOUNDATION", "INTERMEDIATE", "ADVANCED"),
                "certificates", certificateSkill(name) ? List.of("ADVANCED") : List.of())).toList();
        graph.write(tx -> {
            var params = Map.of("org", ORG, "source", SOURCE, "version", VERSION);
            tx.execute("""
                    UNWIND $rows AS row
                    MERGE (s:MicroSkill {id:row.id,organizationId:$org})
                    ON CREATE SET s.code=row.code,s.name=row.name,s.version=$version,s.status='ACTIVE',
                        s.reviewStatus='APPROVED',s.reviewSource=$source,s.source=$source,
                        s.moduleOnlyKnowledgeLevels=row.modules,s.certificateOnlyKnowledgeLevels=row.certificates
                    """, with(params, "rows", definitions));
            var ready = tx.single("""
                    UNWIND $rows AS row
                    MATCH (j:JobPosition {id:row.job,organizationId:$org})-[:HAS_ROLE]->(r:TargetRole {id:row.role,organizationId:$org})-[:HAS_LEVEL]->(l:Level {organizationId:$org})
                    WHERE r.source='REGISTRATION_IMPORT' AND (r.status='STAGED' OR r.lotusSeedSource=$source OR
                        ($replacing AND r.status='PUBLISHED' AND r.assignedExpertId IS NULL AND r.skillTargets='[]'))
                    RETURN count(l) AS levels
                    """, with(params, "rows", targets, "replacing", replacing)).get("levels").asInt();
            require(ready == roles.size() * LEVELS.size(), "Lotus structure missing or contains changed Roles");
            var profiles = INTERESTS.entrySet().stream().map(entry -> {
                var props = new LinkedHashMap<String, Integer>();
                for (int i = 0; i < INTEREST_FIELDS.size(); i++) props.put(INTEREST_FIELDS.get(i), entry.getValue().get(i));
                return Map.of("id", imported("JobPosition", entry.getKey()), "props", props);
            }).toList();
            tx.execute("""
                    UNWIND $rows AS row
                    MATCH (j:JobPosition {id:row.id,organizationId:$org})
                    WHERE j.interestRealistic IS NULL
                    SET j += row.props
                    """, with(params, "rows", profiles));
            tx.execute("""
                    UNWIND $rows AS row
                    MATCH (d:Department {organizationId:$org})-[:HAS_JOB_POSITION]->(j:JobPosition {id:row.job,organizationId:$org})
                          -[:HAS_ROLE]->(r:TargetRole {id:row.role,organizationId:$org})-[:HAS_LEVEL]->(l:Level {organizationId:$org})
                    SET j.description=coalesce(j.description,row.scope),
                        r.assignedExpertId=row.expert,r.assignedExpertName=row.expertName,r.lotusSeedSource=$source,
                        r.competencyIds=[row.competency],r.levelCompetencies=row.levels,
                        r.levels=['Associate','Professional','Senior'],
                        r.levelDurations='{"Associate":"3 months","Professional":"6 months","Senior":"9 months"}',
                        l.rank=CASE l.name WHEN 'Senior' THEN 1 WHEN 'Professional' THEN 2 ELSE 3 END,
                        l.duration=CASE l.name WHEN 'Senior' THEN '9 months' WHEN 'Professional' THEN '6 months' ELSE '3 months' END,
                        l.context=row.scope
                    MERGE (c:Competency {id:row.competency,organizationId:$org})
                    ON CREATE SET c.code=row.competency,c.name=row.name,c.version=$version,c.status='ACTIVE',c.reviewStatus='APPROVED',c.source=$source,
                                  c.departmentId=d.id,c.departmentName=d.name,c.jobPositionCode=j.code,c.jobPositionTitle=j.name
                    MERGE (l)-[lc:HAS_COMPETENCY]->(c)
                    ON CREATE SET lc.id=l.id+':'+c.id,lc.organizationId=$org,lc.status='ACTIVE',lc.version=$version
                    WITH row,r,l,c
                    UNWIND row.skills AS id
                    MATCH (s:MicroSkill {id:id,organizationId:$org})
                    MERGE (c)-[cs:HAS_SKILL]->(s)
                    ON CREATE SET cs.id=c.id+':'+s.id,cs.organizationId=$org,cs.status='ACTIVE',cs.version=$version
                    WITH r,l,s,CASE l.name WHEN 'Associate' THEN 'FOUNDATION' WHEN 'Professional' THEN 'INTERMEDIATE' ELSE 'ADVANCED' END AS knowledge
                    MERGE (l)-[need:REQUIRES_SKILL]->(s)
                    ON CREATE SET need.id=l.id+':'+s.id,need.organizationId=$org,need.status='ACTIVE',
                                  need.version=$version,need.isMandatory=true
                    SET need.requiredKnowledgeLevels=[knowledge]
                    MERGE (r)-[projection:REQUIRES_SKILL {level:l.name}]->(s)
                    ON CREATE SET projection.id=r.id+':'+l.id+':'+s.id,projection.organizationId=$org,
                                  projection.status='ACTIVE',projection.version=$version,projection.isMandatory=true
                    SET projection.requiredKnowledgeLevels=[knowledge]
                    """, with(params, "rows", targets));
            tx.execute("""
                    UNWIND $ids AS id
                    MATCH (a:MicroSkill {id:id,organizationId:$org}),(b:MicroSkill {id:$prerequisite,organizationId:$org})
                    MERGE (a)-[p:HAS_SKILL_PREREQUISITE]->(b)
                    ON CREATE SET p.id=a.id+':prerequisite:'+b.id,p.organizationId=$org,p.status='ACTIVE',p.version=$version,
                        p.dependentKnowledgeLevel='ADVANCED',p.prerequisiteKnowledgeLevel='ADVANCED'
                    """, with(params, "ids", roles.stream().map(r -> skill(r.skills().get(1))).toList(),
                    "prerequisite", skill(SHARED_SKILLS.getFirst())));
            return null;
        });
    }

    private void modules(List<RoleSeed> roles, Manifest manifest) {
        var store = beans.getBean(ModuleAuthoringPort.class);
        String at = "2026-11-01T00:00:00Z";
        for (var name : new TreeSet<>(manifest.skills().keySet())) {
            var owners = roles.stream().filter(role -> role.skills().contains(name)).toList();
            require(!owners.isEmpty(), "Unused Skill in Lotus content: " + name);
            var jobs = owners.stream().map(RoleSeed::jobId).distinct().toList();
            var expert = owners.getFirst().expert().id().toString();
            for (var level : KnowledgeLevel.values()) {
                if (level == KnowledgeLevel.ADVANCED && certificateSkill(name)) continue;
                var moduleId = id("module", name, level).toString();
                var contentId = id("content", name, level).toString();
                var title = name + " — " + level.name().charAt(0) + level.name().substring(1).toLowerCase(Locale.ROOT);
                var material = manifest.skills().get(name);
                var task = switch (level) {
                    case FOUNDATION -> "Explain each practice in one sentence and identify the input it applies to.";
                    case INTERMEDIATE -> "Apply the practices in order. Write down the expected result and compare it to an observed result.";
                    case ADVANCED -> "Repeat the exercise with a failing input. Record the trade-off, the failure signal, and how you would recover.";
                };
                var markdown = "## Scenario\n\nYou are supporting " + material.getFirst() + ".\n\n## Practices\n\n- "
                        + String.join("\n- ", material.subList(1, 4)) + "\n\n## Practice exercise\n\n" + task;
                var content = new ModuleAuthoring.Content(contentId, title, markdown, "text/markdown", "1", jobs, SOURCE, at);
                var teaching = new ModuleAuthoring.Teaching(metadata(id("teaching", moduleId).toString(), at), skill(name), name);
                var payload = new ModuleAuthoring.Package(metadata(moduleId, at), title, "LESSON_AND_PRACTICE",
                        "content/modules/" + moduleId + ".md", "text/markdown", "1", 3, List.of(teaching), content, level, List.of(), VERSION);
                var revision = new ModuleAuthoring.Revision(1, "RELEASED", payload, SOURCE, at, null, null, "Synthetic Lotus lesson");
                var document = new ModuleAuthoring.Document(moduleId, ORG, jobs, SOURCE, at, 1, true, false,
                        1, List.of(revision), List.of(), null, expert);
                require(store.lock(ORG, moduleId).isEmpty(), "Existing Lotus module must be preserved");
                store.saveContent(ORG, content);
                store.save(document);
                store.project(document, revision, false);
            }
        }
    }

    private ModuleAuthoring.Metadata metadata(String id, String at) {
        return new ModuleAuthoring.Metadata(id, VERSION, "ACTIVE", "APPROVED", SOURCE, at);
    }

    private void certificates(List<RoleSeed> roles) {
        String name = SHARED_SKILLS.get(1);
        String certificate = id("certificate", name).toString();
        String title = "Technical Handoff — Demo Portfolio Review";
        String description = "Demo definition. Submit a handoff document with a named owner, reproducible steps and a recovery procedure.";
        String reference = "https://developers.google.com/tech-writing";
        var input = new CertificateCatalogService.CreateInput(skill(name), "ADVANCED", title, reference, VERSION, null, description);
        db.update("""
                INSERT INTO platform.certificate_authoring(id,organization_id,author_id,skill_id,knowledge_level,skill_name,input,state,reason,definition_id)
                VALUES (?,?,?,?,?,?,CAST(? AS jsonb),'PUBLISHED',?,?)
                """, id("certificate-document", name), ORGANIZATION, roles.getFirst().expert().id(), input.skillId(),
                input.knowledgeLevel(), name, write(input), SOURCE, certificate);
        graph.write(tx -> {
            tx.execute("""
                    MATCH (s:MicroSkill {organizationId:$org,id:$skill})
                    MERGE (c:Certificate {id:$id,organizationId:$org})
                    ON CREATE SET c.name=$title,c.description=$description,
                        c.version='1',c.skillVersion=$version,c.knowledgeLevel='ADVANCED',
                        c.referenceUrl=$reference,c.status='ACTIVE',c.reviewStatus='APPROVED',c.source=$source,c.reviewSource=$source
                    MERGE (s)-[r:REQUIRES_CERTIFICATE]->(c)
                    ON CREATE SET r.organizationId=$org,r.status='ACTIVE',r.source=$source
                    """, Map.of("org", ORG, "id", certificate, "skill", input.skillId(), "version", VERSION,
                    "source", SOURCE, "title", title, "description", description, "reference", reference));
            return null;
        });
    }

    private List<QuestionSeed> questions(List<RoleSeed> roles, Manifest manifest) {
        var result = new ArrayList<QuestionSeed>();
        for (var name : new TreeSet<>(manifest.skills().keySet())) {
            var expert = roles.stream().filter(role -> role.skills().contains(name)).findFirst().orElseThrow().expert();
            var material = manifest.skills().get(name);
            for (var level : KnowledgeLevel.values()) for (int i = 0; i < 6; i++) {
                int practice = i % 3;
                String answer = material.get(practice + 1);
                var options = new ArrayList<>(List.of(answer, "Accept the output without checking it.",
                        "Skip this step and rely on the next team to detect issues.", "Use the most recent outcome as proof without repeating the check."));
                Collections.rotate(options, (i + level.ordinal()) % options.size());
                String prompt = "[" + name + " / " + level.name() + "] For " + material.getFirst() + ", "
                        + (i < 3 ? "which action belongs to checkpoint " : "which action should the reviewer retain when repeating checkpoint ")
                        + (practice + 1) + " in the practice guide?";
                var content = new QuestionBank.Content(prompt, options, options.indexOf(answer), skill(name), name,
                        null, answer, level.name(), null, i == 0, VERSION);
                result.add(new QuestionSeed(id("question", name, level, i), id("question-version", name, level, i), expert, content));
            }
        }
        return List.copyOf(result);
    }

    private void publishQuestions(Person manager, List<QuestionSeed> questions) {
        var store = beans.getBean(QuestionBankPorts.Store.class);
        store.atomic(new QuestionBank.Actor(manager.id(), ORGANIZATION, "LD_MANAGER"), bank -> {
            require(bank.questions.isEmpty(), "Existing Lotus questions must be preserved");
            for (var item : questions) {
                var question = new QuestionBank.Question();
                question.id = item.identity();
                question.sourceBankId = bank.id;
                question.code = "Q-" + item.identity().toString().toUpperCase(Locale.ROOT);
                question.owner = item.expert().id();
                question.createdBy = manager.id();
                question.createdAt = Instant.now();
                question.revision = 1;
                var version = new QuestionBank.Version();
                version.id = item.version();
                version.number = 1;
                version.state = "PUBLISHED";
                version.content = item.content();
                version.editedBy = manager.id();
                version.editedAt = question.createdAt;
                version.publicationSource = "DEVELOPMENT_SEED";
                version.reason = SOURCE + " synthetic question";
                question.versions.add(version);
                bank.questions.add(question);
            }
            return null;
        });
    }

    private void policies(Person manager, List<RoleSeed> roles) { policies(manager, roles, false); }

    private void policies(Person manager, List<RoleSeed> roles, boolean append) {
        var catalog = beans.getBean(AssessmentPolicyCatalog.class);
        var scopes = beans.getBean(ScopedAssessmentPolicyJpaRepository.class);
        var policies = beans.getBean(AssessmentRulePolicyJpaRepository.class);
        var bank = beans.getBean(AssessmentItemKnowledgeMappingJpaRepository.class);
        var editor = new BaselinePolicyEditor(bank, 1000);
        var baseline = catalog.scopes(ORGANIZATION, RuleAssessment.Purpose.BASELINE).stream()
                .filter(AssessmentPolicyScope.Scope::sharedBaseline)
                .filter(scope -> roles.stream().anyMatch(role -> role.id().equals(scope.ownerId()))).toList();
        require(baseline.size() == roles.size(), "Missing baseline Role scopes");
        for (var scope : baseline) {
            if (append && scopes.active(ORGANIZATION, "BASELINE", scope.key()).isPresent()) continue;
            require(scope.ready() && scope.memberLevels().size() == LEVELS.size()
                    && editor.missingBanks(ORGANIZATION, scope).isEmpty(), "Lotus baseline inputs incomplete: " + scope.ownerName());
            var groups = scope.groups().stream().map(group -> new RuleAssessment.GroupRule(group.requirement().skillId(),
                    group.requirement().knowledgeLevel(), 3, 2, false, false)).toList();
            var policy = new RuleAssessment.Policy(null, 60, 3, groups, new RuleAssessment.BaselineTiming(60));
            editor.validatePolicy(ORGANIZATION, scope, policy);
            var body = write(policy);
            var row = new AssessmentRulePolicyEntity(id("baseline-policy", scope.key()), ORGANIZATION, "BASELINE", 1, body,
                    RoleBaselineFlow.hash(AssessmentRulePolicyEntity.HASH_DOMAIN + "\nBASELINE\n" + body),
                    manager.id(), Instant.now(), scope.key(), scope.catalogHash());
            policies.insert(row);
            require(scopes.activate(ORGANIZATION, "BASELINE", scope.key(), row.getId(), manager.id()) == 1, "Baseline activation failed");
        }
        if (!append) {
        var config = new SharedSkillAssessmentService.Configuration("Lotus skill assessment",
                Map.of("FOUNDATION", testRule(false), "INTERMEDIATE", testRule(false), "ADVANCED", testRule(false)),
                testRule(true), 60, 10, 0);
        var workspaces = beans.getBean(SubscriptionWorkspaceStore.class);
        var locks = beans.getBean(PostgresAdvisoryLocks.class);
        for (var expert : roles.stream().map(RoleSeed::expert).distinct().toList()) {
            var identity = new SubscriptionAccessPolicy.Actor(expert.id(), ORGANIZATION, true, true,
                    Set.of(SubscriptionAccessPolicy.Role.DOMAIN_EXPERT), false, false);
            var service = new SharedSkillAssessmentService(() -> new SubscriptionIdentity.Context(identity, null),
                    workspaces, catalog, scopes, policies, bank, locks, tx, json, 1000);
            var workspace = service.read(0, "", "latest");
            require(workspace.active() == null && workspace.draft() == null, "Existing Lotus Skill Assessment settings must be preserved");
            require(service.command(new SharedSkillAssessmentService.Command(id("skill-policy", expert.id()), "SAVE_ACTIVATE",
                    null, 0, 0, workspace.capacityHash(), config)).active() != null, "Skill Assessment activation failed");
        }
        }
        graph.write(g -> {
            g.execute("""
                    MATCH (r:TargetRole {organizationId:$org,lotusSeedSource:$source})
                    WHERE r.id IN $ids
                    SET r.status='PUBLISHED',r.reviewStatus='APPROVED',r.reviewSource=$source
                    """, Map.of("org", ORG, "source", SOURCE, "ids", roles.stream().map(RoleSeed::id).toList()));
            return null;
        });
    }

    private static SharedSkillAssessmentService.Rule testRule(boolean veto) {
        return new SharedSkillAssessmentService.Rule(6, 4, 1, veto);
    }

    private void seedLearners(List<Person> people, List<RoleSeed> roles, List<QuestionSeed> questions) {
        // Learner stages are created through the rule paper and pathway services.
        new LotusLearnerSeed(beans, json, graph, tx).apply(
                people, roles.stream().collect(java.util.stream.Collectors.toMap(RoleSeed::id, r -> r.expert().id())),
                questions.stream().collect(java.util.stream.Collectors.toMap(q -> q.content().prompt(), QuestionSeed::content)));
    }

    private static boolean certificateSkill(String name) { return SHARED_SKILLS.get(1).equals(name); }
    private static String imported(String label, String code) { return Neo4jWorkspaceCatalogWriter.importedId(ORG, label, code); }
    private static String skill(String name) { return id("skill", name).toString(); }
    static UUID id(String kind, Object... parts) {
        return UUID.nameUUIDFromBytes((SOURCE + ":" + kind + ":" + Arrays.toString(parts)).getBytes(StandardCharsets.UTF_8));
    }
    static void require(boolean condition, String detail) {
        if (!condition) throw new IllegalStateException(detail);
    }
    private String write(Object value) {
        try { return json.writeValueAsString(value); }
        catch (IOException invalid) { throw new IllegalStateException("Cannot serialize Lotus seed", invalid); }
    }
    private static Map<String, Object> with(Map<String, String> base, Object... pairs) {
        var result = new HashMap<String, Object>(base);
        for (int i = 0; i < pairs.length; i += 2) result.put((String) pairs[i], pairs[i + 1]);
        return result;
    }
}
