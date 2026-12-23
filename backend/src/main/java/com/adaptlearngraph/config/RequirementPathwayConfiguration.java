package com.adaptlearngraph.config;

import com.adaptlearngraph.constants.TransactionManagers;
import com.adaptlearngraph.entities.domain.SubscriptionAccessPolicy;
import com.adaptlearngraph.exception.InitialPathwayFailure;
import com.adaptlearngraph.exception.RegistrationFailure;
import com.adaptlearngraph.exception.SubscriptionFailure;
import com.adaptlearngraph.repository.AuditEventJpaRepository;
import com.adaptlearngraph.repository.CatalogRoleReviewAssignments;
import com.adaptlearngraph.repository.CertificateAuthoringStore;
import com.adaptlearngraph.repository.CertificateCatalogRepository;
import com.adaptlearngraph.repository.CertificateSubmissionJpaRepository;
import com.adaptlearngraph.repository.CurrentRoleSelectionStore;
import com.adaptlearngraph.repository.DevelopmentReportJpaRepository;
import com.adaptlearngraph.repository.InitialPathwayPorts.Actors;
import com.adaptlearngraph.repository.InitialPathwayPorts.Receipts;
import com.adaptlearngraph.repository.InitialPathwayPorts.ReviewAssignments;
import com.adaptlearngraph.repository.InitialPathwayPorts.Role;
import com.adaptlearngraph.repository.InitialPathwayReceiptJpaRepository;
import com.adaptlearngraph.repository.InitialPathwayRepositories;
import com.adaptlearngraph.repository.JpaInitialReceipts;
import com.adaptlearngraph.repository.LearningAssetPort;
import com.adaptlearngraph.repository.LearningContentPort;
import com.adaptlearngraph.repository.LearningNotificationJpaRepository;
import com.adaptlearngraph.repository.ModuleAuthoringPort;
import com.adaptlearngraph.repository.Neo4jCypher;
import com.adaptlearngraph.repository.OutboxEventJpaRepository;
import com.adaptlearngraph.repository.PathwayRequirementSnapshotJpaRepository;
import com.adaptlearngraph.repository.QuestionBankPorts;
import com.adaptlearngraph.repository.RequirementPathwayJpaRepository;
import com.adaptlearngraph.repository.RequirementPathwayRefreshJpaRepository;
import com.adaptlearngraph.repository.RequirementPathwayRevisions;
import com.adaptlearngraph.repository.ReviewSubmissionNotifications;
import com.adaptlearngraph.repository.RuleAssessmentAttemptJpaRepository;
import com.adaptlearngraph.repository.RuleAssessmentContextJpaRepository;
import com.adaptlearngraph.repository.RuleAssessmentOutcomeJpaRepository;
import com.adaptlearngraph.repository.RulePathwayCatalog;
import com.adaptlearngraph.repository.SubscriptionIdentity;
import com.adaptlearngraph.repository.SubscriptionWorkspaceStore;
import com.adaptlearngraph.repository.WorkspacePathwayActors;
import com.adaptlearngraph.services.BypassedGapService;
import com.adaptlearngraph.services.CertificateAuthoringService;
import com.adaptlearngraph.services.CertificateCatalogService;
import com.adaptlearngraph.services.CertificateReviewService;
import com.adaptlearngraph.services.CertificateSubmissionService;
import com.adaptlearngraph.services.EmployeeDevelopmentReportService;
import com.adaptlearngraph.services.PathwayNotifications;
import com.adaptlearngraph.services.RequirementPathwayAccess;
import com.adaptlearngraph.services.RequirementPathwayAdmissionService;
import com.adaptlearngraph.services.RequirementPathwayGenerationService;
import com.adaptlearngraph.services.RequirementPathwayPlanningService;
import com.adaptlearngraph.services.RequirementPathwayRecalculationService;
import com.adaptlearngraph.services.RequirementPathwayRefreshService;
import com.adaptlearngraph.services.RequirementPathwayReviewService;
import com.adaptlearngraph.services.RequirementPathwayValidationService;
import com.adaptlearngraph.services.RequirementPathwayView;
import com.adaptlearngraph.services.RoleBaselineFlow;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.time.Clock;
import java.time.Duration;
import java.util.Set;
import java.util.concurrent.TimeUnit;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.BeanFactory;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.boot.autoconfigure.condition.ConditionalOnWebApplication;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Profile;
import org.springframework.core.env.Environment;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.scheduling.concurrent.ThreadPoolTaskScheduler;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

