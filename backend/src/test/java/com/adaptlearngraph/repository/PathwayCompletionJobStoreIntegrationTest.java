package com.adaptlearngraph.repository;

import static org.assertj.core.api.Assertions.*;
import com.adaptlearngraph.entities.domain.SubscriptionAccessPolicy;
import com.adaptlearngraph.services.PathwayCompletionService.Progress;
import com.adaptlearngraph.support.JpaTestContext;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.*;
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicBoolean;
import org.flywaydb.core.Flyway;
import org.junit.jupiter.api.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.support.TransactionTemplate;
import org.testcontainers.containers.PostgreSQLContainer;

/** Disposable PostgreSQL: real schema, advisory locks, row leases, rollback and owner-isolated recovery. */
class PathwayCompletionJobStoreIntegrationTest {
    static final PostgreSQLContainer<?> postgres=new PostgreSQLContainer<>("postgres:17.6-alpine");
    static JpaTestContext context;static JdbcTemplate db;static PathwayCompletionJobStore store;
    final UUID request=UUID.randomUUID();
    final SubscriptionIdentity.Context owner=new SubscriptionIdentity.Context(new SubscriptionAccessPolicy.Actor(UUID.randomUUID(),UUID.randomUUID(),true,true,Set.of(SubscriptionAccessPolicy.Role.EMPLOYEE),true,true),null);
    @BeforeAll static void start() {
        postgres.start();
        Flyway.configure().dataSource(postgres.getJdbcUrl(),postgres.getUsername(),postgres.getPassword()).locations("classpath:db/workspace-migration").load().migrate();
        context=JpaTestContext.start(postgres.getJdbcUrl(),postgres.getUsername(),postgres.getPassword());db=new JdbcTemplate(context.dataSource());
        store=new PathwayCompletionJobStore(db,new TransactionTemplate(context.transactionManager()),new ObjectMapper());
    }
    @AfterAll static void stop() {if(context!=null)context.close();postgres.stop();}
    @BeforeEach void isolateQueue() {db.update("DELETE FROM platform.processing_job WHERE handler='DEMO_PATHWAY_COMPLETION'");db.update("DELETE FROM platform.outbox_event WHERE event_type='DEMO_PATHWAY_COMPLETION'");}
    @Test void concurrentStartsShareOneDurableJobAndReadsNeverCrossOwners() throws Exception {
        try(var pool=Executors.newFixedThreadPool(2)) {
            var go=new CountDownLatch(1);
            Callable<Progress> start=()->{go.await();return store.start(owner,request,()->{});};
            var one=pool.submit(start);var two=pool.submit(start);go.countDown();
            assertThat(one.get(10,TimeUnit.SECONDS).phase()).isEqualTo("RUNNING");assertThat(two.get(10,TimeUnit.SECONDS).phase()).isEqualTo("RUNNING");
        }
        assertThat(db.queryForObject("SELECT count(*) FROM platform.processing_job WHERE handler='DEMO_PATHWAY_COMPLETION'",Integer.class)).isEqualTo(1);
        var other=new SubscriptionAccessPolicy.Actor(UUID.randomUUID(),owner.actor().organizationId(),true,true,Set.of(SubscriptionAccessPolicy.Role.EMPLOYEE),true,true);
        assertThat(store.status(other,request).phase()).isEqualTo("IDLE");
        var claimed=store.claim().orElseThrow();assertThat(claimed.identity().actor()).isEqualTo(owner.actor());assertThat(claimed.requestId()).isEqualTo(request);
        assertThat(store.claim()).isEmpty();
        store.advance(claimed,()->new Progress("COMPLETED",""));
        assertThat(store.status(owner.actor(),request).phase()).isEqualTo("COMPLETED");
        store.start(owner,request,()->{});
        assertThat(db.queryForObject("SELECT count(*) FROM platform.processing_job WHERE handler='DEMO_PATHWAY_COMPLETION'",Integer.class)).isEqualTo(1);
    }
    @Test void expiredLeaseIsRecoveredAndOldWorkerCannotWriteOrOverwriteNewStatus() {
        store.start(owner,request,()->{});var old=store.claim().orElseThrow();
        db.update("UPDATE platform.processing_job SET lease_expires_at=now()-interval '1 second' WHERE job_id=?",old.id());
        var current=store.claim().orElseThrow();assertThat(current.lease()).isNotEqualTo(old.lease());
        var executed=new AtomicBoolean();store.advance(old,()->{executed.set(true);return new Progress("COMPLETED","");});
        assertThat(executed).isFalse();store.fail(old,"STALE_WORKER",false);
        assertThat(store.status(owner.actor(),request).phase()).isEqualTo("RUNNING");
        store.advance(current,()->new Progress("COMPLETED",""));
        assertThat(store.status(owner.actor(),request).phase()).isEqualTo("COMPLETED");
        assertThat(db.queryForObject("SELECT delivered_at IS NOT NULL FROM platform.outbox_event WHERE aggregate_id=?",Boolean.class,request)).isTrue();
    }
    @Test void failedTickRollsBackAndFailureCanBeRetriedWithoutLosingTheJob() {
        store.start(owner,request,()->{});var job=store.claim().orElseThrow();
        assertThatThrownBy(()->store.advance(job,()->{
            db.update("UPDATE platform.processing_job SET attempts=99 WHERE job_id=?",job.id());throw new IllegalStateException("tick failed");
        })).hasMessage("tick failed");
        assertThat(db.queryForObject("SELECT attempts FROM platform.processing_job WHERE job_id=?",Integer.class,job.id())).isEqualTo(1);
        store.fail(job,"ASSESSMENT_CONTEXT_CHANGED",true);assertThat(store.status(owner.actor(),request).phase()).isEqualTo("RUNNING");
        db.update("UPDATE platform.processing_job SET next_retry_at=now() WHERE job_id=?",job.id());
        var next=store.claim().orElseThrow();assertThat(next.attempts()).isEqualTo(2);
        store.advance(next,()->new Progress("COMPLETING_MODULES","Module"));
        assertThat(db.queryForObject("SELECT attempts FROM platform.processing_job WHERE job_id=?",Integer.class,job.id())).isZero();
        db.update("UPDATE platform.processing_job SET next_retry_at=now() WHERE job_id=?",job.id());
        var last=store.claim().orElseThrow();store.fail(last,"CERTIFICATE_APPROVAL_REQUIRED",false);
        assertThat(store.status(owner.actor(),request)).isEqualTo(new Progress("FAILED","CERTIFICATE_APPROVAL_REQUIRED"));
        store.start(owner,request,()->{});assertThat(store.status(owner.actor(),request).phase()).isEqualTo("RUNNING");
    }
}
