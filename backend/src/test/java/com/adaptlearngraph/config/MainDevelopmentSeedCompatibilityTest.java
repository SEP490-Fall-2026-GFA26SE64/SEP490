package com.adaptlearngraph.config;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;
final class MainDevelopmentSeedCompatibilityTest {
    @Test void securityTechnicalProvenanceKeepsItsPersistedPinAfterWireRename() {
        assertEquals("a568862528dad99c9c010cc360fbf5d551265f49c677594d0cd697d98b74c2bf",MainDevelopmentBankSeed.projectionHash("OCC-15-1212.00"));
        var manifest=MainDevelopmentBankSeed.projectedManifest("OCC-15-1212.00");
        assertEquals("OCC-15-1212.00",manifest.path("jobPositionId").asText());
        assertFalse(manifest.has("occupationId"));
    }
}
