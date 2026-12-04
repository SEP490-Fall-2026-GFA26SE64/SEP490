package com.adaptlearngraph.entities.domain;

import static org.junit.jupiter.api.Assertions.*;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import org.junit.jupiter.api.Test;

class SeatAddonPricingTest {
    private static final Instant END = Instant.parse("2026-01-31T00:00:00Z");
    private static final List<PlanTerms> DEMO_PLANS = List.of(
            plan(4_900, 1, 20), plan(12_250, 1, 50), plan(24_500, 1, 200));

    private static PlanTerms plan(long price, int months, int seats) {
        return new PlanTerms("Plan", "Test plan", price, "VND", months, seats);
    }

    @Test
    void dailyRateIsAveragePriceOverAverageSeatsOverAverageDays() {
        var rate = SeatAddonPricing.Rate.of(DEMO_PLANS);
        // (41,650 / 3) / (270 / 3) / 30 = 5.1419... VND per seat per day
        assertEquals(new BigDecimal("5.14"), rate.dailyVnd());
        assertEquals(155, rate.amount(3, 10));
        assertEquals(463, rate.amount(3, 30));
        assertEquals(6, rate.amount(1, 1));
    }

    @Test
    void averagesPlanLengthsAndRoundsTheTotalUpOnceWithAMinimumOfOneVnd() {
        var rate = SeatAddonPricing.Rate.of(List.of(plan(3_000, 1, 10), plan(9_000, 2, 30)));
        // avg price 6,000 / avg seats 20 / avg days 45 = 6.666... per seat per day
        assertEquals(new BigDecimal("6.67"), rate.dailyVnd());
        assertEquals(20, rate.amount(1, 3));
        assertEquals(7, rate.amount(1, 1));
        assertEquals(1, SeatAddonPricing.Rate.of(List.of(plan(1, 1, 1_000))).amount(1, 1));
        assertThrows(IllegalArgumentException.class, () -> SeatAddonPricing.Rate.of(List.of()));
        assertThrows(IllegalArgumentException.class, () -> rate.amount(0, 1));
    }

    @Test
    void remainingDaysAreWholeDaysRoundedDownAndAtLeastOneWhileThePeriodIsOpen() {
        assertEquals(10, SeatAddonPricing.remainingDays(END, END.minusSeconds(10 * 86_400L + 3_600)));
        assertEquals(9, SeatAddonPricing.remainingDays(END, END.minusSeconds(10 * 86_400L - 1)));
        assertEquals(1, SeatAddonPricing.remainingDays(END, END.minusSeconds(1)));
        assertThrows(IllegalArgumentException.class, () -> SeatAddonPricing.remainingDays(END, END));
        assertEquals(30, SeatAddonPricing.periodDays(1));
        assertEquals(360, SeatAddonPricing.periodDays(12));
    }

    @Test
    void quantityIsLimitedToOneThroughFiftySeats() {
        assertFalse(SeatAddonPricing.validQuantity(0));
        assertTrue(SeatAddonPricing.validQuantity(1));
        assertTrue(SeatAddonPricing.validQuantity(50));
        assertFalse(SeatAddonPricing.validQuantity(51));
    }
}
