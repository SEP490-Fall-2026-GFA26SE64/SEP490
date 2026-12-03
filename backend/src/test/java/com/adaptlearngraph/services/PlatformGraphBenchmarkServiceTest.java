package com.adaptlearngraph.services;

import com.adaptlearngraph.config.Rq2BenchmarkSeedBootstrap;
import com.adaptlearngraph.dtos.GraphBenchmarkDto.FixturePreviewItem;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.neo4j.driver.Driver;
import org.springframework.beans.factory.support.StaticListableBeanFactory;

import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

class PlatformGraphBenchmarkServiceTest {

    private PlatformGraphBenchmarkService createService() {
        StaticListableBeanFactory beanFactory = new StaticListableBeanFactory();
        return new PlatformGraphBenchmarkService(beanFactory.getBeanProvider(Driver.class), new ObjectMapper(), true);
    }

    @Test
    void fixturePairsCoverAllEightNeo4jLayersAndBalancedHopsAcrossAllScales() {
        PlatformGraphBenchmarkService service = createService();
        Set<String> allEightLayers = Set.of(
                "Department", "JobPosition", "TargetRole", "Level",
                "Competency", "MicroSkill", "LearningModule", "Certificate"
        );

        for (String scale : List.of("1k", "5k", "10k")) {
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
                    "Scale " + scale + " must cover all 8 Neo4j layers, got: " + observedTypes);

            long crossLayerPairs = pairs.stream()
                    .filter(p -> !p.startType().equals(p.targetType()))
                    .count();
            assertEquals(1000L, crossLayerPairs, "All RQ2 benchmark pairs must traverse across ontology layers");
        }
    }

    @Test
    void expectedRelationshipCountsScaleProportionallyAcrossAllScales() {
        assertEquals(6100L, Rq2BenchmarkSeedBootstrap.expectedRelationshipCount(1000));
        assertEquals(130500L, Rq2BenchmarkSeedBootstrap.expectedRelationshipCount(5000));
        assertEquals(511000L, Rq2BenchmarkSeedBootstrap.expectedRelationshipCount(10000));
    }
}
