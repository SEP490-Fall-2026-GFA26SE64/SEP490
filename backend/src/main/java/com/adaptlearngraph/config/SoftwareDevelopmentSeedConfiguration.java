package com.adaptlearngraph.config;

import com.adaptlearngraph.constants.DevelopmentWorkspace;
import com.adaptlearngraph.constants.TransactionManagers;
import com.adaptlearngraph.dtos.OfficialQuestionBankManifest;
import com.adaptlearngraph.repository.DevelopmentSeedRepositories;
import com.adaptlearngraph.repository.Neo4jCypher;
import com.adaptlearngraph.services.OfficialQuestionBankImporter;
import com.adaptlearngraph.utility.RegistrationCryptography;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Instant;
import java.util.HashSet;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;
import org.springframework.beans.factory.BeanFactory;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.ConfigurableApplicationContext;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Import;
import org.springframework.context.annotation.Profile;
import org.springframework.core.env.Environment;
import org.springframework.dao.EmptyResultDataAccessException;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;
import static com.adaptlearngraph.config.SoftwareDevelopmentSeed. *;
import static com.adaptlearngraph.dtos.OfficialQuestionBankManifest. *;

/** Shared insert-only SE inputs; never creates Blueprint, activation, attempt, mastery or approval. */
@Configuration(proxyBeanMethods = false)
@Profile("local & workspace-development & software-development-seed & !prod & !local-baseline-demo")
@ConditionalOnProperty(name = "workspace.development-fixtures.enabled", havingValue = "true")
@Import(PersistenceConfiguration.class)
public class SoftwareDevelopmentSeedConfiguration {
    @Bean ApplicationRunner softwareDevelopmentSeed(BeanFactory beans, Neo4jCypher catalogGraph, Environment env,
        ConfigurableApplicationContext context,
        @Qualifier(TransactionManagers.JPA)
        PlatformTransactionManager transactionManager) {
        return args -> {
            if (!DevelopmentWorkspace.enabled(env)) {
                throw new IllegalStateException("Development fixture gate required");
            }
            var graph = Files.readAllBytes(Path.of(env.getProperty("pathway.initial.catalog.seed-file", "/seed/ontology_seed.json")));
            LocalCatalogBootstrap catalog;
            try {
                catalog = LocalCatalogBootstrap.forExistingDevelopment(catalogGraph, graph);
            } catch (IllegalStateException drift) {
                if (drift.getMessage() != null && drift.getMessage().contains("Catalog drift")) {
                    catalog = LocalCatalogBootstrap.withSoftwareDevelopment(graph);
                } else {
                    throw drift;
                }
            }
            if (env.getProperty("workspace.development.rule-seed-only", Boolean.class, false)) {
                var repositories = DevelopmentSeedRepositories.from(beans::getBean);
                new TransactionTemplate(transactionManager).executeWithoutResult(tx -> {
                    repositories.locks().lock("WORKSPACE_SE");
                    provision(repositories, env.getRequiredProperty("workspace.development-fixtures.password"));
                });
                context.close();
                return;
            }
            if (!catalog.hasSoftwareDevelopment()) {
                System.out.println("SE bank ready; existing sealed graph retained. Three additional prerequisite edges remain pending approved catalog import.");
            }
            var manifest = MainDevelopmentBankSeed.project(bank(graph));
            var seeds = DevelopmentSeedRepositories.from(beans::getBean);
            var currentItems = seeds.technical().itemVersionIds(MainDevelopmentBankSeed.seId("bank"));
            var expectedItems = manifest.items().stream().map(OfficialQuestionBankManifest.Item::itemVersionId)
                .collect(Collectors.toSet());
            require(currentItems.isEmpty() || currentItems.size() == 360 && expectedItems.equals(new HashSet<>(currentItems)),
                "SE bank item inventory drift");
            var importer = new OfficialQuestionBankImporter(seeds.imports(), seeds.banks(), seeds.items(), seeds.locks(),
                transactionManager);
            importer.importManifest(manifest, new OfficialQuestionBankImporter.Owner(
                MainDevelopmentBankSeed.id("bank-owner"), MainDevelopmentBankSeed.ORGANIZATION, importer.targetUrl()),
                OfficialQuestionBankImporter.Mode.LOCAL_SEED);
            new TransactionTemplate(transactionManager).executeWithoutResult(tx -> {
                seeds.locks().lock("WORKSPACE_SE");
                provision(seeds, env.getRequiredProperty("workspace.development-fixtures.password"));
            });
            context.close();
        };
    }

    private static void provision(DevelopmentSeedRepositories repositories, String password) {
        require(password.length() >= 12, "Development password must contain at least twelve characters");
        var seeds = repositories.identities();
        var org = MainDevelopmentBankSeed.ORGANIZATION;
        var now = Instant.parse("2026-01-01T00:00:00Z");
        // Fixture UUID namespace is immutable even though the domain term is now Job Position.
        UUID department = MainDevelopmentBankSeed.seId("department"), reference = MainDevelopmentBankSeed.seId("reference"),
        jobPosition = MainDevelopmentBankSeed.seId("occupation");
        seeds.insertDepartmentIgnoringConflicts(department, org, "Development Software Engineering");
        seeds.insertJobPositionReferenceIgnoringConflicts(reference, jobPosition, org, department, "Software Developers");
        require(seeds.activeJobPositionReference(reference, jobPosition, org, department, "Software Developers", "Development Software Engineering"),
            "SE department/job-position drift");
        var account = MainDevelopmentBankSeed.id("employee-se");
        var membership = MainDevelopmentBankSeed.id("membership:employee-se");
        var crypto = new RegistrationCryptography("", "");
        seeds.insertAccountIgnoringConflicts(account, org, "employee-se@workspace.dev.invalid", "employee-se@workspace.dev.invalid",
            crypto.hashPassword(password));
        var existing = seeds.accountState(account).stream().findFirst()
            .orElseThrow(() -> new EmptyResultDataAccessException(1));
        require(org.equals(existing.organizationId()) && "employee-se@workspace.dev.invalid".equals(existing.identifier())
                && "employee-se@workspace.dev.invalid".equals(existing.normalizedIdentifier())
                && Boolean.TRUE.equals(existing.active()) && crypto.passwordMatches(password, existing.passwordHash()),
            "SE account/password drift");
        seeds.insertProfileIgnoringConflicts(account, "Development SE employee", now);
        seeds.insertEmployeeMembershipIgnoringConflicts(membership, account, org, department, reference, now);
        seeds.insertMembershipRoleIfAbsent(membership, "EMPLOYEE");
        require(seeds.activeEmployeeMembershipRoles(membership, account, org, department, reference).equals(List.of("EMPLOYEE")),
            "SE membership drift");
        repositories.resources().seedBankIfAbsent(org, reference, JOB_POSITION, MainDevelopmentBankSeed.seId("bank"));
    }
}
