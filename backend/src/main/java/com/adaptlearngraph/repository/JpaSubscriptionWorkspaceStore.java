package com.adaptlearngraph.repository;

import com.adaptlearngraph.entities.AuditEventEntity;
import com.adaptlearngraph.entities.domain.MemberProfileUpdate;
import com.adaptlearngraph.entities.OrganizationMembershipRoleEntity;
import com.adaptlearngraph.entities.domain.PlanTerms;
import com.adaptlearngraph.entities.domain.SeatAddonPricing;
import com.adaptlearngraph.entities.domain.SubscriptionAccessPolicy;
import com.adaptlearngraph.entities.domain.SubscriptionAccessPolicy.Action;
import com.adaptlearngraph.entities.domain.SubscriptionAccessPolicy.Actor;
import com.adaptlearngraph.entities.domain.SubscriptionAccessPolicy.Role;
import com.adaptlearngraph.exception.SubscriptionFailure;
import java.time.Instant;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import org.springframework.transaction.support.TransactionTemplate;

/** JPA adapter for {@link SubscriptionWorkspaceStore}; all organization data is read and written by organization id. */
public final class JpaSubscriptionWorkspaceStore implements SubscriptionWorkspaceStore {
    private final SubscriptionRepositories data;
    private final JpaMemberReferenceValidator references;
    private final TransactionTemplate transactions;
    private final boolean developmentFixtures;

    public JpaSubscriptionWorkspaceStore(SubscriptionRepositories data, TransactionTemplate transactions) {
        this(data, transactions, false);
    }

    public JpaSubscriptionWorkspaceStore(SubscriptionRepositories data, TransactionTemplate transactions, boolean developmentFixtures) {
        this.data = data;
        this.references = new JpaMemberReferenceValidator(data.references());
        this.transactions = transactions;
        this.developmentFixtures = developmentFixtures;
    }

    @Override
    public void require(Actor actor, UUID organizationId, Action action, Instant now) {
        var actual = currentActor(actor);
        if (action == Action.SUSPENSION || action == Action.PLAN_CONFIGURATION) {
            if (!SubscriptionAccessPolicy.permits(actual, action, organizationId, false, false, false)) throw forbidden();
            return;
        }
        var state = data.organizations().access(organizationId, now).orElseThrow(JpaSubscriptionWorkspaceStore::forbidden);
        // Explicit development grant, never a fabricated paid order/period or a billing privilege.
        boolean developmentGrant = developmentFixtures && action == Action.WORKSPACE
                && com.adaptlearngraph.constants.DevelopmentWorkspace.ORGANIZATION.equals(organizationId)
                && Set.of("employee", "employee-se", "expert", "ld").stream().map(com.adaptlearngraph.constants.DevelopmentWorkspace::id)
                    .anyMatch(actual.accountId()::equals);
        if (!SubscriptionAccessPolicy.permits(actual, action, organizationId, "READY".equals(state.setupState()),
                "SUSPENDED".equals(state.status()), Boolean.TRUE.equals(state.paid()) || developmentGrant)) throw forbidden();
    }

    private Actor currentActor(Actor actor) {
        if (actor == null) throw forbidden();
        var account = data.memberships().actor(actor.accountId()).orElseThrow(JpaSubscriptionWorkspaceStore::forbidden);
        Set<Role> roles = new HashSet<>();
        if (account.membershipId() != null) {
            data.roles().roleCodesOf(account.membershipId()).forEach(role -> roles.add(Role.valueOf(role)));
        }
        if (data.platformAdministrators().existsByAccountId(actor.accountId())) roles.add(Role.PLATFORM_ADMINISTRATOR);
        return new Actor(actor.accountId(), account.organizationId(), Boolean.TRUE.equals(account.accountActive()),
                Boolean.TRUE.equals(account.membershipActive()), roles, actor.mfaVerified(), actor.mfaRequired());
    }

