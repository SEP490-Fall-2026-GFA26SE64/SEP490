package com.adaptlearngraph.entities.domain;

import java.math.BigDecimal;
import java.math.BigInteger;
import java.math.RoundingMode;
import java.time.Duration;
import java.time.Instant;
import java.util.List;

/**
 * Prices additional Employee seats from one platform-wide daily seat rate: the average plan price divided by the
 * average plan seats and the average plan length (months x 30 days). An amount is seats x charged days x that rate,
 * rounded up once to whole VND and at least 1 VND.
 */
public final class SeatAddonPricing {
    public static final int MIN_SEATS = 1;
    public static final int MAX_SEATS = 50;
    public static final int DAYS_PER_MONTH = 30;
    private static final long SECONDS_PER_DAY = 86_400;

    private SeatAddonPricing() {}

    public static boolean validQuantity(int seats) {
        return seats >= MIN_SEATS && seats <= MAX_SEATS;
    }

    /** Whole days left before {@code endsAt}, rounded down and at least 1 while the period is open. */
    public static long remainingDays(Instant endsAt, Instant now) {
        if (!endsAt.isAfter(now)) throw new IllegalArgumentException("The period has ended.");
        return Math.max(1L, Duration.between(now, endsAt).getSeconds() / SECONDS_PER_DAY);
    }

    public static long periodDays(int durationMonths) {
        if (durationMonths <= 0) throw new IllegalArgumentException("Invalid period length.");
        return (long) durationMonths * DAYS_PER_MONTH;
    }

    /**
     * Exact daily rate {@code plans x sum(price) / (sum(seats) x sum(months) x 30)}, i.e. average price / average seats /
     * average days, kept as a fraction so rounding happens only on the final amount.
     */
    public record Rate(BigInteger numerator, BigInteger denominator) {
        public Rate {
            if (numerator.signum() <= 0 || denominator.signum() <= 0) throw new IllegalArgumentException("Invalid seat rate.");
        }

        public static Rate of(List<PlanTerms> plans) {
            if (plans == null || plans.isEmpty()) throw new IllegalArgumentException("No subscription plans to price seats.");
            BigInteger price = BigInteger.ZERO, seats = BigInteger.ZERO, months = BigInteger.ZERO;
            for (PlanTerms plan : plans) {
                price = price.add(BigInteger.valueOf(plan.priceVnd()));
                seats = seats.add(BigInteger.valueOf(plan.employeeSeats()));
                months = months.add(BigInteger.valueOf(plan.durationMonths()));
            }
            return new Rate(price.multiply(BigInteger.valueOf(plans.size())),
                    seats.multiply(months).multiply(BigInteger.valueOf(DAYS_PER_MONTH)));
        }

        public long amount(int seats, long days) {
            if (seats <= 0 || days <= 0) throw new IllegalArgumentException("Invalid seat quantity or days.");
            BigInteger total = numerator.multiply(BigInteger.valueOf(seats)).multiply(BigInteger.valueOf(days));
            var division = total.divideAndRemainder(denominator);
            BigInteger rounded = division[1].signum() == 0 ? division[0] : division[0].add(BigInteger.ONE);
            return Math.max(1L, rounded.longValueExact());
        }

        /** Display-only daily price per seat, rounded half up to 2 decimals; charges use {@link #amount}. */
        public BigDecimal dailyVnd() {
            return new BigDecimal(numerator).divide(new BigDecimal(denominator), 2, RoundingMode.HALF_UP);
        }
    }
}