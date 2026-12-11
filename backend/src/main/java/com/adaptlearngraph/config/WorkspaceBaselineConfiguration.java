package com.adaptlearngraph.config;

import com.adaptlearngraph.config.MainDevelopmentBankSeed;
import com.adaptlearngraph.config.SoftwareDevelopmentSeed;
import com.adaptlearngraph.constants.TransactionManagers;
import com.adaptlearngraph.entities.RuleAssessmentAttemptEntity;
import com.adaptlearngraph.entities.domain.SubscriptionAccessPolicy;
import com.adaptlearngraph.exception.AssessmentFailure;
import com.adaptlearngraph.exception.InitialPathwayFailure;
import com.adaptlearngraph.exception.RegistrationFailure;
import com.adaptlearngraph.exception.SubscriptionFailure;
import com.adaptlearngraph.repository.AdaptiveBlueprintActorPort;
import com.adaptlearngraph.repository.AssessmentItemKnowledgeMappingJpaRepository;
import com.adaptlearngraph.repository.AssessmentPolicyCatalog;
import com.adaptlearngraph.repository.AssessmentRulePolicyJpaRepository;
import com.adaptlearngraph.repository.AuditEventJpaRepository;
import com.adaptlearngraph.repository.AuthoredCatalogPort;
import com.adaptlearngraph.repository.CurrentRoleCatalog;
import com.adaptlearngraph.repository.CurrentRoleKnowledgeCatalog;
import com.adaptlearngraph.repository.CurrentRoleSelectionStore;
import com.adaptlearngraph.repository.IndependentSkillAdmission;
import com.adaptlearngraph.repository.JpaEmployeeCareerPlacements;
import com.adaptlearngraph.repository.JpaKnowledgeJourneyReader;
import com.adaptlearngraph.repository.KnowledgeJourneyJpaRepository;
import com.adaptlearngraph.repository.LearningContentPort;
import com.adaptlearngraph.repository.ModuleAuthoringPort;
import com.adaptlearngraph.repository.Neo4jAssessmentPolicyCatalog;
import com.adaptlearngraph.repository.Neo4jAuthoredCatalog;
import com.adaptlearngraph.repository.Neo4jCypher;
import com.adaptlearngraph.repository.Neo4jWorkspaceBaselineJobPositions;
import com.adaptlearngraph.repository.OrganizationMembershipJpaRepository;
import com.adaptlearngraph.repository.OutboxEventJpaRepository;
import com.adaptlearngraph.repository.PostgresAdvisoryLocks;
import com.adaptlearngraph.repository.ProcessingJobJpaRepository;
import com.adaptlearngraph.repository.RoleSelectionRepositories;
import com.adaptlearngraph.repository.RuleAssessmentAttemptJpaRepository;
import com.adaptlearngraph.repository.RuleAssessmentContextJpaRepository;
import com.adaptlearngraph.repository.RuleAssessmentOutcomeJpaRepository;
import com.adaptlearngraph.repository.RuleBaselineProgress;
import com.adaptlearngraph.repository.RuleKnowledgeProfileJpaRepository;
import com.adaptlearngraph.repository.ScopedAssessmentPolicyJpaRepository;
import com.adaptlearngraph.repository.SubscriptionIdentity;
import com.adaptlearngraph.repository.SubscriptionWorkspaceStore;
import com.adaptlearngraph.repository.WorkspaceBaselineJobPositionPort;
import com.adaptlearngraph.repository.WorkspaceBaselineResourceJpaRepository;
import com.adaptlearngraph.repository.WorkspaceBaselineResources;
import com.adaptlearngraph.services.KnowledgeJourneyService;
import com.adaptlearngraph.services.RequirementPathwayAccess;
import com.adaptlearngraph.services.RequirementPathwayRecalculationService;
import com.adaptlearngraph.services.RoleBaselineFlow;
import com.adaptlearngraph.services.RuleAssessmentAttemptService;
import com.adaptlearngraph.services.RuleAssessmentDemoService;
import com.adaptlearngraph.services.RuleAssessmentOutcomeService;
import com.adaptlearngraph.services.RuleKnowledgeProfileService;
import com.adaptlearngraph.services.ScopedAssessmentPolicyService;
import com.adaptlearngraph.services.SharedSkillAssessmentService;
import com.adaptlearngraph.services.WorkspaceBaselineCatalogUseCase;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.time.Clock;
import java.time.Duration;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import org.springframework.beans.factory.BeanFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.SmartInitializingSingleton;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.boot.autoconfigure.condition.ConditionalOnExpression;
import org.springframework.boot.autoconfigure.condition.ConditionalOnMissingBean;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.boot.autoconfigure.condition.ConditionalOnWebApplication;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Import;
import org.springframework.context.annotation.Profile;
import org.springframework.core.env.Environment;
import org.springframework.scheduling.concurrent.ThreadPoolTaskScheduler;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;
import static com.adaptlearngraph.constants.DevelopmentWorkspace. *;