    @Override
    public Summary summary(UUID organizationId, Instant now) {
        var periods = data.subscriptions().openPeriods(organizationId, now).stream().map(JpaSubscriptionWorkspaceStore::paidPeriod).toList();
        PaidPeriod current = periods.stream().filter(p -> !p.startsAt().isAfter(now)).findFirst().orElse(null);
        PaidPeriod next = periods.stream().filter(p -> p.startsAt().isAfter(now)).findFirst().orElse(null);
        int allocated = current == null ? 0 : current.totalSeats();
        Integer pending = data.orders().pendingSeats(organizationId);
        int limit = SubscriptionAccessPolicy.admissionLimit(allocated, pending, next == null ? null : next.totalSeats());
        int used = used(organizationId);
        var history = data.orders().historyOf(organizationId).stream().map(PaymentOrderJpaRepository.Row::order).toList();
        String status = data.organizations().status(organizationId).orElseThrow(() -> new org.springframework.dao.EmptyResultDataAccessException(1));
        String name = data.organizations().name(organizationId).orElseThrow(() -> new org.springframework.dao.EmptyResultDataAccessException(1));
        int desired = data.subscriptions().subscriptionOf(organizationId).flatMap(data.subscriptions()::desiredAddonSeats).orElse(0);
        int shortfall = next == null ? 0 : Math.max(0, desired - next.addonSeats());
        UUID renewalPlan = data.subscriptions().latestPaidPeriod(organizationId, org.springframework.data.domain.PageRequest.of(0, 1))
                .stream().findFirst().map(SubscriptionJpaRepository.PaidPeriodRow::planId).orElse(null);
        Long renewalAddonAmount = renewalPlan == null ? null : desired == 0 ? 0L
                : data.plans().effective(renewalPlan, now).map(plan -> seatRate(data, now)
                        .amount(desired, SeatAddonPricing.periodDays(plan.durationMonths()))).orElse(null);
        return new Summary(organizationId, name, status, current == null ? "EXPIRED" : "ACTIVE", current, next, used, allocated, limit,
                history, desired, shortfall, renewalPlan, data.orders().unresolvedChange(organizationId), renewalAddonAmount);
    }

    /** Platform-wide additional seat rate from the currently effective version of every subscription plan. */
    static SeatAddonPricing.Rate seatRate(SubscriptionRepositories data, Instant now) {
        return SeatAddonPricing.Rate.of(data.plans().effectivePlans(now).stream()
                .map(plan -> new PlanTerms(plan.name(), plan.description(), plan.priceVnd(), plan.currency(),
                        plan.durationMonths(), plan.employeeSeats()))
                .toList());
    }

    /** Splits a paid period into its plan part and all of its add-on seats (renewal-included and purchased later). */
    static PaidPeriod paidPeriod(SubscriptionJpaRepository.PaidPeriodRow row) {
        int orderAddon = row.orderAddonSeats() == null ? 0 : row.orderAddonSeats();
        long orderAddonAmount = row.orderAddonAmountVnd() == null ? 0 : row.orderAddonAmountVnd();
        var plan = new PlanTerms(row.name(), row.description(), row.priceVnd() - orderAddonAmount, row.currency(),
                row.durationMonths(), row.employeeSeats() - orderAddon);
        return new PaidPeriod(row.periodId(), row.startsAt(), row.endsAt(), plan, row.planId(),
                orderAddon + Math.toIntExact(row.extraSeats() == null ? 0 : row.extraSeats()));
    }

    @Override
    public Setup setup(UUID registrationId) {
        return data.workspaces().setupOf(registrationId)
                .map(row -> new Setup(row.organizationId(), row.setupState(), row.readyAt(), row.failureCode()))
                .orElse(new Setup(null, "NOT_STARTED", null, null));
    }

