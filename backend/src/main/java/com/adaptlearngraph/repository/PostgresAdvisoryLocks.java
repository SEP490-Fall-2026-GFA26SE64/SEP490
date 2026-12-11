package com.adaptlearngraph.repository;

import jakarta.persistence.EntityManager;
import java.util.UUID;

/**
 * Transaction-scoped PostgreSQL advisory locks. JPA has no equivalent, so this stays a native statement on the
 * caller's JPA EntityManager; the lock is released by the enclosing JPA transaction's commit/rollback.
 */
public final class PostgresAdvisoryLocks {
    private final EntityManager entityManager;

    public PostgresAdvisoryLocks(EntityManager entityManager) {
        this.entityManager = entityManager;
    }

    /** {@code pg_advisory_xact_lock(hashtextextended(key, 0))}; requires an active transaction. */
    public void lock(String key) {
        entityManager.createNativeQuery("SELECT 1 FROM (SELECT pg_advisory_xact_lock(hashtextextended(?1, 0))) l")
                .setParameter(1, key).getSingleResult();
    }

    /**
     * Lock-order rule for actor transactions: take the actor's {@code platform.account} row lock before any advisory
     * lock. Workspace re-authentication ({@code SELECT ... FROM platform.account ... FOR UPDATE}) runs again inside
     * the transaction; taking the same row first makes those later locks re-entrant instead of a lock-order inversion
     * against other transactions of the same account (DEF-WF03-01). A missing account locks nothing; callers still
     * apply their own active-account checks.
     */
    public void lockAccount(UUID accountId) {
        entityManager.createNativeQuery("SELECT account_id FROM platform.account WHERE account_id = ?1 FOR UPDATE")
                .setParameter(1, accountId).getResultList();
    }
}
