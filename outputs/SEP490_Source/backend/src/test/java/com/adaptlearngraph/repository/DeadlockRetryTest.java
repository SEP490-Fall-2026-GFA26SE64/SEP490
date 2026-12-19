package com.adaptlearngraph.repository;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertThrows;

import java.sql.SQLException;
import java.util.concurrent.atomic.AtomicInteger;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.dao.CannotAcquireLockException;
import org.springframework.transaction.support.TransactionSynchronizationManager;

/** DEF-WF03-01: an outermost transaction chosen as a PostgreSQL deadlock victim is re-run a bounded number of times. */
class DeadlockRetryTest {
    @AfterEach void clear() { TransactionSynchronizationManager.setActualTransactionActive(false); }

    private static RuntimeException deadlock() {
        return new CannotAcquireLockException("deadlock", new SQLException("deadlock detected", "40P01"));
    }

    @Test void retriesDeadlockVictimAndReturnsTheCommittedResult() {
        var calls = new AtomicInteger();
        String result = DeadlockRetry.run("test", () -> { if (calls.incrementAndGet() < 3) throw deadlock(); return "ok"; });
        assertEquals("ok", result);
        assertEquals(3, calls.get());
    }

    @Test void findsTheDeadlockStateBehindWrappingExceptions() {
        var wrapped = new IllegalStateException("DEPENDENCY_UNAVAILABLE", new jakarta.persistence.OptimisticLockException(deadlock()));
        var calls = new AtomicInteger();
        assertEquals(1, (int) DeadlockRetry.run("test", () -> { if (calls.incrementAndGet() == 1) throw wrapped; return 1; }));
        assertEquals(2, calls.get());
    }

    @Test void stopsAfterTheBoundedNumberOfAttempts() {
        var calls = new AtomicInteger();
        var failure = deadlock();
        assertSame(failure, assertThrows(RuntimeException.class, () -> DeadlockRetry.run("test", () -> { calls.incrementAndGet(); throw failure; })));
        assertEquals(DeadlockRetry.ATTEMPTS, calls.get());
    }

    @Test void neverRetriesOtherFailures() {
        var calls = new AtomicInteger();
        var other = new CannotAcquireLockException("lock timeout", new SQLException("lock timeout", "55P03"));
        assertSame(other, assertThrows(RuntimeException.class, () -> DeadlockRetry.run("test", () -> { calls.incrementAndGet(); throw other; })));
        assertEquals(1, calls.get());
    }

    @Test void neverRetriesInsideAJoinedTransaction() {
        TransactionSynchronizationManager.setActualTransactionActive(true);
        var calls = new AtomicInteger();
        assertThrows(RuntimeException.class, () -> DeadlockRetry.run("test", () -> { calls.incrementAndGet(); throw deadlock(); }));
        assertEquals(1, calls.get());
    }
}
