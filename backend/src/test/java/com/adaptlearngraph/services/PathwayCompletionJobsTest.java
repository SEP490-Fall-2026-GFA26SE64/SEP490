package com.adaptlearngraph.services;

import static org.assertj.core.api.Assertions.*;
import static org.mockito.Mockito.*;
import com.adaptlearngraph.entities.domain.SubscriptionAccessPolicy;
import com.adaptlearngraph.repository.*;
import java.util.*;
import java.util.function.Supplier;
import org.junit.jupiter.api.*;

class PathwayCompletionJobsTest {
    final PathwayCompletionService completion=mock(PathwayCompletionService.class);
    final PathwayCompletionIdentity identity=mock(PathwayCompletionIdentity.class);
    final PathwayCompletionJobStore store=mock(PathwayCompletionJobStore.class);
    final UUID request=UUID.randomUUID();
    final SubscriptionIdentity.Context owner=new SubscriptionIdentity.Context(new SubscriptionAccessPolicy.Actor(UUID.randomUUID(),UUID.randomUUID(),true,true,Set.of(SubscriptionAccessPolicy.Role.EMPLOYEE),true,true),null);
    final PathwayCompletionJobs jobs=new PathwayCompletionJobs(completion,identity,store);
    PathwayCompletionJobStore.Job job(int failures) {return new PathwayCompletionJobStore.Job(UUID.randomUUID(),request,owner,"lease",failures);}
    void claim(PathwayCompletionJobStore.Job job) {
        when(store.claim()).thenReturn(Optional.of(job));
        doAnswer(call->{Supplier<PathwayCompletionService.Progress> tick=call.getArgument(1);tick.get();return null;}).when(store).advance(eq(job),any());
        when(identity.execute(eq(owner),any())).thenAnswer(call->{Supplier<PathwayCompletionService.Progress> tick=call.getArgument(1);return tick.get();});
    }
    @Test void startUsesTrustedOwnerAndDoesNotExecuteBrowserTicks() {
        when(identity.current()).thenReturn(owner);
        when(store.start(eq(owner),eq(request),any())).thenAnswer(call->{Runnable guard=call.getArgument(2);guard.run();return new PathwayCompletionService.Progress("RUNNING","");});
        assertThat(jobs.start(request).phase()).isEqualTo("RUNNING");
        verify(completion).authorize();verify(completion).requirePathway(request);verify(completion,never()).advance(any());
    }
    @Test void statusIsOwnerScopedReadOnlyAndRequiresAllowlist() {
        when(identity.current()).thenReturn(owner);when(store.status(owner.actor(),request)).thenReturn(new PathwayCompletionService.Progress("COMPLETED",""));
        assertThat(jobs.status(request).phase()).isEqualTo("COMPLETED");
        verify(store,never()).start(any(),any(),any());verify(completion,never()).advance(any());
        doThrow(new com.adaptlearngraph.exception.AssessmentFailure(403,"FORBIDDEN")).when(completion).authorize();
        assertThatThrownBy(()->jobs.start(request)).hasMessage("FORBIDDEN");
    }
    @Test void schedulerAdvancesPersistedWorkUnderRevalidatedEmployeeIdentity() {
        var job=job(1);claim(job);when(completion.advance(request)).thenReturn(new PathwayCompletionService.Progress("COMPLETING_MODULES","Module"));
        jobs.processNext();verify(completion).advance(request);verify(identity).execute(eq(owner),any());verify(store,never()).fail(any(),any(),anyBoolean());
    }
    @Test void changingAssessmentContextRetriesFromSavedProgressWithABound() {
        var job=job(1);claim(job);when(completion.advance(request)).thenThrow(new com.adaptlearngraph.exception.AssessmentFailure(409,"ASSESSMENT_CONTEXT_CHANGED"));
        jobs.processNext();verify(store).fail(job,"ASSESSMENT_CONTEXT_CHANGED",true);
        var exhausted=job(5);claim(exhausted);jobs.processNext();verify(store).fail(exhausted,"ASSESSMENT_CONTEXT_CHANGED",false);
    }
    @Test void genuineBusinessAndAuthorizationFailuresAreNotBypassed() {
        var job=job(1);claim(job);when(completion.advance(request)).thenThrow(new com.adaptlearngraph.exception.AssessmentFailure(409,"CERTIFICATE_APPROVAL_REQUIRED"));
        jobs.processNext();verify(store).fail(job,"CERTIFICATE_APPROVAL_REQUIRED",false);
        doThrow(new RoleBaselineFlow.Failure(403,"FORBIDDEN")).when(completion).advance(request);
        jobs.processNext();verify(store).fail(job,"FORBIDDEN",false);
    }
    @Test void noQueuedWorkDoesNotExecuteAnything() {when(store.claim()).thenReturn(Optional.empty());jobs.processNext();verifyNoInteractions(identity,completion);}
}