@Configuration(proxyBeanMethods = false)
@Profile("workspace-baseline & local & !local-baseline-demo & !prod")
@ConditionalOnWebApplication(type = ConditionalOnWebApplication.Type.SERVLET)
@Import({PersistenceConfiguration.class, ModelMapperConfiguration.class})
public class WorkspaceBaselineConfiguration {
    @Bean RoleBaselineFlow.Identity workspaceRuleIdentity(SubscriptionIdentity identity, SubscriptionWorkspaceStore workspaces) {
        return () -> {
            try {
                var current = actor(identity, workspaces, SubscriptionAccessPolicy.Role.EMPLOYEE);
                return new RoleBaselineFlow.Actor(current.organizationId(), current.accountId());
            } catch (SubscriptionFailure denied) {
                boolean missing = denied.code() == SubscriptionFailure.Code.UNAUTHENTICATED;
                throw new RoleBaselineFlow.Failure(missing ? 401 : 403, missing ? "UNAUTHENTICATED" : "FORBIDDEN");
            } catch (RegistrationFailure denied) {
                boolean missing = denied.code() == RegistrationFailure.Code.UNAUTHENTICATED;
                throw new RoleBaselineFlow.Failure(missing ? 401 : 403, missing ? "UNAUTHENTICATED" : "FORBIDDEN");
            }
        };
    }

    @Bean RuleAssessmentAttemptService.Contexts workspaceKnowledgeContexts(
        CurrentRoleSelectionStore selections, RoleBaselineFlow.Catalog roles, Neo4jCypher graph,
        RuleAssessmentContextJpaRepository evidence, ObjectMapper json, Environment environment,
        ObjectProvider<RequirementPathwayAccess> pathways,
        ModuleAuthoringPort modules, LearningContentPort learning, IndependentSkillAdmission admission) {
        return new CurrentRoleKnowledgeCatalog(selections, roles, graph, evidence, json,
            environment.getProperty("assessment.rule.max-groups", Integer.class, 1000), step -> {
            try {
                pathways.getObject().requireAssessment(step);
            } catch (InitialPathwayFailure denied) {
                throw new AssessmentFailure(denied.status(), denied.code());
            }
        }).independent(modules, learning, admission).scopeGuard(scope -> {
            try {
                pathways.getObject().requireKnowledge(scope.skillId(), scope.knowledgeLevel(), scope.skillVersion());
            } catch (InitialPathwayFailure denied) {
                throw new AssessmentFailure(denied.status(), denied.code());
            }
        });
    }

    @Bean RuleAssessmentAttemptService workspaceRuleAttempts(
        RoleBaselineFlow.Identity identity, CurrentRoleSelectionStore selections,
        RuleAssessmentAttemptService.Contexts contexts,
        RuleAssessmentAttemptJpaRepository attempts,
        AssessmentRulePolicyJpaRepository policies,
        ScopedAssessmentPolicyJpaRepository scopedPolicies, AssessmentPolicyCatalog policyCatalog,
        AssessmentItemKnowledgeMappingJpaRepository bank,
        OutboxEventJpaRepository outbox, PostgresAdvisoryLocks locks,
        ProcessingJobJpaRepository jobs,
        @Qualifier(TransactionManagers.JPA) PlatformTransactionManager manager,
        ObjectMapper json, Environment environment, AuditEventJpaRepository audit,
        SharedSkillAssessmentService sharedSkills) {
        return new RuleAssessmentAttemptService(identity, selections, contexts, attempts, policies, scopedPolicies,
            policyCatalog, bank, outbox, jobs, locks,
            new TransactionTemplate(manager), json, environment.getProperty("assessment.rule.max-paper-items", Integer.class,
            1000), audit).sharedSkills(sharedSkills);
    }

    @Bean RuleAssessmentDemoService workspaceRuleDemo(
        RuleAssessmentAttemptService attempts,
        OrganizationMembershipJpaRepository members) {
        return new RuleAssessmentDemoService(attempts, members);
    }

