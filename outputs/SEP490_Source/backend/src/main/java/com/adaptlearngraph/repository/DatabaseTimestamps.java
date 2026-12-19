package com.adaptlearngraph.repository;

import java.time.Instant;
import java.time.OffsetDateTime;
import java.time.ZonedDateTime;
import java.util.Date;

/** Timestamp conversion shared by current JDBC/JPA projections. */
final class DatabaseTimestamps {
    private DatabaseTimestamps() {}

    static Instant instant(Object value) {
        if (value == null) {
            return null;
        }
        if (value instanceof Instant instant) {
            return instant;
        }
        if (value instanceof OffsetDateTime offset) {
            return offset.toInstant();
        }
        if (value instanceof ZonedDateTime zoned) {
            return zoned.toInstant();
        }
        // A driver Timestamp is a Date subclass whose toInstant() keeps nanosecond precision.
        if (value instanceof Date date) {
            return date.toInstant();
        }
        throw new IllegalStateException("Unexpected timestamp type " + value.getClass().getName());
    }
}
