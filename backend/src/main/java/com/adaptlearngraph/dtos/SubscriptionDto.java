package com.adaptlearngraph.dtos;

import com.fasterxml.jackson.annotation.JsonAlias;
import com.fasterxml.jackson.annotation.JsonProperty;
import com.fasterxml.jackson.core.JsonParser;
import com.fasterxml.jackson.core.JsonToken;
import com.fasterxml.jackson.databind.DeserializationContext;
import com.fasterxml.jackson.databind.JsonDeserializer;
import com.fasterxml.jackson.databind.annotation.JsonDeserialize;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import java.io.IOException;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Set;
import java.util.UUID;

/** Request and response bodies of the subscription plan, order, billing, workspace and member APIs. */
public final class SubscriptionDto {
    private SubscriptionDto() {}

    public record PlanTermsResponse(String name, String description, long priceVnd, String currency,
                                    int durationMonths, int employeeSeats) {}

    public record SubscriptionPlanResponse(UUID planId, String code, UUID versionId, long revision, PlanTermsResponse terms,
                                           Instant effectiveFrom, ScheduledPlanChangeResponse scheduled) {}

    /** A saved plan version that new orders only use from {@code effectiveFrom}; exposed to Platform Administrators. */
    public record ScheduledPlanChangeResponse(UUID versionId, long revision, PlanTermsResponse terms, Instant effectiveFrom) {}

    public record CancelScheduledPlanChangeRequest(@NotNull UUID expectedVersionId) {}

    /** Bank-transfer details for the in-app checkout; null for legacy, bypass or incomplete provider responses. */
    public record PaymentInstructionsResponse(String qrCode, String bankBin, String accountNumber, String accountName,
                                              String transferDescription) {}

    /** Mirrors the payment order exposed before the DTO boundary; provider credentials and webhook signatures never reach it. */
    public record PaymentOrderResponse(UUID orderId, UUID intentId, String kind, UUID registrationId,
                                       UUID organizationId, UUID ownerAccountId, UUID planId, UUID planVersionId,
                                       PlanTermsResponse terms, long providerOrderCode, String paymentStatus,
                                       String paymentLinkId, String checkoutUrl, Long observedPaidAmount,
                                       Instant createdAt, Instant expiresAt, Instant confirmedAt,
                                       String failureCode, int attempt, int addonSeats, long addonAmountVnd,
                                       String seatAddonKind, PaymentInstructionsResponse instructions) {
        public PaymentOrderResponse(UUID orderId, UUID intentId, String kind, UUID registrationId,
                                    UUID organizationId, UUID ownerAccountId, UUID planId, UUID planVersionId,
                                    PlanTermsResponse terms, long providerOrderCode, String paymentStatus,
                                    String paymentLinkId, String checkoutUrl, Long observedPaidAmount,
                                    Instant createdAt, Instant expiresAt, Instant confirmedAt,
                                    String failureCode, int attempt, int addonSeats, long addonAmountVnd,
                                    String seatAddonKind) {
            this(orderId, intentId, kind, registrationId, organizationId, ownerAccountId, planId, planVersionId, terms,
                    providerOrderCode, paymentStatus, paymentLinkId, checkoutUrl, observedPaidAmount, createdAt, expiresAt,
                    confirmedAt, failureCode, attempt, addonSeats, addonAmountVnd, seatAddonKind, null);
        }

        public PaymentOrderResponse(UUID orderId, UUID intentId, String kind, UUID registrationId,
                                    UUID organizationId, UUID ownerAccountId, UUID planId, UUID planVersionId,
                                    PlanTermsResponse terms, long providerOrderCode, String paymentStatus,
                                    String paymentLinkId, String checkoutUrl, Long observedPaidAmount,
                                    Instant createdAt, Instant expiresAt, Instant confirmedAt,
                                    String failureCode, int attempt) {
            this(orderId, intentId, kind, registrationId, organizationId, ownerAccountId, planId, planVersionId, terms,
                    providerOrderCode, paymentStatus, paymentLinkId, checkoutUrl, observedPaidAmount, createdAt, expiresAt,
                    confirmedAt, failureCode, attempt, 0, 0, null, null);
        }
    }

    public record WorkspaceSetupResponse(UUID organizationId, String state, Instant readyAt, String failureCode) {}

    public record OrderStatusResponse(PaymentOrderResponse order, String applicationState, WorkspaceSetupResponse workspace) {}