    @Bean RuleAssessmentOutcomeService workspaceRuleOutcomes(
        RuleAssessmentOutcomeJpaRepository effects, RuleAssessmentAttemptJpaRepository attempts,
        CurrentRoleSelectionStore selections, OutboxEventJpaRepository outbox,
        @Qualifier(TransactionManagers.JPA) PlatformTransactionManager manager, ObjectMapper json,
        ObjectProvider<RequirementPathwayRecalculationService> pathways,
        AuditEventJpaRepository audit) {
        return new RuleAssessmentOutcomeService(effects, attempts, selections, outbox, new TransactionTemplate(manager),
            json, new RuleAssessmentOutcomeService.PathwayEffects() {
            @Override public void apply(RuleAssessmentAttemptEntity attempt, UUID event, List<RuleAssessmentOutcomeJpaRepository.GroupRow> groups) {
                if ("SKILL_ASSESSMENT".equals(attempt.getPurpose())) {
                    pathways.getObject().assessed(attempt, event, groups);
                }
            }
            @Override public Optional<RuleAssessmentOutcomeService.PathwayBefore> before(RuleAssessmentAttemptEntity attempt) {
                return "SKILL_ASSESSMENT".equals(attempt.getPurpose()) ? pathways.getObject().before(attempt) : Optional.empty();
            }
            @Override public void notify(RuleAssessmentAttemptEntity attempt, UUID event, Optional<RuleAssessmentOutcomeService.PathwayBefore> before) {
                if ("SKILL_ASSESSMENT".equals(attempt.getPurpose())) {
                    pathways.getObject().notify(attempt, event, before);
                }
            }
        }, audit);
    }

    @Bean RuleKnowledgeProfileService workspaceKnowledgeProfile(RoleBaselineFlow.Identity identity,
        RuleKnowledgeProfileJpaRepository data, ObjectMapper json) {
        return new RuleKnowledgeProfileService(identity, data, json);
    }

    @Bean KnowledgeJourneyService workspaceKnowledgeJourney(RoleBaselineFlow.Identity identity,
        CurrentRoleSelectionStore selections,
        KnowledgeJourneyJpaRepository data, Neo4jCypher graph, ObjectMapper json) {
        return new KnowledgeJourneyService(identity, selections,
            new JpaKnowledgeJourneyReader(data, graph), json);
    }

    @Bean AssessmentPolicyCatalog assessmentPolicyCatalog(Neo4jCypher graph, ObjectMapper json, OrganizationMembershipJpaRepository memberships) {
        return new Neo4jAssessmentPolicyCatalog(graph, json, memberships);
    }

    @Bean ScopedAssessmentPolicyService assessmentRulePolicyService(
        SubscriptionIdentity identity, SubscriptionWorkspaceStore memberships, AssessmentPolicyCatalog catalog,
        ScopedAssessmentPolicyJpaRepository scopes, AssessmentRulePolicyJpaRepository policies,
        AssessmentItemKnowledgeMappingJpaRepository bank, PostgresAdvisoryLocks locks, ObjectMapper json, Environment environment,
        @Qualifier(TransactionManagers.JPA) PlatformTransactionManager manager) {
        return new ScopedAssessmentPolicyService(identity, memberships, catalog, scopes, policies, bank, locks, new TransactionTemplate(manager),
            json,
            environment.getProperty("assessment.rule.max-paper-items", Integer.class, 1000));
    }

    @Bean SharedSkillAssessmentService sharedSkillAssessmentService(
        SubscriptionIdentity identity, SubscriptionWorkspaceStore memberships, AssessmentPolicyCatalog catalog,
        ScopedAssessmentPolicyJpaRepository scopes, AssessmentRulePolicyJpaRepository policies,
        AssessmentItemKnowledgeMappingJpaRepository bank, PostgresAdvisoryLocks locks, ObjectMapper json, Environment environment,
        @Qualifier(TransactionManagers.JPA) PlatformTransactionManager manager) {
        return new SharedSkillAssessmentService(identity, memberships, catalog, scopes, policies, bank, locks, new TransactionTemplate(manager),
            json, environment.getProperty("assessment.rule.max-paper-items", Integer.class, 1000));
    }

    @Bean WorkspaceCatalogFixture workspaceCatalogFixture(Environment environment, ObjectMapper json) {
        return WorkspaceCatalogFixture.load(environment, json);
    }

    @Bean WorkspaceBaselineJobPositionPort workspaceBaselineJobPositions(Neo4jCypher graph, Environment environment) {
        return new Neo4jWorkspaceBaselineJobPositions(graph, environment.getProperty("assessment.baseline.workspace.catalog.max-jobPositions",
            Integer.class, 1000));
    }

    @Bean WorkspaceBaselineResources workspaceBaselineResources(WorkspaceBaselineResourceJpaRepository bindings, WorkspaceBaselineJobPositionPort jobPositions) {
        return new WorkspaceBaselineResources(bindings, jobPositions);
    }

    @Bean @ConditionalOnMissingBean(AuthoredCatalogPort.class)
    AuthoredCatalogPort workspaceAuthoredCatalog(Neo4jCypher graph, ObjectMapper json, Environment environment) {
        return Neo4jAuthoredCatalog.configured(graph, json, environment);
    }

