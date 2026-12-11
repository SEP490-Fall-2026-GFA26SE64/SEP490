package com.adaptlearngraph.exception;

/** Published catalog dependency failure. */
public final class CatalogDependencyUnavailable extends RuntimeException {
    public CatalogDependencyUnavailable(String message, Throwable cause) {
        super(message, cause);
    }
}
