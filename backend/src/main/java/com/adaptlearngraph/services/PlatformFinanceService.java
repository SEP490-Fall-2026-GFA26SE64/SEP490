package com.adaptlearngraph.services;

import com.adaptlearngraph.dtos.SubscriptionDto.FinanceKindResponse;
import com.adaptlearngraph.dtos.SubscriptionDto.FinanceMonthResponse;
import com.adaptlearngraph.dtos.SubscriptionDto.FinancePlanResponse;
import com.adaptlearngraph.dtos.SubscriptionDto.FinanceStatusCountResponse;
import com.adaptlearngraph.dtos.SubscriptionDto.FinanceSummaryResponse;
import com.adaptlearngraph.dtos.SubscriptionDto.FinanceTransactionResponse;
import com.adaptlearngraph.entities.domain.SubscriptionAccessPolicy.Action;
import com.adaptlearngraph.repository.PaymentOrderJpaRepository.LedgerRow;
import com.adaptlearngraph.repository.SubscriptionIdentity;
import com.adaptlearngraph.repository.SubscriptionWorkspaceStore;
import java.time.Clock;
import java.time.YearMonth;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.Supplier;

/** Platform Administrator finance overview aggregated from the payment-order ledger (FR-02.03). */
public final class PlatformFinanceService {
    static final ZoneId BILLING_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");
    static final int MONTHS = 12;
    static final int RECENT = 10;
    private static final List<String> STATUSES = List.of("PAID", "PARTIAL", "CREATING", "PENDING", "UNKNOWN",
            "UNPAID_TERMINAL", "EXCEPTION", "DEV_BYPASSED");
    private static final Set<String> PENDING = Set.of("CREATING", "PENDING", "UNKNOWN");
    private static final Set<String> FAILED = Set.of("UNPAID_TERMINAL", "EXCEPTION");
    private static final List<String> KINDS = List.of("PURCHASE", "RENEWAL", "SEAT_ADDON");

    private final SubscriptionIdentity identity;
    private final SubscriptionWorkspaceStore workspaces;
    private final Supplier<List<LedgerRow>> ledger;
    private final Clock clock;

    public PlatformFinanceService(SubscriptionIdentity identity, SubscriptionWorkspaceStore workspaces,
            Supplier<List<LedgerRow>> ledger, Clock clock) {
        this.identity = identity; this.workspaces = workspaces; this.ledger = ledger; this.clock = clock;
    }

    public FinanceSummaryResponse summary() {
        var now = clock.instant();
        workspaces.require(identity.current().actor(), null, Action.SUSPENSION, now);
        var rows = ledger.get();

        Map<String, Long> statusCounts = new LinkedHashMap<>();
        STATUSES.forEach(status -> statusCounts.put(status, 0L));
        Map<String, long[]> months = new LinkedHashMap<>();
        var current = YearMonth.from(now.atZone(BILLING_ZONE));
        for (int i = MONTHS - 1; i >= 0; i--) months.put(current.minusMonths(i).toString(), new long[2]);
        Map<String, long[]> kinds = new LinkedHashMap<>();
        KINDS.forEach(kind -> kinds.put(kind, new long[2]));

        long revenue = 0, paid = 0, pending = 0, failed = 0, partial = 0, partialReceived = 0;
        Map<String, long[]> plans = new LinkedHashMap<>();
        Set<java.util.UUID> payers = new java.util.HashSet<>();
        for (var row : rows) {
            var status = row.paymentStatus();
            statusCounts.merge(status, 1L, Long::sum);
            if ("PAID".equals(status)) {
                long amount = amount(row.observedPaidAmount());
                revenue += amount; paid++;
                if (row.organizationId() != null) payers.add(row.organizationId());
                var plan = plans.computeIfAbsent(row.planName() == null ? "" : row.planName(), key -> new long[2]);
                plan[0] += amount; plan[1]++;
                if (row.paidAt() != null) {
                    var bucket = months.get(YearMonth.from(row.paidAt().atZone(BILLING_ZONE)).toString());
                    if (bucket != null) { bucket[0] += amount; bucket[1]++; }
                }
                var kind = kinds.computeIfAbsent(row.kind(), key -> new long[2]);
                kind[0] += amount; kind[1]++;
            } else if ("PARTIAL".equals(status)) {
                partial++; partialReceived += amount(row.observedPaidAmount());
            } else if (PENDING.contains(status)) {
                pending++;
            } else if (FAILED.contains(status)) {
                failed++;
            }
        }

        var breakdown = statusCounts.entrySet().stream()
                .map(entry -> new FinanceStatusCountResponse(entry.getKey(), entry.getValue())).toList();
        var monthly = months.entrySet().stream()
                .map(entry -> new FinanceMonthResponse(entry.getKey(), entry.getValue()[0], entry.getValue()[1])).toList();
        var byKind = kinds.entrySet().stream()
                .map(entry -> new FinanceKindResponse(entry.getKey(), entry.getValue()[0], entry.getValue()[1])).toList();
        List<FinanceTransactionResponse> recent = new ArrayList<>();
        for (var row : rows.stream().limit(RECENT).toList()) {
            recent.add(new FinanceTransactionResponse(row.orderId(), row.kind(), row.organizationId(), row.organizationName(),
                    row.planName(), amount(row.priceVnd()), row.paymentStatus(), row.createdAt(), row.paidAt()));
        }
        var byPlan = plans.entrySet().stream()
                .sorted((a, b) -> Long.compare(b.getValue()[0], a.getValue()[0]))
                .map(entry -> new FinancePlanResponse(entry.getKey(), entry.getValue()[0], entry.getValue()[1])).toList();
        return new FinanceSummaryResponse(revenue, paid, pending, failed, partial, partialReceived, "VND", now,
                breakdown, monthly, byKind, recent, byPlan, payers.size());
    }

    private static long amount(Long value) {
        return value == null ? 0 : value;
    }
}