    private static SubscriptionAccessPolicy.Actor actor(
        SubscriptionIdentity identity,
        SubscriptionWorkspaceStore workspaces,
        SubscriptionAccessPolicy.Role role
    ) {
        var actor = identity.current().actor();
        if (actor.organizationId() == null || !actor.roles().contains(role)) {
            throw new SubscriptionFailure(SubscriptionFailure.Code.FORBIDDEN, "This baseline operation is not permitted for your role.");
        }
        workspaces.require(actor, actor.organizationId(), SubscriptionAccessPolicy.Action.WORKSPACE, Clock.systemUTC().instant());
        return actor;
    }

    @Bean AdaptiveBlueprintActorPort workspaceBlueprintActor(SubscriptionIdentity identity,
        SubscriptionWorkspaceStore workspaces, WorkspaceBaselineResources resources) {
        return new AdaptiveBlueprintActorPort() {
            public Optional<Actor> currentActor() {
                var principal = actor(identity, workspaces, SubscriptionAccessPolicy.Role.LD_MANAGER);
                return Optional.of(new Actor(principal.accountId(), principal.organizationId(), true, Set.of("LD_MANAGER")));
            }
            public Set<String> authorizedJobPositions(Actor value) {
                var current = currentActor().orElseThrow();
                if (!current.equals(value)) {
                    return Set.of();
                }
                return resources.configurableJobPositions(value.organizationId());
            }
        };
    }

    @Bean WorkspaceBaselineCatalogUseCase workspaceBaselineDiscovery(AdaptiveBlueprintActorPort identity, WorkspaceBaselineResources resources) {
        return () -> resources.configurable(identity.currentActor().orElseThrow().organizationId()).stream()
            .map(binding -> new WorkspaceBaselineCatalogUseCase.JobPosition(binding.jobPositionId(), binding.name())).toList();
    }

    @Bean CurrentRoleSelectionStore workspaceRoleSelections(BeanFactory beans,
        PostgresAdvisoryLocks locks, ObjectMapper json, PlatformTransactionManager transactions,
        OrganizationMembershipJpaRepository memberships) {
        return new CurrentRoleSelectionStore(RoleSelectionRepositories.from(beans::getBean, locks), json,
            new TransactionTemplate(transactions), new JpaEmployeeCareerPlacements(memberships));
    }

    @Bean RoleBaselineFlow.Catalog workspaceRoleCatalog(Neo4jCypher graph, ObjectMapper json, WorkspaceBaselineResources resources,
        Environment environment, WorkspaceCatalogFixture fixture,
        AuthoredCatalogPort authored) {
        return organization -> {
            var jobPositions = resources.configurableJobPositions(organization);
            if (jobPositions.isEmpty()) {
                return List.of();
            }
            boolean development = enabled(environment)
                || (ORGANIZATION.equals(organization) && Set.of(JOB_POSITION, SoftwareDevelopmentSeed.JOB_POSITION).containsAll(jobPositions)
                    || MainDevelopmentBankSeed.ORGANIZATION.equals(organization));
            var roles = new CurrentRoleCatalog(graph, json, organization, jobPositions, development || fixture.covers(organization,
                jobPositions), authored).roles(organization);
            if (fixture.covers(organization, jobPositions) && roles.stream().anyMatch(role -> !fixture.matches(organization,
                role.jobPositionId(), role.fingerprint()))) {
                throw new IllegalStateException("Workspace fixture catalog changed");
            }
            return roles;
        };
    }

    @Bean RoleBaselineFlow workspaceRoleFlow(RoleBaselineFlow.Identity identity, RoleBaselineFlow.Catalog catalog,
        CurrentRoleSelectionStore store, RuleAssessmentAttemptService.Contexts contexts,
        RuleAssessmentAttemptJpaRepository attempts,
        ScopedAssessmentPolicyJpaRepository policies, RuleAssessmentOutcomeJpaRepository groups, ObjectMapper json) {
        return new RoleBaselineFlow(identity, catalog, store, new RuleBaselineProgress(store, contexts, attempts,
            policies, groups, json));
    }

    @Bean(destroyMethod = "shutdown")
    @ConditionalOnProperty(name = "assessment.baseline.workspace.enabled", havingValue = "true")
    ThreadPoolTaskScheduler workspaceBaselineScheduler() {
        var scheduler = new ThreadPoolTaskScheduler();
        scheduler.setPoolSize(1);
        scheduler.setThreadNamePrefix("workspace-baseline-deadline-");
        return scheduler;
    }

    @Bean @ConditionalOnExpression("${assessment.baseline.workspace.enabled:false} && ${workspace.runtime.background-workers-enabled:true}")
    SmartInitializingSingleton workspaceBaselineDeadlines(RuleAssessmentAttemptService attempts,
        RuleAssessmentOutcomeService outcomes,
        ThreadPoolTaskScheduler workspaceBaselineScheduler) {
        return () -> workspaceBaselineScheduler.scheduleWithFixedDelay(() -> {
            attempts.expireDue();
            outcomes.runBatch();
        }, Duration.ofSeconds(5));
    }
}