    /** {@code terms} are the plan part; {@code addonSeats} are the additional Employee seats paid for the same period. */
    public record PaidPeriodResponse(UUID periodId, Instant startsAt, Instant endsAt, PlanTermsResponse terms,
                                     UUID planId, int addonSeats, int totalSeats) {
        public PaidPeriodResponse(UUID periodId, Instant startsAt, Instant endsAt, PlanTermsResponse terms) {
            this(periodId, startsAt, endsAt, terms, null, 0, terms == null ? 0 : terms.employeeSeats());
        }
    }

    public record SummaryResponse(UUID organizationId, String organizationName, String workspaceStatus,
                                  String subscriptionStatus, PaidPeriodResponse current, PaidPeriodResponse scheduled,
                                  int usedSeats, int allocatedSeats, int admissionLimit,
                                  List<PaymentOrderResponse> paymentHistory, int desiredAddonSeats,
                                  int scheduledShortfall, UUID renewalPlanId, boolean seatChangeBlocked,
                                  Long renewalAddonAmountVnd) {
        public SummaryResponse(UUID organizationId, String organizationName, String workspaceStatus,
                               String subscriptionStatus, PaidPeriodResponse current, PaidPeriodResponse scheduled,
                               int usedSeats, int allocatedSeats, int admissionLimit,
                               List<PaymentOrderResponse> paymentHistory) {
            this(organizationId, organizationName, workspaceStatus, subscriptionStatus, current, scheduled, usedSeats,
                    allocatedSeats, admissionLimit, paymentHistory, 0, 0, null, false, null);
        }
    }

    public record SeatAddonQuoteResponse(String target, String kind, UUID periodId, String planName, Instant startsAt,
                                         Instant endsAt, int seats, BigDecimal dailySeatRateVnd, long days, long amountVnd) {}

    public record SeatAddonOrderRequest(@NotNull UUID idempotencyKey,
                                        @NotNull @JsonDeserialize(using = WholeInteger.class) Integer seats,
                                        @NotBlank String target,
                                        @NotNull @JsonDeserialize(using = WholeLong.class) Long expectedAmountVnd) {}

    public record AddonSeatsRequest(@NotNull @JsonDeserialize(using = WholeInteger.class) Integer desiredAddonSeats,
                                    @NotNull @JsonDeserialize(using = WholeInteger.class) Integer expectedDesiredAddonSeats) {}

    public record AddonSeatsResponse(int desiredAddonSeats) {}

    public record WorkspaceResponse(UUID organizationId, String name, String status, String setupState,
                                    String workspaceSlug, String industry, String headcount, String country,
                                    Instant createdAt, WorkspaceSubscriptionResponse subscription,
                                    List<WorkspaceAdministratorResponse> administrators, int usedSeats, int allocatedSeats) {}
    public record WorkspaceSubscriptionResponse(String status, CurrentPlanResponse current) {}
    public record FinanceSummaryResponse(long paidRevenueVnd, long paidOrders, long pendingOrders, long failedOrders,
                                         long partialOrders, long partialReceivedVnd, String currency, Instant generatedAt,
                                         List<FinanceStatusCountResponse> statusBreakdown,
                                         List<FinanceMonthResponse> monthlyRevenue,
                                         List<FinanceKindResponse> revenueByKind,
                                         List<FinanceTransactionResponse> recentTransactions,
                                         List<FinancePlanResponse> revenueByPlan, long payingOrganizations) {}
    public record FinancePlanResponse(String plan, long revenueVnd, long paidOrders) {}
    public record FinanceStatusCountResponse(String status, long orders) {}
    public record FinanceMonthResponse(String month, long revenueVnd, long paidOrders) {}
    public record FinanceKindResponse(String kind, long revenueVnd, long paidOrders) {}
    public record FinanceTransactionResponse(UUID orderId, String kind, UUID organizationId, String organizationName,
                                             String planName, long amountVnd, String paymentStatus, Instant createdAt,
                                             Instant paidAt) {}
    public record CurrentPlanResponse(String name, Instant startsAt, Instant endsAt) {}
    public record WorkspaceAdministratorResponse(UUID accountId, String fullName, String email,
                                                 boolean active, boolean accountActive,
                                                 boolean systemAdministrator, String phone) {}

