package com.adaptlearngraph.services;

import com.adaptlearngraph.repository.*;
import java.util.Set;
import java.util.UUID;

/** HTTP starts/observes work; the server scheduler advances it independently of browser polling. */
public final class PathwayCompletionJobs {
    private static final org.slf4j.Logger log=org.slf4j.LoggerFactory.getLogger(PathwayCompletionJobs.class);
    private static final Set<String> RETRYABLE=Set.of("ASSESSMENT_CONTEXT_CHANGED","STALE_ATTEMPT_REVISION","RETAKE_CONTEXT_CHANGED","ATTEMPT_NOT_IN_PROGRESS");
    private final PathwayCompletionService completion;
    private final PathwayCompletionIdentity identity;
    private final PathwayCompletionJobStore store;
    public PathwayCompletionJobs(PathwayCompletionService completion,PathwayCompletionIdentity identity,PathwayCompletionJobStore store) {
        this.completion=completion;this.identity=identity;this.store=store;
    }
    public PathwayCompletionService.Progress start(UUID requestId) {
        var owner=authorized();
        return store.start(owner,requestId,()->{
            if(!owner.actor().equals(identity.current().actor()))throw new com.adaptlearngraph.exception.AssessmentFailure(403,"FORBIDDEN");
            completion.requirePathway(requestId);
        });
    }
    public PathwayCompletionService.Progress status(UUID requestId) {
        return store.status(authorized().actor(),requestId);
    }
    private SubscriptionIdentity.Context authorized() {
        var owner=identity.current();completion.authorize();
        if(!owner.actor().equals(identity.current().actor()))throw new com.adaptlearngraph.exception.AssessmentFailure(403,"FORBIDDEN");
        return owner;
    }
    public void processNext() {
        store.claim().ifPresent(job->{
            try {store.advance(job,()->identity.execute(job.identity(),()->completion.advance(job.requestId())));}
            catch(com.adaptlearngraph.exception.AssessmentFailure failure){fail(job,failure.code,RETRYABLE.contains(failure.code) || failure.status>=500);}
            catch(com.adaptlearngraph.exception.InitialPathwayFailure failure){fail(job,failure.code(),failure.status()>=500);}
            catch(RoleBaselineFlow.Failure failure){fail(job,failure.code,false);}
            catch(ModuleAuthoringService.Failure failure){fail(job,"MODULE_COMPLETION_UNAVAILABLE",failure.status()>=500);}
            catch(RuntimeException failure){log.warn("Completion job {} failed ({})",job.id(),failure.getClass().getSimpleName());fail(job,"COMPLETION_FAILED",true);}
        });
    }
    private void fail(PathwayCompletionJobStore.Job job,String code,boolean transientFailure) {
        store.fail(job,code,transientFailure && job.attempts()<5);
    }
}
