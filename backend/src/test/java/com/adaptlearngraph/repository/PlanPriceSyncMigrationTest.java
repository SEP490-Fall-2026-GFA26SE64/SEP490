package com.adaptlearngraph.repository;

import static org.junit.jupiter.api.Assertions.*;

import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.SQLException;
import java.util.UUID;
import org.flywaydb.core.Flyway;
import org.flywaydb.core.api.MigrationVersion;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;
import org.testcontainers.containers.PostgreSQLContainer;

/** FR-02.02: V90 restates settled plan orders at the plan's effective version without touching open or add-on orders. */
class PlanPriceSyncMigrationTest {
    private static final PostgreSQLContainer<?> POSTGRES = new PostgreSQLContainer<>("postgres:17.6-alpine");
    private static final String STARTER = "10000000-0000-4000-8000-000000000001";
    private static final UUID EFFECTIVE = UUID.randomUUID();
    private static final UUID FUTURE = UUID.randomUUID();
    private static final UUID ACCOUNT = UUID.randomUUID();
    private static final UUID ORGANIZATION = UUID.randomUUID();
    private static final UUID PAID = UUID.randomUUID();
    private static final UUID TERMINAL = UUID.randomUUID();
    private static final UUID PENDING = UUID.randomUUID();
    private static final UUID RENEWAL_WITH_ADDON = UUID.randomUUID();
    private static final UUID SEAT_ADDON = UUID.randomUUID();
    private static final UUID CURRENT = UUID.randomUUID();

    @BeforeAll
    static void migrate() throws Exception {
        POSTGRES.start();
        flyway("89").migrate();
        try (var connection = connection(); var statement = connection.createStatement()) {
            statement.execute("""
                    INSERT INTO platform.subscription_plan_version(version_id, plan_id, revision, name, description, price_vnd,
                        currency, duration_months, employee_seats, created_at, creation_source, effective_from)
                    VALUES ('%s', '%s', 3, 'Starter', 'Starter effective terms', 5900, 'VND', 1, 20, now(), 'SYSTEM',
                            now() - interval '1 day'),
                           ('%s', '%s', 4, 'Starter Next', 'Starter future terms', 9900, 'VND', 1, 20, now(), 'SYSTEM',
                            now() + interval '30 days')
                    """.formatted(EFFECTIVE, STARTER, FUTURE, STARTER));
            statement.execute("INSERT INTO platform.account(account_id, identifier, normalized_identifier, password_hash) "
                    + "VALUES ('" + ACCOUNT + "', 'sync-" + ACCOUNT + "@example.test', 'sync-" + ACCOUNT
                    + "@example.test', 'test-only-unusable')");
            statement.execute("INSERT INTO platform.organization(organization_id, code, name) VALUES ('" + ORGANIZATION
                    + "', 'SYNC_" + ORGANIZATION.toString().toUpperCase().replace('-', '_') + "', 'Sync Organization')");
            UUID subscription = UUID.randomUUID();
            statement.execute("INSERT INTO platform.subscription(subscription_id, organization_id, created_at) VALUES ('"
                    + subscription + "', '" + ORGANIZATION + "', now())");

            order(statement, PAID, "PURCHASE", "'PAID', 4900000, now()", 0, 0, null, null, "revision = 1");
            order(statement, TERMINAL, "PURCHASE", "'UNPAID_TERMINAL', 0, null", 0, 0, null, null, "revision = 1");
            order(statement, PENDING, "PURCHASE", "'PENDING', 0, null", 0, 0, null, null, "revision = 1");
            order(statement, RENEWAL_WITH_ADDON, "RENEWAL", "'PAID', 4900000 + 300, now()", 2, 300, null, null, "revision = 1");
            order(statement, CURRENT, "RENEWAL", "'PAID', 5900, now()", 0, 0, null, null, "version_id = '" + EFFECTIVE + "'");
            UUID period = UUID.randomUUID();
            statement.execute("INSERT INTO platform.subscription_period(period_id, subscription_id, order_id, starts_at, "
                    + "ends_at, billing_zone, anniversary_day, created_at) VALUES ('" + period + "', '" + subscription
                    + "', '" + RENEWAL_WITH_ADDON + "', now(), now() + interval '1 month', 'Asia/Ho_Chi_Minh', 1, now())");
            order(statement, SEAT_ADDON, "SEAT_ADDON", "'PAID', 316, now()", 20, 316, "'INCREASE'", "'" + period + "'",
                    "revision = 1");
        }
        flyway("90").migrate();
    }