    @Override
    public List<Workspace> workspaces(Instant now) {
        var organizations = data.organizations().withWorkspaces();
        if (organizations.isEmpty()) return List.of();
        var ids = organizations.stream().map(OrganizationJpaRepository.Listed::organizationId).toList();
        var administrators = data.memberships().administrators(ids).stream()
                .collect(java.util.stream.Collectors.groupingBy(OrganizationMembershipJpaRepository.Administrator::organizationId));
        var periods = data.subscriptions().directoryPeriods(ids).stream()
                .collect(java.util.stream.Collectors.groupingBy(SubscriptionJpaRepository.DirectoryPeriod::organizationId));
        var usedSeats = data.memberships().usedSeats(ids).stream().collect(java.util.stream.Collectors.toMap(
                OrganizationMembershipJpaRepository.UsedSeats::organizationId, used -> Math.toIntExact(used.seats())));
        return organizations.stream().map(row -> {
            var history = periods.getOrDefault(row.organizationId(), List.of());
            var current = history.stream().filter(p -> !p.startsAt().isAfter(now) && p.endsAt().isAfter(now))
                    .findFirst().orElse(null);
            String status = current != null ? "ACTIVE" : history.isEmpty() ? "NONE" :
                    history.stream().anyMatch(p -> p.startsAt().isAfter(now)) ? "SCHEDULED" : "EXPIRED";
            var subscription = new WorkspaceSubscription(status, current == null ? null :
                    new CurrentPlan(current.name(), current.startsAt(), current.endsAt()));
            var admins = administrators.getOrDefault(row.organizationId(), List.of()).stream()
                    .map(admin -> {
                        boolean registrant = admin.accountId().equals(row.registrantAccountId());
                        return new WorkspaceAdministrator(admin.accountId(), admin.fullName(), admin.email(),
                                Boolean.TRUE.equals(admin.active()), Boolean.TRUE.equals(admin.accountActive()),
                                registrant, registrant ? row.registrantPhone() : null);
                    }).toList();
            var profile = new OrganizationProfile(row.workspaceSlug(), row.industry(), row.headcount(), row.country(),
                    row.createdAt());
            int allocated = current == null ? 0 : current.totalSeats();
            return new Workspace(row.organizationId(), row.name(), row.status(), row.setupState(), profile, subscription, admins,
                    usedSeats.getOrDefault(row.organizationId(), 0), allocated);
        }).toList();
    }

    @Override
    public void suspend(Actor actor, UUID organizationId, boolean suspended, Instant now) {
        transactions.executeWithoutResult(tx -> {
            lock(organizationId);
            require(actor, organizationId, Action.SUSPENSION, now);
            data.organizations().setStatus(organizationId, suspended ? "SUSPENDED" : "ACTIVE");
            audit(actor.accountId(), suspended ? "WORKSPACE_SUSPENDED" : "WORKSPACE_REACTIVATED", organizationId, now);
        });
    }

    private static final String TR_DELIMITER = " || TR:";

    private record ParsedJobPosition(String cleanJobPositionName, String targetRoleId, String targetRoleCode,
                                     String targetRoleName, String targetRoleLevel) {}

    private static ParsedJobPosition parseJobPositionName(String raw) {
        if (raw == null || !raw.contains(TR_DELIMITER)) {
            return new ParsedJobPosition(raw, null, null, null, null);
        }
        int idx = raw.indexOf(TR_DELIMITER);
        String clean = raw.substring(0, idx).trim();
        String meta = raw.substring(idx + TR_DELIMITER.length()).trim();
        String[] parts = meta.split("::", -1);
        String roleId = parts.length > 0 && !parts[0].isBlank() ? parts[0] : null;
        String roleCode = parts.length > 1 && !parts[1].isBlank() ? parts[1] : roleId;
        String roleName = parts.length > 2 && !parts[2].isBlank() ? parts[2] : roleCode;
        String roleLevel = parts.length > 3 && !parts[3].isBlank() ? parts[3] : null;
        return new ParsedJobPosition(clean.isEmpty() ? null : clean, roleId, roleCode, roleName, roleLevel);
    }

