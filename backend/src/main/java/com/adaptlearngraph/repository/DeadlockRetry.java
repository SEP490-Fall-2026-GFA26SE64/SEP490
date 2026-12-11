package com.adaptlearngraph.repository;

import java.sql.SQLException;
import java.util.concurrent.ThreadLocalRandom;
import java.util.function.Supplier;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.transaction.support.TransactionSynchronizationManager;

/**
 * Re-runs an outermost PostgreSQL transaction that PostgreSQL aborted as a deadlock victim (SQLState 40P01).
 * The aborted attempt is fully rolled back, so the callback runs again from a clean state. A call that joins an
 * already active transaction is never retried here: only the boundary that owns the transaction can re-run it.
 * Callers must keep work that leaves PostgreSQL idempotent (idempotency keys, overwrite-style writes, MERGE projections).
 */
public final class DeadlockRetry {
    private static final Logger LOG = LoggerFactory.getLogger(DeadlockRetry.class);
    static final String DEADLOCK = "40P01";
    static final int ATTEMPTS = 3;

    private DeadlockRetry() {}

    public static <T> T run(String boundary, Supplier<T> transaction) {
        if (TransactionSynchronizationManager.isActualTransactionActive()) return transaction.get();
        for (int attempt = 1; ; attempt++) {
            try {
                return transaction.get();
            } catch (RuntimeException failure) {
                if (attempt >= ATTEMPTS || !deadlock(failure)) throw failure;
                LOG.warn("Deadlock victim in {} transaction; retrying ({}/{})", boundary, attempt, ATTEMPTS - 1);
                pause(attempt);
            }
        }
    }

    static boolean deadlock(Throwable failure) {
        for (Throwable cause = failure; cause != null; cause = cause.getCause() == cause ? null : cause.getCause()) {
            if (cause instanceof SQLException sql && DEADLOCK.equals(sql.getSQLState())) return true;
        }
        return false;
    }

    private static void pause(int attempt) {
        try {
            Thread.sleep(ThreadLocalRandom.current().nextLong(20L * attempt, 100L * attempt + 1));
        } catch (InterruptedException interrupted) {
            Thread.currentThread().interrupt();
            throw new IllegalStateException("Interrupted while retrying a deadlocked transaction", interrupted);
        }
    }
}
