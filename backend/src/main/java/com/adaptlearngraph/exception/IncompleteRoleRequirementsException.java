package com.adaptlearngraph.exception;

import java.util.List;

/** Publication requires explicit skill requirements for every member level. */
public final class IncompleteRoleRequirementsException extends IllegalArgumentException {
    private final List<String> levels;

    public IncompleteRoleRequirementsException(List<String> levels) {
        this(levels, "Complete skill requirements for these Role levels: " + String.join(", ", levels));
    }

    public IncompleteRoleRequirementsException(List<String> levels, String message) {
        super(message);
        this.levels = List.copyOf(levels);
    }

    public List<String> getLevels() { return levels; }
}