/** Exclusive real workspace requirement flow. Configuration declares wiring only; no migration, seed or startup runner. */
@Configuration(proxyBeanMethods = false)
@Profile("local & workspace-baseline & !local-baseline-demo & !prod")
@ConditionalOnWebApplication(type = ConditionalOnWebApplication.Type.SERVLET)
@ConditionalOnProperty(name = {
    "pathway.initial.enabled", "assessment.baseline.workspace.enabled"
}, havingValue = "true")
public class RequirementPathwayConfiguration {
    @Bean InitialPathwayRepositories initialPathwayRepositories(BeanFactory beans) {
        return InitialPathwayRepositories.from(beans::getBean);
    }

    @Bean Receipts initialReceipts(InitialPathwayReceiptJpaRepository data) {
        return new JpaInitialReceipts(data);
    }

    @Bean Actors workspacePathwayActors(SubscriptionIdentity identity, SubscriptionWorkspaceStore workspaces) {
        return new WorkspacePathwayActors(identity, workspaces);
    }

    @Bean ReviewAssignments initialAssignments(Neo4jCypher graph, InitialPathwayRepositories data, Environment env,
        CertificateSubmissionJpaRepository certificates) {
        return new CatalogRoleReviewAssignments(graph, data, env.getProperty("pathway.initial.local-assignment.max-pathways",
            Integer.class, 1000), Set.of(), certificates, env.getProperty("assessment.rule.catalog-timeout-seconds",
            Integer.class, 5));
    }

    @Bean RulePathwayCatalog rulePathwayCatalog(Neo4jCypher graph, ModuleAuthoringPort modules, ObjectMapper json,
        Environment env) {
        return new RulePathwayCatalog(graph, modules, json, env.getProperty("assessment.rule.catalog-timeout-seconds",
            Integer.class, 5));
    }

    @Bean CertificateCatalogRepository certificateCatalogRepository(Neo4jCypher graph, ObjectMapper json, Environment env) {
        return new CertificateCatalogRepository(graph, json, env.getProperty("assessment.rule.catalog-timeout-seconds",
            Integer.class, 5));
    }

    @Bean CertificateCatalogService certificateCatalogService(Actors actors, CertificateCatalogRepository catalog) {
        return new CertificateCatalogService(actors, catalog);
    }

    @Bean CertificateAuthoringStore certificateAuthoringStore(JdbcTemplate jdbc, ObjectMapper json) {
        return new CertificateAuthoringStore(jdbc, json);
    }

    @Bean CertificateAuthoringService certificateAuthoringService(QuestionBankPorts.Actors actors, QuestionBankPorts.Catalog people,
        CertificateCatalogRepository catalog, CertificateAuthoringStore store, LearningNotificationJpaRepository notices,
        ReviewSubmissionNotifications submissions, @Qualifier(TransactionManagers.JPA) PlatformTransactionManager manager) {
        return new CertificateAuthoringService(actors, people, catalog, store, notices, new TransactionTemplate(manager),
            submissions);
    }

    @Bean(name = "certificatePublicationScheduler", destroyMethod = "shutdown")
    ThreadPoolTaskScheduler certificatePublicationScheduler() {
        var scheduler = new ThreadPoolTaskScheduler();
        scheduler.setPoolSize(1);
        scheduler.setThreadNamePrefix("certificate-publication-");
        return scheduler;
    }

