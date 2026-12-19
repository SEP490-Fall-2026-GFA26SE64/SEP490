package com.adaptlearngraph.repository;

import static org.assertj.core.api.Assertions.*;
import static org.mockito.Mockito.*;
import com.adaptlearngraph.entities.domain.SubscriptionAccessPolicy;
import java.util.*;
import org.junit.jupiter.api.*;

class PathwayCompletionIdentityTest {
    final SubscriptionIdentity web=mock(SubscriptionIdentity.class);
    final OrganizationMembershipJpaRepository members=mock(OrganizationMembershipJpaRepository.class);
    final OrganizationMembershipRoleJpaRepository roles=mock(OrganizationMembershipRoleJpaRepository.class);
    final SubscriptionWorkspaceStore workspaces=mock(SubscriptionWorkspaceStore.class);
    final PathwayCompletionIdentity identity=new PathwayCompletionIdentity(web,members,roles,workspaces);
    final UUID org=UUID.randomUUID(),account=UUID.randomUUID(),membership=UUID.randomUUID();
    final SubscriptionIdentity.Context job=new SubscriptionIdentity.Context(new SubscriptionAccessPolicy.Actor(account,org,true,true,Set.of(SubscriptionAccessPolicy.Role.EMPLOYEE),true,true),null);
    @BeforeEach void setup() {
        when(members.actor(account)).thenReturn(Optional.of(new OrganizationMembershipJpaRepository.ActorAccount(true,org,true,membership)));
        when(members.autoFillEmployee(org,account)).thenReturn(true);when(roles.roleCodesOf(membership)).thenReturn(List.of("EMPLOYEE"));
    }
    @Test void revalidatesOnEveryUseAndClearsIdentityAfterSuccessAndFailure() {
        var browser=new SubscriptionIdentity.Context(null,UUID.randomUUID());when(web.current()).thenReturn(browser);
        var result=identity.execute(job,identity::current);assertThat(result.actor()).isEqualTo(job.actor());
        verify(workspaces,atLeast(2)).require(eq(job.actor()),eq(org),eq(SubscriptionAccessPolicy.Action.WORKSPACE),any());
        assertThat(identity.current()).isSameAs(browser);
        assertThatThrownBy(()->identity.execute(job,()->{throw new IllegalStateException("failure");})).hasMessage("failure");
        assertThat(identity.current()).isSameAs(browser);
    }
    @Test void cannotReuseJobAfterMembershipRoleOrAllowlistRevocation() {
        when(roles.roleCodesOf(membership)).thenReturn(List.of("LD_MANAGER"));
        assertThatThrownBy(()->identity.execute(job,()->"never")).hasMessage("FORBIDDEN");
        when(roles.roleCodesOf(membership)).thenReturn(List.of("EMPLOYEE"));when(members.autoFillEmployee(org,account)).thenReturn(false);
        assertThatThrownBy(()->identity.execute(job,()->"never")).hasMessage("FORBIDDEN");
    }
    @Test void cannotCrossOrganizationsOrContinueAfterAccountDeactivation() {
        when(members.actor(account)).thenReturn(Optional.of(new OrganizationMembershipJpaRepository.ActorAccount(true,UUID.randomUUID(),true,membership)));
        assertThatThrownBy(()->identity.execute(job,()->"never")).hasMessage("FORBIDDEN");
        when(members.actor(account)).thenReturn(Optional.of(new OrganizationMembershipJpaRepository.ActorAccount(false,org,true,membership)));
        assertThatThrownBy(()->identity.execute(job,()->"never")).hasMessage("FORBIDDEN");
    }
    @Test void revokedEntitlementDoesNotRunTheJobAndDoesNotLeakIdentity() {
        doThrow(new com.adaptlearngraph.exception.SubscriptionFailure(com.adaptlearngraph.exception.SubscriptionFailure.Code.FORBIDDEN,"Access revoked"))
                .when(workspaces).require(any(),any(),any(),any());
        var work=mock(Runnable.class);
        assertThatThrownBy(()->identity.execute(job,()->{work.run();return null;})).hasMessage("FORBIDDEN");
        verifyNoInteractions(work);identity.current();verify(web).current();
    }
}