    private static String encodeJobPositionName(String rawJobPositionName, String targetRoleId, String targetRoleCode,
                                                String targetRoleName, String targetRoleLevel) {
        ParsedJobPosition base = parseJobPositionName(rawJobPositionName);
        String clean = base.cleanJobPositionName();
        String effRoleId = (targetRoleId != null && !targetRoleId.isBlank()) ? targetRoleId.trim() : base.targetRoleId();
        if (effRoleId == null || effRoleId.isBlank()) {
            return clean;
        }
        String effCode = (targetRoleCode != null && !targetRoleCode.isBlank()) ? targetRoleCode.trim()
                : (base.targetRoleCode() != null ? base.targetRoleCode() : effRoleId);
        String effName = (targetRoleName != null && !targetRoleName.isBlank()) ? targetRoleName.trim()
                : (base.targetRoleName() != null ? base.targetRoleName() : effCode);
        String effLevel = (targetRoleLevel != null && !targetRoleLevel.isBlank()) ? targetRoleLevel.trim()
                : (base.targetRoleLevel() != null ? base.targetRoleLevel() : "");
        return (clean != null ? clean : "") + TR_DELIMITER + effRoleId + "::" + effCode + "::" + effName + "::" + effLevel;
    }

    @Override
    public List<Member> members(UUID organizationId) {
        Map<UUID, Set<String>> roles = new HashMap<>();
        for (OrganizationMembershipRoleEntity role : data.roles().rolesInOrganization(organizationId)) {
            roles.computeIfAbsent(role.getMembershipId(), id -> new HashSet<>()).add(role.getRoleCode());
        }
        return data.memberships().members(organizationId).stream().map(row -> {
            ParsedJobPosition parsed = parseJobPositionName(row.jobPositionName());
            return new Member(row.membershipId(), row.accountId(),
                    row.fullName(), row.email(), Boolean.TRUE.equals(row.active()), roles.getOrDefault(row.membershipId(), Set.of()),
                    row.departmentId(), row.jobPositionReferenceId(), row.revision(), row.departmentName(),
                    parsed.cleanJobPositionName(), Boolean.TRUE.equals(row.accountActive()),
                    parsed.targetRoleId(), parsed.targetRoleCode(), parsed.targetRoleName(), parsed.targetRoleLevel());
        }).toList();
    }

    @Override
    public Member updateMember(Actor actor, UUID organizationId, UUID memberId, MemberProfileUpdate update, Instant now) {
        return transactions.execute(tx -> {
            lock(organizationId);
            require(actor, organizationId, Action.BILLING_READ, now);
            require(actor, organizationId, Action.WORKSPACE, now);
            Member member = members(organizationId).stream().filter(value -> value.membershipId().equals(memberId))
                    .findFirst().orElseThrow(JpaSubscriptionWorkspaceStore::forbidden);
            if (member.revision() != update.revision()) throw new SubscriptionFailure(SubscriptionFailure.Code.CONFLICT,
                    "Membership changed. Refresh and retry.");
            boolean historical = java.util.Objects.equals(member.departmentId(), update.departmentId())
                    && java.util.Objects.equals(member.jobPositionReferenceId(), update.jobPositionReferenceId())
                    && (!update.roles().contains("EMPLOYEE") || member.roles().contains("EMPLOYEE"));
            String storedJobPositionName = update.roles().contains("EMPLOYEE")
                    ? encodeJobPositionName(update.jobPositionName(), update.targetRoleId(), update.targetRoleCode(),
                        update.targetRoleName(), update.targetRoleLevel())
                    : parseJobPositionName(update.jobPositionName()).cleanJobPositionName();
            var validated = references.validate(organizationId, update.roles(), update.departmentId(), update.jobPositionReferenceId(), update.departmentName(), storedJobPositionName, historical);
            data.memberships().assignReferences(organizationId, memberId, validated.departmentId(), validated.jobPositionReferenceId());
            // Reuse the serialized role, last-administrator, revision and capacity checks in the same transaction.
            changeMember(actor, organizationId, memberId, member.active(), update.roles(), update.revision(), now);
            if (data.profiles().upsertFullName(member.accountId(), update.fullName()) != 1) {
                throw new SubscriptionFailure(SubscriptionFailure.Code.CONFLICT, "The account does not have a verified workspace profile.");
            }
            audit(actor.accountId(), "MEMBER_PROFILE_UPDATED", memberId, now);
            return members(organizationId).stream().filter(value -> value.membershipId().equals(memberId)).findFirst().orElseThrow();
        });
    }

