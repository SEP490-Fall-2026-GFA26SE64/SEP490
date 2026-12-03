package com.adaptlearngraph.repository;

import com.adaptlearngraph.entities.domain.SubscriptionAccessPolicy;
import com.adaptlearngraph.services.PathwayCompletionService.Progress;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.*;
import java.util.function.Supplier;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.support.TransactionTemplate;

/** Reuses the durable outbox queue. A tick holds the claimed row lock until its business writes commit. */
public final class PathwayCompletionJobStore {
    private static final String HANDLER="DEMO_PATHWAY_COMPLETION";
    public record Job(UUID id,UUID requestId,SubscriptionIdentity.Context identity,String lease,int attempts) {}
    private final JdbcTemplate db;
    private final TransactionTemplate tx;
    private final ObjectMapper json;
    public PathwayCompletionJobStore(JdbcTemplate db,TransactionTemplate tx,ObjectMapper json) {this.db=db;this.tx=tx;this.json=json;}
    public Progress status(SubscriptionAccessPolicy.Actor owner,UUID requestId) {
        return db.query("""
                SELECT j.status,j.failure_code FROM platform.processing_job j JOIN platform.outbox_event e USING(event_id)
                WHERE j.handler=? AND e.aggregate_id=? AND e.payload->>'organizationId'=? AND e.payload->>'accountId'=?
                ORDER BY e.source_revision DESC LIMIT 1
                """,(r,n)->new Progress(switch(r.getString(1)) {case "SUCCEEDED"->"COMPLETED";case "FAILED","BLOCKED"->"FAILED";default->"RUNNING";},
                        Objects.toString(r.getString(2),"")),HANDLER,requestId,owner.organizationId().toString(),owner.accountId().toString())
                .stream().findFirst().orElse(new Progress("IDLE",""));
    }
    public Progress start(SubscriptionIdentity.Context context,UUID requestId,Runnable authorize) {
        return tx.execute(transaction->{
            db.queryForObject("SELECT 1 FROM (SELECT pg_advisory_xact_lock(hashtextextended(?,0))) locked",Integer.class,HANDLER+":"+requestId);
            authorize.run();
            var actor=context.actor();var current=status(actor,requestId);
            if(Set.of("RUNNING","COMPLETED").contains(current.phase()))return current;
            var revision=db.queryForObject("SELECT coalesce(max(source_revision),0)+1 FROM platform.outbox_event WHERE event_type=? AND aggregate_id=?",Long.class,HANDLER,requestId);
            var event=UUID.randomUUID();var job=UUID.randomUUID();
            var payload=Map.of("organizationId",actor.organizationId().toString(),"accountId",actor.accountId().toString(),
                    "mfaVerified",actor.mfaVerified(),"mfaRequired",actor.mfaRequired());
            db.update("INSERT INTO platform.outbox_event(event_id,event_type,aggregate_id,source_revision,payload,correlation_id) VALUES (?,?,?,?,?::jsonb,?)",
                    event,HANDLER,requestId,revision,encode(payload),job);
            db.update("INSERT INTO platform.processing_job(job_id,event_id,handler) VALUES (?,?,?)",job,event,HANDLER);
            return new Progress("RUNNING","");
        });
    }
    public Optional<Job> claim() {
        return tx.execute(transaction->{
            var next=db.query("""
                    SELECT j.job_id,e.aggregate_id,e.payload::text,j.attempts FROM platform.processing_job j
                    JOIN platform.outbox_event e USING(event_id) WHERE j.handler=?
                      AND ((j.status IN ('PENDING','RETRY') AND j.next_retry_at<=now())
                        OR (j.status='RUNNING' AND j.lease_expires_at<=now()))
                    ORDER BY j.next_retry_at,j.created_at LIMIT 1 FOR UPDATE OF j SKIP LOCKED
                    """,(r,n)->job(r),HANDLER).stream().findFirst();
            next.ifPresent(job->db.update("UPDATE platform.processing_job SET status='RUNNING',lease_owner=?,lease_expires_at=now()+interval '5 minutes',attempts=attempts+1 WHERE job_id=?",job.lease(),job.id()));
            return next;
        });
    }
    public void advance(Job job,Supplier<Progress> work) {
        tx.executeWithoutResult(transaction->{
            // A stale lease must never execute business writes. SKIP LOCKED claimers cannot overlap this tick.
            var owned=db.queryForList("SELECT job_id FROM platform.processing_job WHERE job_id=? AND status='RUNNING' AND lease_owner=? AND lease_expires_at>now() FOR UPDATE",UUID.class,job.id(),job.lease());
            if(owned.isEmpty())return;
            var progress=work.get();boolean done="COMPLETED".equals(progress.phase());
            db.update("UPDATE platform.processing_job SET status=?,attempts=0,failure_code=NULL,lease_owner=NULL,lease_expires_at=NULL,next_retry_at=now()+interval '1 second' WHERE job_id=? AND lease_owner=?",
                    done?"SUCCEEDED":"PENDING",job.id(),job.lease());
            if(done)delivered(job);
        });
    }
    public void fail(Job job,String code,boolean retry) {
        tx.executeWithoutResult(transaction->{
            int changed=db.update("UPDATE platform.processing_job SET status=?,failure_code=?,lease_owner=NULL,lease_expires_at=NULL,next_retry_at=now()+interval '2 seconds' WHERE job_id=? AND status='RUNNING' AND lease_owner=?",
                    retry?"RETRY":"FAILED",code,job.id(),job.lease());
            if(changed==1 && !retry)delivered(job);
        });
    }
    private void delivered(Job job) {db.update("UPDATE platform.outbox_event SET delivered_at=now() WHERE event_id=(SELECT event_id FROM platform.processing_job WHERE job_id=?)",job.id());}
    private Job job(ResultSet r)throws SQLException {
        try {
            var payload=json.readTree(r.getString(3));
            var actor=new SubscriptionAccessPolicy.Actor(UUID.fromString(payload.path("accountId").asText()),UUID.fromString(payload.path("organizationId").asText()),
                    true,true,Set.of(SubscriptionAccessPolicy.Role.EMPLOYEE),payload.path("mfaVerified").asBoolean(),payload.path("mfaRequired").asBoolean());
            return new Job(r.getObject(1,UUID.class),r.getObject(2,UUID.class),new SubscriptionIdentity.Context(actor,null),UUID.randomUUID().toString(),r.getInt(4)+1);
        }catch(java.io.IOException invalid){throw new IllegalStateException("Invalid completion job",invalid);}
    }
    private String encode(Object value) {try{return json.writeValueAsString(value);}catch(java.io.IOException invalid){throw new IllegalStateException("Invalid completion job",invalid);}}
}
