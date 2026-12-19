package com.adaptlearngraph.entities.domain;

import java.util.Map;
import java.util.Objects;
import java.util.UUID;

/** Published catalog values retained by the current Role flow; no IRT configuration. */
public final class AdaptiveBlueprint {
    private AdaptiveBlueprint() {}

    public record Scope(UUID organizationId, String jobPositionId) {
        public Scope {
            organizationId = id(organizationId);
            jobPositionId = text(jobPositionId);
        }
    }

    public record SkillSnapshot(String name, String catalogVersion) {
        public SkillSnapshot {
            name = text(name);
            catalogVersion = text(catalogVersion);
        }
    }

    /** Map keys are stable MicroSkill IDs, deduplicated within this active role. */
    public record RoleSnapshot(String name, String catalogVersion, Map<String, SkillSnapshot> skills) {
        public RoleSnapshot {
            name = text(name);
            catalogVersion = text(catalogVersion);
            skills = Map.copyOf(skills);
            skills.keySet().forEach(AdaptiveBlueprint::identifier);
            if (skills.isEmpty()) {
                throw new IllegalArgumentException("Role skills are required");
            }
        }
    }

    private static String text(String value) {
        if (value == null || value.isBlank()) {
            throw new IllegalArgumentException("Text is required");
        }
        return value.strip();
    }

    private static void identifier(String value) {
        if (!text(value).equals(value)) {
            throw new IllegalArgumentException("ID must be canonical");
        }
    }

    private static UUID id(UUID value) {
        Objects.requireNonNull(value, "id");
        if (value.equals(new UUID(0, 0))) {
            throw new IllegalArgumentException("ID must not be nil");
        }
        return value;
    }
}