    public record MemberResponse(UUID membershipId, UUID accountId, String fullName, String email, boolean active,
                                 Set<String> roles, UUID departmentId,
                                 @JsonProperty("jobPositionReferenceId") UUID occupationReferenceId,
                                 long revision,
                                 String departmentName,
                                 @JsonProperty("jobPositionName") String occupationName,
                                 boolean accountActive,
                                 String targetRoleId,
                                 String targetRoleCode,
                                 String targetRoleName,
                                 String targetRoleLevel) {
        public MemberResponse(UUID membershipId, UUID accountId, String fullName, String email, boolean active,
                              Set<String> roles, UUID departmentId, UUID occupationReferenceId,
                              long revision, String departmentName, String occupationName, boolean accountActive) {
            this(membershipId, accountId, fullName, email, active, roles, departmentId, occupationReferenceId,
                    revision, departmentName, occupationName, accountActive, null, null, null, null);
        }
        public UUID jobPositionReferenceId() { return occupationReferenceId; }
        public String jobPositionName() { return occupationName; }
    }

    public record OrderRequest(@NotNull UUID planId, @NotNull UUID expectedVersionId, @NotNull UUID idempotencyKey,
                               UUID replacesOrderId, @JsonDeserialize(using = WholeInteger.class) Integer expectedAddonSeats,
                               @JsonDeserialize(using = WholeLong.class) Long expectedAddonAmountVnd) {
        public OrderRequest(UUID planId, UUID expectedVersionId, UUID idempotencyKey, UUID replacesOrderId) {
            this(planId, expectedVersionId, idempotencyKey, replacesOrderId, null, null);
        }

        public OrderRequest(UUID planId, UUID expectedVersionId, UUID idempotencyKey, UUID replacesOrderId,
                            Integer expectedAddonSeats) {
            this(planId, expectedVersionId, idempotencyKey, replacesOrderId, expectedAddonSeats, null);
        }
    }

    public record SuspensionRequest(@NotNull Boolean suspended) {}

    public record MemberAccessRequest(boolean active, @NotNull Set<String> roles, long revision) {}

    public record MemberProfileRequest(@NotBlank @Size(max = 120) String fullName, @NotNull Set<String> roles,
                                       @JsonDeserialize(using = FlexibleUuidDeserializer.class) UUID departmentId,
                                       @JsonDeserialize(using = FlexibleUuidDeserializer.class)
                                       @JsonAlias("jobPositionReferenceId") UUID occupationReferenceId,
                                       long revision,
                                       String departmentName,
                                       @JsonAlias("jobPositionName") String occupationName,
                                       String targetRoleId,
                                       String targetRoleCode,
                                       String targetRoleName,
                                       String targetRoleLevel) {
        public MemberProfileRequest(String fullName, Set<String> roles, UUID departmentId, UUID occupationReferenceId,
                                    long revision, String departmentName, String occupationName) {
            this(fullName, roles, departmentId, occupationReferenceId, revision, departmentName, occupationName,
                    null, null, null, null);
        }
        public UUID jobPositionReferenceId() { return occupationReferenceId; }
        public String jobPositionName() { return occupationName; }
    }

    public static final class FlexibleUuidDeserializer extends JsonDeserializer<UUID> {
        @Override
        public UUID deserialize(JsonParser parser, DeserializationContext context) throws IOException {
            String text = parser.getValueAsString();
            if (text == null || text.isBlank()) return null;
            text = text.trim();
            try {
                return UUID.fromString(text);
            } catch (IllegalArgumentException ex) {
                return UUID.nameUUIDFromBytes(text.getBytes(java.nio.charset.StandardCharsets.UTF_8));
            }
        }
    }

    public record UpdatePlanRequest(@NotNull UUID expectedVersionId, @NotBlank String name, @NotBlank String description,
                                    @JsonDeserialize(using = WholeLong.class) @Positive long priceVnd,
                                    @NotBlank String currency,
                                    @JsonDeserialize(using = WholeInteger.class) @Positive int durationMonths,
                                    @JsonDeserialize(using = WholeInteger.class) @Positive int employeeSeats) {}

    public static final class WholeLong extends JsonDeserializer<Long> {
        @Override
        public Long deserialize(JsonParser parser, DeserializationContext context) throws IOException {
            if (parser.currentToken() != JsonToken.VALUE_NUMBER_INT)
                return context.reportInputMismatch(Long.class, "A whole JSON number is required.");
            return parser.getLongValue();
        }
    }

    public static final class WholeInteger extends JsonDeserializer<Integer> {
        @Override
        public Integer deserialize(JsonParser parser, DeserializationContext context) throws IOException {
            if (parser.currentToken() != JsonToken.VALUE_NUMBER_INT)
                return context.reportInputMismatch(Integer.class, "A whole JSON number is required.");
            return parser.getIntValue();
        }
    }
}