    @Bean(destroyMethod = "close")
    AutoCloseable certificatePublicationWorker(CertificateAuthoringService service, @Qualifier("certificatePublicationScheduler") ThreadPoolTaskScheduler scheduler) {
        var future = scheduler.scheduleWithFixedDelay(() -> {
            try {
                long deadline = System.nanoTime() + TimeUnit.SECONDS.toNanos(5);
                for (int n = 0; n < 100 && System.nanoTime() < deadline; n++) {
                    if (!service.publishOne()) {
                        break;
                    }
                }
            } catch (RuntimeException e) {
                LoggerFactory.getLogger(CertificateAuthoringService.class).warn("Certificate projection requires retry ({})",
                    e.getClass().getSimpleName());
            }
        }, Duration.ofSeconds(10));
        return () -> future.cancel(false);
    }

    @Bean CertificateSubmissionService certificateSubmissionService(Actors actors, CurrentRoleSelectionStore selections,
        RequirementPathwayJpaRepository rules,
        RequirementPathwayRevisions revisions, RequirementPathwayAdmissionService admission, RequirementPathwayAccess access,
        RulePathwayCatalog catalog,
        CertificateSubmissionJpaRepository submissions, LearningContentPort content, LearningAssetPort files, Receipts receipts,
        ObjectMapper json) {
        return new CertificateSubmissionService(actors, selections, rules, revisions, admission, access, catalog,
            submissions, content, files, receipts, json);
    }

    @Bean CertificateReviewService certificateReviewService(Actors actors, ReviewAssignments assignments, CurrentRoleSelectionStore selections,
        CertificateSubmissionJpaRepository submissions, CertificateSubmissionService views, RequirementPathwayJpaRepository rules,
        RequirementPathwayRevisions revisions,
        LearningContentPort content, LearningAssetPort files, Receipts receipts, OutboxEventJpaRepository outbox,
        RuleAssessmentAttemptJpaRepository clock, RuleAssessmentOutcomeJpaRepository effects, AuditEventJpaRepository audit,
        RequirementPathwayPlanningService planning, RequirementPathwayReviewService review) {
        return new CertificateReviewService(actors, assignments, selections, submissions, views, rules, revisions,
            content, files, receipts, outbox, clock, effects, audit).recalculateWith(planning, review);
    }

    @Bean PathwayNotifications pathwayNotifications(LearningNotificationJpaRepository notifications, Neo4jCypher graph) {
        return new PathwayNotifications(notifications, graph);
    }

    @Bean BypassedGapService bypassedGapService(Actors actors, RequirementPathwayJpaRepository rules, RequirementPathwayRevisions revisions,
        RequirementPathwayAdmissionService admission, RulePathwayCatalog catalog, PathwayNotifications notifications) {
        return new BypassedGapService(actors, rules, revisions, admission, catalog, notifications);
    }

    @Bean RequirementPathwayRevisions requirementPathwayRevisions(InitialPathwayRepositories data, RequirementPathwayJpaRepository rules,
        RuleAssessmentAttemptJpaRepository clock, ObjectMapper json, PathwayNotifications notifications) {
        return new RequirementPathwayRevisions(data, rules, clock, json, notifications);
    }

    @Bean RequirementPathwayAdmissionService requirementPathwayAdmission(Actors actors, RoleBaselineFlow.Catalog roles,
        CurrentRoleSelectionStore selections,
        RulePathwayCatalog catalog, RequirementPathwayJpaRepository rules, InitialPathwayRepositories data, PathwayRequirementSnapshotJpaRepository snapshots,
        RuleAssessmentAttemptJpaRepository attempts, RuleAssessmentOutcomeJpaRepository groups, Receipts receipts,
        RequirementPathwayRevisions revisions, ObjectMapper json, RuleAssessmentContextJpaRepository history) {
        return new RequirementPathwayAdmissionService(actors, roles, selections, catalog, rules, data, snapshots,
            attempts, groups, receipts, revisions, json).history(history);
    }

