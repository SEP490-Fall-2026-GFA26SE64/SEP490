package com.adaptlearngraph.services;

import com.adaptlearngraph.config.Rq2BenchmarkSeedBootstrap;
import com.adaptlearngraph.dtos.GraphBenchmarkDto.BenchmarkRequest;
import com.adaptlearngraph.dtos.GraphBenchmarkDto.EngineMetrics;
import com.adaptlearngraph.dtos.GraphBenchmarkDto.FixturePreviewItem;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.neo4j.driver.Driver;
import org.springframework.beans.factory.support.StaticListableBeanFactory;
import org.springframework.jdbc.core.JdbcTemplate;

import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

class PlatformGraphBenchmarkServiceTest {

    private PlatformGraphBenchmarkService createService() {
        StaticListableBeanFactory beanFactory = new StaticListableBeanFactory();
        return new PlatformGraphBenchmarkService(
                beanFactory.getBeanProvider(Driver.class),
                beanFactory.getBeanProvider(JdbcTemplate.class),
                new ObjectMapper(),
                true
        );
    }

    @Test
    void fixturePairsCoverAllEightNeo4jLayersAndBalancedHopsAcross1kAnd10kScales() {
        PlatformGraphBenchmarkService service = createService();
        Set<String> allEightLayers = Set.of(
                "Department", "JobPosition", "TargetRole", "Level",
                "Competency", "MicroSkill", "LearningModule", "Certificate"
        );

        assertEquals(List.of("1k", "10k"), service.overview().availableScales());

        for (String scale : List.of("1k", "10k")) {
            List<FixturePreviewItem> pairs = service.getFixturePairs(scale, 1, 1000);
            assertEquals(1000, pairs.size(), "Scale " + scale + " must generate exactly 1,000 pairs");

            Map<Integer, Long> byHops = pairs.stream()
                    .collect(Collectors.groupingBy(FixturePreviewItem::hops, Collectors.counting()));
            assertEquals(334L, byHops.get(3), "Scale " + scale + " must have 334 3-hop pairs");
            assertEquals(333L, byHops.get(4), "Scale " + scale + " must have 333 4-hop pairs");
            assertEquals(333L, byHops.get(5), "Scale " + scale + " must have 333 5-hop pairs");

            Set<String> observedTypes = new HashSet<>();
            for (FixturePreviewItem item : pairs) {
                observedTypes.add(item.startType());
                observedTypes.add(item.targetType());
            }
            assertTrue(observedTypes.containsAll(allEightLayers),
                    "Scale " + scale + " must cover all 8 layers, got: " + observedTypes);

            long crossLayerPairs = pairs.stream()
                    .filter(p -> !p.startType().equals(p.targetType()))
                    .count();
            assertEquals(1000L, crossLayerPairs, "All RQ2 benchmark pairs must traverse across ontology layers");
        }
    }

    @Test
    void unsupported5kScaleIsRejected() {
        PlatformGraphBenchmarkService service = createService();
        assertThrows(IllegalArgumentException.class, () ->
                service.runBenchmark(new BenchmarkRequest("5k", 1, 1000, 50, 3, 5, false)));
    }

    @Test
    void computeStatsCalculatesRuntimeMeanMedianAndP95() {
        EngineMetrics stats = PlatformGraphBenchmarkService.computeStats(
                "PostgreSQL", "PostgreSQL 16", 50, List.of(1.0, 2.0, 3.0, 4.0, 10.0));
        assertEquals(20.0, stats.totalRuntimeMs());
        assertEquals(4.0, stats.meanLatencyMs());
        assertEquals(3.0, stats.p50LatencyMs());
        assertEquals(10.0, stats.p95LatencyMs());
        assertEquals(1.0, stats.minLatencyMs());
        assertEquals(10.0, stats.maxLatencyMs());
    }

    @Test
    void expectedRelationshipCountsScaleProportionallyAcross1kAnd10k() {
        assertEquals(6100L, Rq2BenchmarkSeedBootstrap.expectedRelationshipCount(1000));
        assertEquals(511000L, Rq2BenchmarkSeedBootstrap.expectedRelationshipCount(10000));
    }
}
