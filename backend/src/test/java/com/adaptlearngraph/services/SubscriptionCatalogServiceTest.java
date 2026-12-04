package com.adaptlearngraph.services;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

import com.adaptlearngraph.repository.SubscriptionIdentity;
import com.adaptlearngraph.repository.SubscriptionPlanStore;
import com.adaptlearngraph.entities.domain.PlanTerms;
import com.adaptlearngraph.entities.domain.SubscriptionPlan;
import com.adaptlearngraph.entities.domain.SubscriptionAccessPolicy.Actor;
import com.adaptlearngraph.entities.domain.SubscriptionAccessPolicy.Role;
import com.adaptlearngraph.exception.SubscriptionFailure;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class SubscriptionCatalogServiceTest {
    private final SubscriptionPlanStore store = mock(SubscriptionPlanStore.class);
    private final SubscriptionIdentity identity = mock(SubscriptionIdentity.class);
    private final Clock clock = Clock.fixed(Instant.parse("2026-10-22T12:00:00Z"), ZoneOffset.UTC);
    private final SubscriptionCatalogService service = new SubscriptionCatalogService(store, identity, clock);
    private final PlanTerms terms = new PlanTerms("Starter", "Description", 4_900_000, "VND", 1, 20);

    @Test
    void passwordAuthenticatedPlatformAdministratorSchedulesEditForFirstDayOfNextMonth() {
        UUID account = UUID.randomUUID();
        UUID plan = UUID.randomUUID();
        UUID version = UUID.randomUUID();
        when(identity.current()).thenReturn(new SubscriptionIdentity.Context(
                new Actor(account, null, true, false, Set.of(Role.PLATFORM_ADMINISTRATOR), false), null));
        service.update(plan, version, terms);
        // 2026-11-01 00:00 in Asia/Ho_Chi_Minh
        verify(store).update(plan, version, terms, account, clock.instant(), Instant.parse("2026-10-31T17:00:00Z"));
    }

    @Test
    void editOnLastLocalDayOfMonthAndYearTakesEffectNextCalendarMonth() {
        UUID account = UUID.randomUUID();
        // 2026-12-31 23:30 local time is still December in the billing zone.
        var lateClock = Clock.fixed(Instant.parse("2026-12-31T16:30:00Z"), ZoneOffset.UTC);
        var late = new SubscriptionCatalogService(store, identity, lateClock);
        when(identity.current()).thenReturn(new SubscriptionIdentity.Context(
                new Actor(account, null, true, false, Set.of(Role.PLATFORM_ADMINISTRATOR), true), null));
        UUID plan = UUID.randomUUID();
        UUID version = UUID.randomUUID();
        late.update(plan, version, terms);
        verify(store).update(plan, version, terms, account, lateClock.instant(), Instant.parse("2026-12-31T17:00:00Z"));
        // 2027-01-01 00:30 local time belongs to January, so the change waits for February.
        var januaryClock = Clock.fixed(Instant.parse("2026-12-31T17:30:00Z"), ZoneOffset.UTC);
        new SubscriptionCatalogService(store, identity, januaryClock).update(plan, version, terms);
        verify(store).update(plan, version, terms, account, januaryClock.instant(), Instant.parse("2027-01-31T17:00:00Z"));
    }

    @Test
    void purchasersDoNotSeeScheduledChangesButPlatformAdministratorsDo() {
        var effective = new SubscriptionPlan(UUID.randomUUID(), "starter", UUID.randomUUID(), 1, terms,
                clock.instant(), null, clock.instant(), new SubscriptionPlan.ScheduledChange(UUID.randomUUID(), 2, terms,
                Instant.parse("2026-10-31T17:00:00Z"), clock.instant(), UUID.randomUUID()));
        when(store.currentPlans(clock.instant())).thenReturn(List.of(effective));
        UUID organization = UUID.randomUUID();
        when(identity.current()).thenReturn(new SubscriptionIdentity.Context(
                new Actor(UUID.randomUUID(), organization, true, true, Set.of(Role.ORGANIZATION_ADMINISTRATOR), true), null));
        assertNull(service.plans().getFirst().scheduled());
        assertNull(service.organizationPlans(organization).getFirst().scheduled());
        when(identity.current()).thenReturn(new SubscriptionIdentity.Context(
                new Actor(UUID.randomUUID(), null, true, false, Set.of(Role.PLATFORM_ADMINISTRATOR), true), null));
        assertNotNull(service.administrativePlans().getFirst().scheduled());
    }

    @Test
    void onlyPlatformAdministratorsCancelScheduledChanges() {
        UUID account = UUID.randomUUID();
        UUID plan = UUID.randomUUID();
        UUID version = UUID.randomUUID();
        when(identity.current()).thenReturn(new SubscriptionIdentity.Context(
                new Actor(UUID.randomUUID(), UUID.randomUUID(), true, true, Set.of(Role.ORGANIZATION_ADMINISTRATOR), true), null));
        assertEquals(SubscriptionFailure.Code.FORBIDDEN,
                assertThrows(SubscriptionFailure.class, () -> service.cancelScheduledChange(plan, version)).code());
        verifyNoInteractions(store);
        when(identity.current()).thenReturn(new SubscriptionIdentity.Context(
                new Actor(account, null, true, false, Set.of(Role.PLATFORM_ADMINISTRATOR), true), null));
        assertEquals(SubscriptionFailure.Code.INVALID_INPUT,
                assertThrows(SubscriptionFailure.class, () -> service.cancelScheduledChange(plan, null)).code());
        service.cancelScheduledChange(plan, version);
        verify(store).cancelScheduled(plan, version, account, clock.instant());
    }

    @Test
    void organizationRolesCannotEditPlatformPlans() {
        for (var role : Role.values()) {
            if (role == Role.PLATFORM_ADMINISTRATOR) continue;
            when(identity.current()).thenReturn(new SubscriptionIdentity.Context(
                    new Actor(UUID.randomUUID(), UUID.randomUUID(), true, true, Set.of(role), true), null));
            var failure = assertThrows(SubscriptionFailure.class,
                    () -> service.update(UUID.randomUUID(), UUID.randomUUID(), terms));
            assertEquals(SubscriptionFailure.Code.FORBIDDEN, failure.code());
        }
        verifyNoInteractions(store);
    }

    @Test
    void completedRegistrantCanReadWithoutWorkspaceButEmployeeCannot() {
        when(store.currentPlans(clock.instant())).thenReturn(List.of());
        when(identity.current()).thenReturn(new SubscriptionIdentity.Context(
                new Actor(UUID.randomUUID(), null, true, false, Set.of(), true), UUID.randomUUID()));
        assertTrue(service.plans().isEmpty());
        when(identity.current()).thenReturn(new SubscriptionIdentity.Context(
                new Actor(UUID.randomUUID(), UUID.randomUUID(), true, true, Set.of(Role.EMPLOYEE), false), null));
        assertEquals(SubscriptionFailure.Code.FORBIDDEN,
                assertThrows(SubscriptionFailure.class, service::plans).code());
        verify(store, times(1)).currentPlans(clock.instant());
    }

    @Test
    void absentOrInactiveIdentityDoesNotReachPersistence() {
        assertEquals(SubscriptionFailure.Code.UNAUTHENTICATED,
                assertThrows(SubscriptionFailure.class, service::plans).code());
        when(identity.current()).thenReturn(new SubscriptionIdentity.Context(
                new Actor(UUID.randomUUID(), null, false, false, Set.of(Role.PLATFORM_ADMINISTRATOR), true), null));
        assertEquals(SubscriptionFailure.Code.UNAUTHENTICATED,
                assertThrows(SubscriptionFailure.class, () -> service.update(UUID.randomUUID(), UUID.randomUUID(), terms)).code());
        verifyNoInteractions(store);
    }

    @Test
    void organizationPlanRouteRejectsAnotherOrganizationAndPlatformOnlyIdentity() {
        UUID organization = UUID.randomUUID();
        when(identity.current()).thenReturn(new SubscriptionIdentity.Context(
                new Actor(UUID.randomUUID(), organization, true, true, Set.of(Role.ORGANIZATION_ADMINISTRATOR), true), null));
        service.organizationPlans(organization);
        assertEquals(SubscriptionFailure.Code.FORBIDDEN,
                assertThrows(SubscriptionFailure.class, () -> service.organizationPlans(UUID.randomUUID())).code());
        assertEquals(SubscriptionFailure.Code.FORBIDDEN,
                assertThrows(SubscriptionFailure.class, service::administrativePlans).code());
        when(identity.current()).thenReturn(new SubscriptionIdentity.Context(
                new Actor(UUID.randomUUID(), null, true, false, Set.of(Role.PLATFORM_ADMINISTRATOR), true), null));
        assertEquals(SubscriptionFailure.Code.FORBIDDEN,
                assertThrows(SubscriptionFailure.class, () -> service.organizationPlans(organization)).code());
        verify(store, times(1)).currentPlans(clock.instant());
    }
}