    @Override
    public void changeMember(Actor actor, UUID organizationId, UUID memberId, boolean active, Set<String> roles, long revision, Instant now) {
        if (roles == null || roles.size() != 1 || roles.stream().anyMatch(java.util.Objects::isNull)
                || !Set.of("EMPLOYEE", "LD_MANAGER", "DOMAIN_EXPERT", "ORGANIZATION_ADMINISTRATOR").containsAll(roles)) {
            throw new SubscriptionFailure(SubscriptionFailure.Code.INVALID_INPUT, "Select exactly one organization role.", "roles");
        }
        transactions.executeWithoutResult(tx -> {
            lock(organizationId);
            require(actor, organizationId, Action.BILLING_READ, now);
            var member = members(organizationId).stream().filter(m -> m.membershipId().equals(memberId)).findFirst()
                    .orElseThrow(JpaSubscriptionWorkspaceStore::forbidden);
            if (member.revision() != revision) throw new SubscriptionFailure(SubscriptionFailure.Code.CONFLICT, "Membership changed. Refresh and retry.");
            boolean reducing = (!active && member.active() && roles.equals(member.roles()))
                    || (active == member.active() && member.roles().containsAll(roles) && !roles.equals(member.roles()));
            require(actor, organizationId, reducing ? Action.SEAT_REDUCTION : Action.WORKSPACE, now);
            if (member.active() && member.roles().contains("ORGANIZATION_ADMINISTRATOR")
                    && (!active || !roles.contains("ORGANIZATION_ADMINISTRATOR"))) {
                if (data.memberships().activeAdministrators(organizationId) <= 1) {
                    throw new SubscriptionFailure(SubscriptionFailure.Code.CONFLICT, "The last active System Administrator cannot be removed.");
                }
            }
            if (roles.contains("EMPLOYEE") && (member.departmentId() == null || member.jobPositionReferenceId() == null)) {
                throw new SubscriptionFailure(SubscriptionFailure.Code.REFERENCE_DATA_REQUIRED, "Employee department and jobPosition are required.");
            }
            boolean accountActive = data.accounts().active(member.accountId()).orElse(false);
            boolean wasSeat = accountActive && member.active() && !member.roles().contains("ORGANIZATION_ADMINISTRATOR");
            boolean newSeat = accountActive && active && !roles.contains("ORGANIZATION_ADMINISTRATOR");
            if (newSeat && !wasSeat && used(organizationId) >= summary(organizationId, now).admissionLimit()) {
                throw new SubscriptionFailure(SubscriptionFailure.Code.CAPACITY_EXCEEDED, "No seat is available.");
            }
            data.memberships().changeActive(organizationId, memberId, active, now);
            data.roles().deleteOf(memberId);
            data.roles().insertAll(roles.stream().map(role -> new OrganizationMembershipRoleEntity(memberId, role)).toList());
            if (roles.contains("EMPLOYEE")) data.learners().insertIfAbsent(member.accountId());
            audit(actor.accountId(), "MEMBERSHIP_CHANGED", memberId, now);
        });
    }

    int used(UUID organization) {
        return Math.toIntExact(data.memberships().usedSeats(organization));
    }

    private void lock(UUID organization) {
        if (data.organizations().lock(organization).isEmpty()) throw forbidden();
    }

    private void audit(UUID actor, String action, UUID resource, Instant now) {
        data.audit().insert(new AuditEventEntity(UUID.randomUUID(), actor, null, action, resource, null, now, "SUCCEEDED", UUID.randomUUID()));
    }

    private static SubscriptionFailure forbidden() {
        return new SubscriptionFailure(SubscriptionFailure.Code.FORBIDDEN, "Workspace access is not permitted for this account and entitlement.");
    }
}