    @Bean RequirementPathwayGenerationService requirementPathwayGeneration(InitialPathwayRepositories data, RequirementPathwayJpaRepository rules,
        RequirementPathwayAdmissionService admission, RequirementPathwayRevisions revisions, CurrentRoleSelectionStore selections,
        RuleAssessmentAttemptJpaRepository clock,
        @Qualifier(TransactionManagers.JPA) PlatformTransactionManager manager, Environment env) {
        var settings = new RequirementPathwayGenerationService.Settings(Duration.ofMillis(Long.parseLong(InitialPathwayComponents.required(env,
            "worker.lease-ms"))),
            InitialPathwayComponents.integer(env, "worker.max-attempts"), Duration.ofMillis(Long.parseLong(InitialPathwayComponents.required(env,
            "worker.minimum-backoff-ms"))));
        return new RequirementPathwayGenerationService(data, rules, admission, revisions, selections, clock, new TransactionTemplate(manager),
            settings);
    }

    @Bean RequirementPathwayValidationService requirementPathwayValidation(RequirementPathwayAdmissionService admission,
        RequirementPathwayRevisions revisions,
        RequirementPathwayJpaRepository rules, RulePathwayCatalog catalog) {
        return new RequirementPathwayValidationService(admission, revisions, rules, catalog);
    }

    @Bean RequirementPathwayPlanningService requirementPathwayPlanning(RulePathwayCatalog catalog, RequirementPathwayJpaRepository rules,
        RequirementPathwayAdmissionService admission, RequirementPathwayRevisions revisions, ObjectMapper json, RuleAssessmentContextJpaRepository history) {
        return new RequirementPathwayPlanningService(catalog, rules, admission, revisions, json).history(history);
    }

    @Bean RequirementPathwayReviewService requirementPathwayReview(Actors actors, ReviewAssignments assignments, CurrentRoleSelectionStore selections,
        RequirementPathwayJpaRepository rules, InitialPathwayRepositories data, RequirementPathwayAdmissionService admission,
        RequirementPathwayRevisions revisions,
        RequirementPathwayValidationService validation, RulePathwayCatalog catalog, Receipts receipts, RuleAssessmentAttemptJpaRepository clock,
        RequirementPathwayPlanningService planning) {
        return new RequirementPathwayReviewService(actors, assignments, selections, rules, data, admission, revisions,
            validation, catalog, receipts, clock, planning);
    }

    @Bean RequirementPathwayAccess requirementPathwayAccess(Actors actors, CurrentRoleSelectionStore selections, RequirementPathwayJpaRepository rules,
        RequirementPathwayRevisions revisions, RequirementPathwayAdmissionService admission, ReviewAssignments assignments,
        InitialPathwayRepositories data,
        RulePathwayCatalog catalog, ModuleAuthoringPort modules, ObjectMapper json, RuleAssessmentContextJpaRepository assessmentEvidence) {
        return new RequirementPathwayAccess(actors, selections, rules, revisions, admission, assignments, data, catalog,
            modules, json).assessmentEvidence(assessmentEvidence);
    }

    @Bean RequirementPathwayView requirementPathwayView(Actors actors, RequirementPathwayJpaRepository rules, RequirementPathwayRevisions revisions,
        RequirementPathwayAdmissionService admission, RequirementPathwayAccess access) {
        return new RequirementPathwayView(actors, rules, revisions, admission, access);
    }

    /** FR-04.07: the trusted, entitled L&D Manager session supplies the only organization the report may read. */
    @Bean EmployeeDevelopmentReportService.Managers developmentReportManagers(SubscriptionIdentity identity, SubscriptionWorkspaceStore workspaces) {
        return () -> {
            try {
                var trusted = identity.current().actor();
                if (trusted.organizationId() == null || trusted.roles().size() != 1 || !trusted.roles().contains(SubscriptionAccessPolicy.Role.LD_MANAGER)) {
                    throw new InitialPathwayFailure(403, "FORBIDDEN");
                }
                workspaces.require(trusted, trusted.organizationId(), SubscriptionAccessPolicy.Action.WORKSPACE, Clock.systemUTC().instant());
                return trusted.organizationId();
            } catch (SubscriptionFailure invalid) {
                throw new InitialPathwayFailure(invalid.code() == SubscriptionFailure.Code.UNAUTHENTICATED ? 401 : 403,
                    "UNAUTHORIZED_WORKSPACE");
            } catch (RegistrationFailure invalid) {
                throw new InitialPathwayFailure(invalid.code() == RegistrationFailure.Code.UNAUTHENTICATED ? 401 : 403,
                    "UNAUTHORIZED_WORKSPACE");
            }
        };
    }