    private static void order(java.sql.Statement statement, UUID order, String kind, String settlement, int addonSeats,
            long addonAmount, String seatAddonKind, String targetPeriod, String version) throws SQLException {
        UUID intent = UUID.randomUUID();
        UUID registration = null;
        UUID owner = ACCOUNT;
        UUID organization = UUID.randomUUID();
        if (kind.equals("PURCHASE")) {
            registration = UUID.randomUUID();
            owner = UUID.randomUUID();
            statement.execute("INSERT INTO platform.account(account_id, identifier, normalized_identifier, password_hash) "
                    + "VALUES ('" + owner + "', 'sync-" + owner + "@example.test', 'sync-" + owner
                    + "@example.test', 'test-only-unusable')");
            statement.execute("INSERT INTO platform.organization_registration(registration_id, account_id, organization_name, "
                    + "workspace_slug, admin_name, created_at, updated_at) VALUES ('" + registration + "', '" + owner
                    + "', 'Sync Organization', 'sync-" + registration + "', 'Sync Administrator', now(), now())");
        } else {
            statement.execute("INSERT INTO platform.organization(organization_id, code, name) VALUES ('" + organization
                    + "', 'SYNC_" + organization.toString().toUpperCase().replace('-', '_') + "', 'Sync Organization')");
        }
        statement.execute("INSERT INTO platform.subscription_intent(intent_id, kind, registration_id, organization_id, "
                + "owner_account_id, created_at, updated_at) VALUES ('" + intent + "', '" + kind + "', "
                + (registration == null ? "null, '" + organization + "'" : "'" + registration + "', null")
                + ", '" + owner + "', now(), now())");
        boolean seatAddon = seatAddonKind != null;
        statement.execute("""
                INSERT INTO platform.payment_order(order_id, intent_id, created_by, attempt, plan_id, plan_version_id,
                    name, description, price_vnd, currency, duration_months, employee_seats, idempotency_key, request_digest,
                    created_at, expires_at, payment_status, observed_paid_amount, paid_at, addon_seats, addon_amount_vnd,
                    seat_addon_kind, target_period_id)
                SELECT '%s', '%s', '%s', 1, plan_id, version_id, %s, description, %s, currency, duration_months, %s,
                    '%s', repeat('a', 64), now(), now() + interval '30 minutes', %s, %d, %d, %s, %s
                FROM platform.subscription_plan_version WHERE plan_id = '%s' AND %s
                """.formatted(order, intent, owner, seatAddon ? "'Starter +20 seats'" : "name",
                seatAddon ? Long.toString(addonAmount) : "price_vnd + " + addonAmount,
                seatAddon ? Integer.toString(addonSeats) : "employee_seats", UUID.randomUUID(), settlement, addonSeats,
                addonAmount, seatAddonKind, targetPeriod, STARTER, version));
    }

    private static Flyway flyway(String target) {
        return Flyway.configure().dataSource(POSTGRES.getJdbcUrl(), POSTGRES.getUsername(), POSTGRES.getPassword())
                .locations("classpath:db/workspace-migration").target(MigrationVersion.fromVersion(target)).load();
    }

    @AfterAll
    static void stop() { POSTGRES.stop(); }

    private static Connection connection() throws SQLException {
        return DriverManager.getConnection(POSTGRES.getJdbcUrl(), POSTGRES.getUsername(), POSTGRES.getPassword());
    }

    private record Row(UUID version, String name, String description, long price, Long observed, String status) {}

    private Row row(UUID order) throws SQLException {
        try (var connection = connection(); var statement = connection.createStatement();
             var rows = statement.executeQuery("SELECT * FROM platform.payment_order WHERE order_id = '" + order + "'")) {
            assertTrue(rows.next());
            return new Row(rows.getObject("plan_version_id", UUID.class), rows.getString("name"),
                    rows.getString("description"), rows.getLong("price_vnd"), rows.getObject("observed_paid_amount", Long.class),
                    rows.getString("payment_status"));
        }
    }

    @Test
    void restatesSettledPlanOrdersAtTheEffectiveVersionWithoutConversion() throws Exception {
        assertEquals(new Row(EFFECTIVE, "Starter", "Starter effective terms", 5900, 5900L, "PAID"), row(PAID));
        assertEquals(new Row(EFFECTIVE, "Starter", "Starter effective terms", 5900, 0L, "UNPAID_TERMINAL"), row(TERMINAL));
        assertEquals(new Row(EFFECTIVE, "Starter", "Starter effective terms", 6200, 6200L, "PAID"), row(RENEWAL_WITH_ADDON));
        assertEquals(new Row(EFFECTIVE, "Starter", "Starter effective terms", 5900, 5900L, "PAID"), row(CURRENT));
    }

    @Test
    void keepsOpenAndSeatAddonOrdersAndRestoresSnapshotProtection() throws Exception {
        var pending = row(PENDING);
        assertEquals(4_900_000L, pending.price());
        assertEquals("PENDING", pending.status());
        var seatAddon = row(SEAT_ADDON);
        assertEquals(316L, seatAddon.price());
        assertEquals("Starter +20 seats", seatAddon.name());
        try (var connection = connection(); var statement = connection.createStatement()) {
            assertEquals("23514", assertThrows(SQLException.class, () -> statement.execute(
                    "UPDATE platform.payment_order SET price_vnd = 1 WHERE order_id = '" + PAID + "'")).getSQLState());
        }
    }
}
