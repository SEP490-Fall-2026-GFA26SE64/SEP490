package com.adaptlearngraph.repository;

import com.adaptlearngraph.entities.domain.SubscriptionAccessPolicy;
import com.adaptlearngraph.exception.AssessmentFailure;
import java.time.Instant;
import java.util.function.Supplier;

/** A server-created job may continue without its browser session. Every use reloads live employee authority. */
public final class PathwayCompletionIdentity implements SubscriptionIdentity {
    private final SubscriptionIdentity web;
    private final OrganizationMembershipJpaRepository members;
    private final OrganizationMembershipRoleJpaRepository roles;
    private final SubscriptionWorkspaceStore workspaces;
    private final ThreadLocal<Context> background=new ThreadLocal<>();
    public PathwayCompletionIdentity(SubscriptionIdentity web,OrganizationMembershipJpaRepository members,
            OrganizationMembershipRoleJpaRepository roles,SubscriptionWorkspaceStore workspaces) {
        this.web=web;this.members=members;this.roles=roles;this.workspaces=workspaces;
    }
    @Override public Context current() {
        var task=background.get();
        if(task==null)return web.current();
        var owner=task.actor();
        var member=members.actor(owner.accountId()).orElseThrow(()->new AssessmentFailure(403,"FORBIDDEN"));
        if(!owner.organizationId().equals(member.organizationId()) || !Boolean.TRUE.equals(member.accountActive())
                || !Boolean.TRUE.equals(member.membershipActive()) || member.membershipId()==null
                || !members.autoFillEmployee(owner.organizationId(),owner.accountId()))throw new AssessmentFailure(403,"FORBIDDEN");
        var liveRoles=roles.roleCodesOf(member.membershipId()).stream().map(SubscriptionAccessPolicy.Role::valueOf)
                .collect(java.util.stream.Collectors.toUnmodifiableSet());
        if(!liveRoles.contains(SubscriptionAccessPolicy.Role.EMPLOYEE))throw new AssessmentFailure(403,"FORBIDDEN");
        var live=new SubscriptionAccessPolicy.Actor(owner.accountId(),member.organizationId(),true,true,liveRoles,owner.mfaVerified(),owner.mfaRequired());
        try {workspaces.require(live,live.organizationId(),SubscriptionAccessPolicy.Action.WORKSPACE,Instant.now());}
        catch(com.adaptlearngraph.exception.SubscriptionFailure denied){throw new AssessmentFailure(403,"FORBIDDEN");}
        return new Context(live,null);
    }
    public <T>T execute(Context trustedJob,Supplier<T> work) {
        if(background.get()!=null)throw new IllegalStateException("Nested completion identity");
        background.set(trustedJob);
        try {current();return work.get();}
        finally {background.remove();}
    }
}
