package com.adaptlearngraph.services;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.ArgumentMatchers.isNull;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.adaptlearngraph.entities.domain.SubscriptionAccessPolicy.Action;
import com.adaptlearngraph.entities.domain.SubscriptionAccessPolicy.Actor;
import com.adaptlearngraph.exception.SubscriptionFailure;
import com.adaptlearngraph.repository.PaymentOrderJpaRepository.LedgerRow;
import com.adaptlearngraph.repository.SubscriptionIdentity;
import com.adaptlearngraph.repository.SubscriptionWorkspaceStore;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.stream.IntStream;
import org.junit.jupiter.api.Test;

class PlatformFinanceServiceTest {
    private static final Instant NOW = Instant.parse("2026-12-01T10:00:00Z");
    private final SubscriptionIdentity identity = mock(SubscriptionIdentity.class);
    private final SubscriptionWorkspaceStore workspaces = mock(SubscriptionWorkspaceStore.class);
    private final Actor actor = mock(Actor.class);

    private PlatformFinanceService service(List<LedgerRow> rows) {
        when(identity.current()).thenReturn(new SubscriptionIdentity.Context(actor, null));
        return new PlatformFinanceService(identity, workspaces, () -> rows, Clock.fixed(NOW, ZoneOffset.UTC));
    }

    private static LedgerRow row(String kind, String status, long price, Long observed, Instant paidAt) {
        return new LedgerRow(UUID.randomUUID(), kind, UUID.randomUUID(), "Org", "Plan", price, observed, status,
                NOW.minusSeconds(60), paidAt);
    }

    @Test
    void revenueCountsOnlyPaidOrdersAndBucketsByVietnamMonth() {
        var rows = List.of(
                // 2026-11-30T18:00Z is already December in Asia/Ho_Chi_Minh.
                row("PURCHASE", "PAID", 1_000_000, 1_000_000L, Instant.parse("2026-11-30T18:00:00Z")),
                row("RENEWAL", "PAID", 500_000, 500_000L, Instant.parse("2026-10-15T03:00:00Z")),
                row("SEAT_ADDON", "PARTIAL", 300_000, 100_000L, null),
                row("PURCHASE", "DEV_BYPASSED", 900_000, null, null),
                row("RENEWAL", "PENDING", 700_000, null, null),
                row("RENEWAL", "UNKNOWN", 700_000, null, null),
                row("PURCHASE", "UNPAID_TERMINAL", 200_000, 0L, null),
                row("PURCHASE", "EXCEPTION", 200_000, null, null));

        var summary = service(rows).summary();

        assertEquals(1_500_000, summary.paidRevenueVnd());
        assertEquals(2, summary.paidOrders());
        assertEquals(2, summary.pendingOrders());
        assertEquals(2, summary.failedOrders());
        assertEquals(1, summary.partialOrders());
        assertEquals(100_000, summary.partialReceivedVnd());
        assertEquals(12, summary.monthlyRevenue().size());
        assertEquals("2026-01", summary.monthlyRevenue().get(0).month());
        var december = summary.monthlyRevenue().get(11);
        assertEquals("2026-12", december.month());
        assertEquals(1_000_000, december.revenueVnd());
        assertEquals(500_000, summary.monthlyRevenue().get(9).revenueVnd());
        assertEquals(List.of(1_000_000L, 500_000L, 0L),
                summary.revenueByKind().stream().map(k -> k.revenueVnd()).toList());
        var devBypassed = summary.statusBreakdown().stream().filter(s -> s.status().equals("DEV_BYPASSED")).findFirst().orElseThrow();
        assertEquals(1, devBypassed.orders());
        verify(workspaces).require(eq(actor), isNull(), eq(Action.SUSPENSION), eq(NOW));
    }

    @Test
    void revenueByPlanAndPayingOrganizationsCountOnlyPaidOrders() {
        var org = UUID.randomUUID();
        var paidAt = Instant.parse("2026-11-20T03:00:00Z");
        var rows = List.of(
                new LedgerRow(UUID.randomUUID(), "PURCHASE", org, "A", "Starter", 100L, 100L, "PAID", NOW, paidAt),
                new LedgerRow(UUID.randomUUID(), "RENEWAL", org, "A", "Starter", 100L, 100L, "PAID", NOW, paidAt),
                new LedgerRow(UUID.randomUUID(), "PURCHASE", UUID.randomUUID(), "B", "Enterprise", 500L, 500L, "PAID", NOW, paidAt),
                new LedgerRow(UUID.randomUUID(), "PURCHASE", UUID.randomUUID(), "C", "Growth", 300L, null, "PENDING", NOW, null));

        var summary = service(rows).summary();

        assertEquals(List.of("Enterprise", "Starter"), summary.revenueByPlan().stream().map(p -> p.plan()).toList());
        assertEquals(200, summary.revenueByPlan().get(1).revenueVnd());
        assertEquals(2, summary.revenueByPlan().get(1).paidOrders());
        assertEquals(2, summary.payingOrganizations());
    }

    @Test
    void emptyLedgerProducesZeroFilledSeries() {
        var summary = service(List.of()).summary();

        assertEquals(0, summary.paidRevenueVnd());
        assertEquals(12, summary.monthlyRevenue().size());
        assertEquals(3, summary.revenueByKind().size());
        assertEquals(0, summary.recentTransactions().size());
    }

    @Test
    void recentTransactionsKeepLedgerOrderAndLimitToTen() {
        List<LedgerRow> rows = new ArrayList<>();
        IntStream.range(0, 12).forEach(i -> rows.add(row("PURCHASE", "PENDING", 1_000 + i, null, null)));

        var recent = service(rows).summary().recentTransactions();

        assertEquals(10, recent.size());
        assertEquals(rows.get(0).orderId(), recent.get(0).orderId());
        assertEquals(1_000, recent.get(0).amountVnd());
    }

    @Test
    void nonPlatformAdministratorIsRejectedBeforeReadingTheLedger() {
        when(identity.current()).thenReturn(new SubscriptionIdentity.Context(actor, null));
        doThrow(new SubscriptionFailure(SubscriptionFailure.Code.FORBIDDEN, "no"))
                .when(workspaces).require(any(), any(), any(), any());
        var service = new PlatformFinanceService(identity, workspaces,
                () -> { throw new AssertionError("ledger must not be read"); }, Clock.fixed(NOW, ZoneOffset.UTC));

        assertThrows(SubscriptionFailure.class, service::summary);
    }
}