    @Bean EmployeeDevelopmentReportService employeeDevelopmentReportService(EmployeeDevelopmentReportService.Managers managers,
        SubscriptionWorkspaceStore workspaces,
        CurrentRoleSelectionStore selections, DevelopmentReportJpaRepository reports, RequirementPathwayView view,
        RequirementPathwayAdmissionService admission, org.springframework.beans.factory.ObjectProvider<com.adaptlearngraph.services.ManageCompetencyUseCase> competencies) {
        EmployeeDevelopmentReportService.CompetencyCatalog catalog = organization -> {
            var useCase = competencies.getIfAvailable();
            if (useCase == null) return java.util.List.of();
            return useCase.listCompetencies(organization.toString(), null).stream()
                .map(record -> new EmployeeDevelopmentReportService.CompetencyGroup(record.id(), record.name(),
                    record.memberSkills() == null ? java.util.List.<String>of() : record.memberSkills().stream().map(skill -> skill.id()).toList()))
                .toList();
        };
        return new EmployeeDevelopmentReportService(managers, workspaces, selections, reports, view, admission, catalog);
    }

    @Bean RequirementPathwayRecalculationService requirementPathwayRecalculation(RequirementPathwayJpaRepository rules,
        RequirementPathwayRevisions revisions,
        RequirementPathwayPlanningService planning, RequirementPathwayReviewService review, ObjectMapper json) {
        return new RequirementPathwayRecalculationService(rules, revisions, planning, review, json);
    }

    @Bean RequirementPathwayRefreshService requirementPathwayRefresh(RequirementPathwayRefreshJpaRepository jobs,
        RequirementPathwayJpaRepository rules,
        RequirementPathwayRevisions revisions, RequirementPathwayPlanningService planning, RequirementPathwayReviewService review,
        CurrentRoleSelectionStore selections,
        OutboxEventJpaRepository outbox, RuleAssessmentAttemptJpaRepository clock, @Qualifier(TransactionManagers.JPA) PlatformTransactionManager manager,
        BypassedGapService gaps) {
        return new RequirementPathwayRefreshService(jobs, rules, revisions, planning, review, selections, outbox,
            clock, new TransactionTemplate(manager)).watchBypassedGaps(gaps);
    }

    @Bean(name = "requirementPathwayScheduler", destroyMethod = "shutdown")
    @ConditionalOnProperty(name = "pathway.initial.worker.enabled", havingValue = "true")
    ThreadPoolTaskScheduler requirementPathwayScheduler() {
        var scheduler = new ThreadPoolTaskScheduler();
        scheduler.setPoolSize(1);
        scheduler.setThreadNamePrefix("requirement-pathway-");
        return scheduler;
    }

    @Bean(destroyMethod = "close")
    @ConditionalOnProperty(name = "pathway.initial.worker.enabled", havingValue = "true")
    AutoCloseable requirementPathwayLoop(RequirementPathwayGenerationService generation, RequirementPathwayRefreshService refresh,
        @Qualifier("requirementPathwayScheduler") ThreadPoolTaskScheduler scheduler, Environment env) {
        var interval = Duration.ofMillis(Long.parseLong(InitialPathwayComponents.required(env, "worker.poll-interval-ms")));
        if (interval.isZero() || interval.isNegative()) {
            throw new IllegalArgumentException("Positive dispatch interval required");
        }
        var logger = LoggerFactory.getLogger(RequirementPathwayConfiguration.class);
        var future = scheduler.scheduleWithFixedDelay(() -> {
            try {
                generation.runOne();
            } catch (RuntimeException failure) {
                logger.warn("Requirement dispatch needs recovery ({})", failure.getClass().getSimpleName());
            }
            try {
                refresh.runBatch();
            } catch (RuntimeException failure) {
                logger.warn("Requirement refresh discovery needs recovery ({})", failure.getClass().getSimpleName());
            }
        }, interval);
        return () -> future.cancel(false);
    }
}
