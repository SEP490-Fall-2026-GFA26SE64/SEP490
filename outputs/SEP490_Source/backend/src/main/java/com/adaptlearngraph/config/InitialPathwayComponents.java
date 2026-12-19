package com.adaptlearngraph.config;

import org.springframework.core.env.Environment;

/** Shared pathway worker configuration parsing; retired demo factories removed. */
final class InitialPathwayComponents {
    private InitialPathwayComponents() {}

    static String required(Environment env, String name) {
        String value = env.getProperty("pathway.initial." + name);
        if (value == null || value.isBlank()) {
            throw new IllegalArgumentException("Missing pathway configuration");
        }
        return value;
    }

    static int integer(Environment env, String name) {
        return Integer.parseInt(required(env, name));
    }
}
