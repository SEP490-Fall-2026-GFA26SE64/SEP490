package com.adaptlearngraph.config;

import com.adaptlearngraph.constants.TransactionManagers;
import com.adaptlearngraph.repository.*;
import com.adaptlearngraph.services.*;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.time.Duration;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.scheduling.concurrent.ThreadPoolTaskScheduler;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

@Configuration(proxyBeanMethods=false)
@Profile("local & workspace-baseline & !prod & !local-baseline-demo")
@ConditionalOnProperty(name="assessment.baseline.workspace.enabled",havingValue="true")
public class PathwayCompletionConfiguration {
    @Bean @Primary PathwayCompletionIdentity pathwayCompletionIdentity(@Qualifier("subscriptionIdentity") SubscriptionIdentity web,
            OrganizationMembershipJpaRepository members,OrganizationMembershipRoleJpaRepository roles,SubscriptionWorkspaceStore workspaces) {
        return new PathwayCompletionIdentity(web,members,roles,workspaces);
    }
    @Bean PathwayCompletionJobStore pathwayCompletionJobStore(JdbcTemplate db,ObjectMapper json,
            @Qualifier(TransactionManagers.JPA) PlatformTransactionManager manager) {
        return new PathwayCompletionJobStore(db,new TransactionTemplate(manager),json);
    }
    @Bean PathwayCompletionJobs pathwayCompletionJobs(PathwayCompletionService completion,PathwayCompletionIdentity identity,PathwayCompletionJobStore store) {
        return new PathwayCompletionJobs(completion,identity,store);
    }
    @Bean(destroyMethod="shutdown") ThreadPoolTaskScheduler pathwayCompletionScheduler() {
        var scheduler=new ThreadPoolTaskScheduler();scheduler.setPoolSize(1);scheduler.setThreadNamePrefix("demo-pathway-");return scheduler;
    }
    @Bean org.springframework.beans.factory.SmartInitializingSingleton pathwayCompletionTasks(PathwayCompletionJobs jobs,
            @Qualifier("pathwayCompletionScheduler") ThreadPoolTaskScheduler scheduler) {
        return ()->scheduler.scheduleWithFixedDelay(jobs::processNext,Duration.ofSeconds(1));
    }
}
