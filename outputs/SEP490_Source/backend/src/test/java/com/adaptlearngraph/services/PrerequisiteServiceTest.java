package com.adaptlearngraph.services;

import com.adaptlearngraph.dtos.CreatePrerequisiteCommand;
import com.adaptlearngraph.repository.PrerequisiteRepository;
import com.adaptlearngraph.repository.TargetRoleGraphPort;
import com.adaptlearngraph.exception.PrerequisiteCycleException;
import com.adaptlearngraph.entities.domain.PrerequisiteEdge;
import com.adaptlearngraph.entities.domain.RoleGraphSkill;
import com.adaptlearngraph.entities.domain.SkillStatus;
import com.adaptlearngraph.entities.domain.TargetRoleGraph;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

@DisplayName("REQ-018: Prerequisite and Target-Role Graph Service Tests")
class PrerequisiteServiceTest {

    private InMemoryPrerequisiteRepository prerequisiteRepository;
    private InMemoryTargetRoleGraphPort targetRoleGraphPort;
    private PrerequisiteService service;

    @BeforeEach
    void setUp() {
        prerequisiteRepository = new InMemoryPrerequisiteRepository();
        targetRoleGraphPort = new InMemoryTargetRoleGraphPort();
        service = new PrerequisiteService(prerequisiteRepository, targetRoleGraphPort);
    }

    @Test
    @DisplayName("REQ-018-F02: Creates prerequisite relationship successfully")
    void createsPrerequisiteSuccessfully() {
        CreatePrerequisiteCommand cmd = new CreatePrerequisiteCommand("org-1", "skill-java", "skill-spring", "FOUNDATION", "FOUNDATION", SkillStatus.ACTIVE);

        PrerequisiteEdge edge = service.createPrerequisite(cmd);
        assertNotNull(edge);
        assertEquals("skill-java", edge.sourceSkillId());
        assertEquals("skill-spring", edge.targetSkillId());
        assertEquals(com.adaptlearngraph.entities.domain.KnowledgeLevel.FOUNDATION, edge.dependentKnowledgeLevel());
        assertEquals(com.adaptlearngraph.entities.domain.KnowledgeLevel.FOUNDATION, edge.prerequisiteKnowledgeLevel());
        assertEquals(1, prerequisiteRepository.edges.size());
    }

    @Test
    @DisplayName("REQ-018-F02: Rejects self-referencing prerequisite with 400 IllegalArgumentException")
    void rejectsSelfReferencingPrerequisite() {
        CreatePrerequisiteCommand cmd = new CreatePrerequisiteCommand("org-1", "skill-java", "skill-java", "FOUNDATION", "FOUNDATION", SkillStatus.ACTIVE);

        assertThrows(IllegalArgumentException.class, () -> service.createPrerequisite(cmd));
    }

    @Test
    @DisplayName("REQ-018-F02: Rejects invalid dependent and prerequisite knowledge levels")
    void rejectsInvalidKnowledgeLevels() {
        CreatePrerequisiteCommand invalidLow = new CreatePrerequisiteCommand("org-1", "skill-java", "skill-spring", "INVALID", "FOUNDATION", SkillStatus.ACTIVE);
        assertThrows(IllegalArgumentException.class, () -> service.createPrerequisite(invalidLow));

        CreatePrerequisiteCommand invalidHigh = new CreatePrerequisiteCommand("org-1", "skill-java", "skill-spring", "FOUNDATION", "INVALID", SkillStatus.ACTIVE);
        assertThrows(IllegalArgumentException.class, () -> service.createPrerequisite(invalidHigh));
    }

    @Test
    @DisplayName("REQ-018-F02: Anti-cycle guard prevents cyclic dependency A -> B -> C -> A")
    void preventsCyclicDependencies() {
        // Create A -> B
        service.createPrerequisite(new CreatePrerequisiteCommand("org-1", "skill-A", "skill-B", "FOUNDATION", "FOUNDATION", SkillStatus.ACTIVE));
        // Create B -> C
        service.createPrerequisite(new CreatePrerequisiteCommand("org-1", "skill-B", "skill-C", "FOUNDATION", "FOUNDATION", SkillStatus.ACTIVE));

        // Attempt C -> A should be rejected with PrerequisiteCycleException
        CreatePrerequisiteCommand cyclic = new CreatePrerequisiteCommand("org-1", "skill-C", "skill-A", "FOUNDATION", "FOUNDATION", SkillStatus.ACTIVE);
        assertThrows(PrerequisiteCycleException.class, () -> service.createPrerequisite(cyclic));
    }

    @Test
    @DisplayName("REQ-018-F02: Creates prerequisite relationship without knowledge levels successfully")
    void createsSkillToSkillPrerequisiteWithoutLevels() {
        CreatePrerequisiteCommand cmd = new CreatePrerequisiteCommand("org-1", "skill-spring", "skill-java", null, null, SkillStatus.ACTIVE);

        PrerequisiteEdge edge = service.createPrerequisite(cmd);
        assertNotNull(edge);
        assertEquals("skill-spring", edge.sourceSkillId());
        assertEquals("skill-java", edge.targetSkillId());
        assertEquals(null, edge.dependentKnowledgeLevel());
        assertEquals(null, edge.prerequisiteKnowledgeLevel());
        assertEquals(1, prerequisiteRepository.edges.size());
    }

    @Test
    @DisplayName("REQ-018-F02: Rejects self-referencing skill-to-skill prerequisite without knowledge levels")
    void rejectsSelfReferencingSkillToSkillPrerequisite() {
        CreatePrerequisiteCommand cmd = new CreatePrerequisiteCommand("org-1", "skill-java", "skill-java", null, null, SkillStatus.ACTIVE);

        assertThrows(IllegalArgumentException.class, () -> service.createPrerequisite(cmd));
    }

    @Test
    @DisplayName("REQ-018-F02: Deletes prerequisite relationship successfully")
    void deletesPrerequisiteSuccessfully() {
        service.createPrerequisite(new CreatePrerequisiteCommand("org-1", "skill-A", "skill-B", "FOUNDATION", "FOUNDATION", SkillStatus.ACTIVE));
        assertEquals(1, prerequisiteRepository.edges.size());

        service.deletePrerequisite("org-1", "skill-A", "skill-B");
        assertEquals(0, prerequisiteRepository.edges.size());
    }

    @Test
    @DisplayName("REQ-018-F01: Retrieves target role graph with required skills and prerequisites")
    void retrievesTargetRoleGraph() {
        TargetRoleGraph mockGraph = new TargetRoleGraph(
                "role-1",
                "JAVA_DEV",
                "Java Developer",
                "PROFESSIONAL",
                                "ACTIVE",
                List.of(
                        new RoleGraphSkill("skill-java", "JAVA_CORE", "Java Core", 0.8, SkillStatus.ACTIVE),
                        new RoleGraphSkill("skill-spring", "SPRING_BOOT", "Spring Boot", 0.7, SkillStatus.ACTIVE)),
                List.of(new PrerequisiteEdge("skill-java", "JAVA_CORE", "Java Core", "skill-spring", "SPRING_BOOT", "Spring Boot", 0.6, SkillStatus.ACTIVE, Instant.now(), Instant.now())));
        targetRoleGraphPort.graph = mockGraph;

        Optional<TargetRoleGraph> result = service.getTargetRoleGraph("org-1", "role-1");
        assertTrue(result.isPresent());
        assertEquals("JAVA_DEV", result.get().roleCode());
        assertEquals(2, result.get().requiredSkills().size());
        assertEquals(1, result.get().prerequisites().size());
    }

    @Nested
    @DisplayName("Report 5 — UT-WF02-F09: PrerequisiteService.createPrerequisite")
    class UtWf02F09CreatePrerequisite {
        @Test
        void utcid01_and_utcid08_createsValidDirectedPrerequisite() {
            PrerequisiteEdge e1 = service.createPrerequisite(
                    new CreatePrerequisiteCommand("org-1", "MS-DOCKER", "MS-SPRING-WEB", null, null, SkillStatus.ACTIVE));
            assertEquals("MS-DOCKER", e1.sourceSkillId());
            assertEquals("MS-SPRING-WEB", e1.targetSkillId());

            prerequisiteRepository.edges.clear();
            PrerequisiteEdge e8 = service.createPrerequisite(
                    new CreatePrerequisiteCommand("org-1", "MS-SPRING-WEB", "MS-DOCKER", null, null, SkillStatus.ACTIVE));
            assertEquals("MS-SPRING-WEB", e8.sourceSkillId());
            assertEquals("MS-DOCKER", e8.targetSkillId());
        }

        @Test
        void utcid02_rejectsCycle() {
            service.createPrerequisite(new CreatePrerequisiteCommand("org-1", "MS-DOCKER", "MS-SPRING-WEB", null, null, SkillStatus.ACTIVE));
            PrerequisiteCycleException ex = assertThrows(PrerequisiteCycleException.class,
                    () -> service.createPrerequisite(new CreatePrerequisiteCommand("org-1", "MS-SPRING-WEB", "MS-DOCKER", null, null, SkillStatus.ACTIVE)));
            assertEquals("This prerequisite creates a cycle", ex.getMessage());
        }

        @Test
        void utcid03_and_utcid04_rejectsSelfLoop() {
            IllegalArgumentException ex3 = assertThrows(IllegalArgumentException.class,
                    () -> service.createPrerequisite(new CreatePrerequisiteCommand("org-1", "MS-DOCKER", "MS-DOCKER", null, null, SkillStatus.ACTIVE)));
            assertEquals("Self-referencing prerequisite is not allowed: a micro-skill cannot be a prerequisite of itself.", ex3.getMessage());

            IllegalArgumentException ex4 = assertThrows(IllegalArgumentException.class,
                    () -> service.createPrerequisite(new CreatePrerequisiteCommand("org-1", "MS-SPRING-WEB", "MS-SPRING-WEB", null, null, SkillStatus.ACTIVE)));
            assertEquals("Self-referencing prerequisite is not allowed: a micro-skill cannot be a prerequisite of itself.", ex4.getMessage());
        }

        @Test
        void utcid05_and_utcid06_rejectsBlankSourceOrTargetSkill() {
            assertThrows(IllegalArgumentException.class,
                    () -> service.createPrerequisite(new CreatePrerequisiteCommand("org-1", "", "MS-SPRING-WEB", null, null, SkillStatus.ACTIVE)));
            assertThrows(IllegalArgumentException.class,
                    () -> service.createPrerequisite(new CreatePrerequisiteCommand("org-1", "MS-DOCKER", "", null, null, SkillStatus.ACTIVE)));
        }

        @Test
        void utcid07_rejectsDuplicatePrerequisiteEdge() {
            service.createPrerequisite(new CreatePrerequisiteCommand("org-1", "MS-DOCKER", "MS-SPRING-WEB", null, null, SkillStatus.ACTIVE));
            IllegalArgumentException ex = assertThrows(IllegalArgumentException.class,
                    () -> service.createPrerequisite(new CreatePrerequisiteCommand("org-1", "MS-DOCKER", "MS-SPRING-WEB", null, null, SkillStatus.ACTIVE)));
            assertEquals("Duplicate prerequisite relationship", ex.getMessage());
        }
    }

    @Nested
    @DisplayName("Report 5 — UT-WF02-F18: PrerequisiteService.getTargetRoleGraph")
    class UtWf02F18GetTargetRoleGraph {
        @Test
        void utcid01_returnsGraphWithSkillsAndPrerequisites() {
            targetRoleGraphPort.graphsByTenantAndRole.put("org-1:role-pub-1", new TargetRoleGraph(
                    "role-pub-1", "DEVOPS-ENG", "DevOps Engineer", "ENGINEERING", "PUBLISHED",
                    List.of(new RoleGraphSkill("ms-a", "MS-A", "Skill A", 0.8, SkillStatus.ACTIVE)),
                    List.of(new PrerequisiteEdge("ms-a", "MS-A", "Skill A", "ms-b", "MS-B", "Skill B", 0.6, SkillStatus.ACTIVE, Instant.now(), Instant.now()))));
            Optional<TargetRoleGraph> result = service.getTargetRoleGraph("org-1", "role-pub-1");
            assertTrue(result.isPresent());
            assertEquals(1, result.get().requiredSkills().size());
            assertEquals(1, result.get().prerequisites().size());
        }

        @Test
        void utcid02_and_utcid03_returnsGraphWithEmptyPrereqsOrEmptySkills() {
            targetRoleGraphPort.graphsByTenantAndRole.put("org-1:role-no-prereq", new TargetRoleGraph(
                    "role-no-prereq", "R2", "Role 2", "ENG", "PUBLISHED",
                    List.of(new RoleGraphSkill("ms-a", "MS-A", "Skill A", 0.8, SkillStatus.ACTIVE)), List.of()));
            targetRoleGraphPort.graphsByTenantAndRole.put("org-1:role-empty", new TargetRoleGraph(
                    "role-empty", "R3", "Role 3", "ENG", "PUBLISHED", List.of(), List.of()));

            Optional<TargetRoleGraph> r2 = service.getTargetRoleGraph("org-1", "role-no-prereq");
            assertTrue(r2.isPresent());
            assertTrue(r2.get().prerequisites().isEmpty());

            Optional<TargetRoleGraph> r3 = service.getTargetRoleGraph("org-1", "role-empty");
            assertTrue(r3.isPresent());
            assertTrue(r3.get().requiredSkills().isEmpty());
        }

        @Test
        void utcid04_and_utcid05_returnsEmptyWhenMissingOrCrossTenant() {
            targetRoleGraphPort.graphsByTenantAndRole.put("org-1:role-pub-1", new TargetRoleGraph(
                    "role-pub-1", "DEVOPS-ENG", "DevOps Engineer", "ENG", "PUBLISHED", List.of(), List.of()));
            assertTrue(service.getTargetRoleGraph("org-1", "role-nonexistent").isEmpty());
            assertTrue(service.getTargetRoleGraph("org-other", "role-pub-1").isEmpty());
        }

        @Test
        void utcid06_and_utcid07_nullOrganizationIdOrRoleIdThrowsNullPointer() {
            NullPointerException ex6 = assertThrows(NullPointerException.class,
                    () -> service.getTargetRoleGraph(null, "role-pub-1"));
            assertEquals("organizationId cannot be null", ex6.getMessage());

            NullPointerException ex7 = assertThrows(NullPointerException.class,
                    () -> service.getTargetRoleGraph("org-1", null));
            assertEquals("roleId cannot be null", ex7.getMessage());
        }
    }

    @Nested
    @DisplayName("Report 5 — UT-WF02-F19: PrerequisiteService.createPrerequisite (Explore Graph Direct Micro-Skill Linking)")
    class UtWf02F19CreatePrerequisiteExploreGraph {
        @Test
        void utcid01_createsDirectSkillPrerequisiteWithoutKnowledgeLevels() {
            PrerequisiteEdge e = service.createPrerequisite(
                    new CreatePrerequisiteCommand("org-1", "ms-a", "ms-b", null, null, SkillStatus.ACTIVE));
            assertEquals("ms-a", e.sourceSkillId());
            assertEquals("ms-b", e.targetSkillId());
            assertEquals(null, e.dependentKnowledgeLevel());
            assertEquals(null, e.prerequisiteKnowledgeLevel());
        }

        @Test
        void utcid02_chainsDirectSkillPrerequisiteInAcyclicGraph() {
            service.createPrerequisite(new CreatePrerequisiteCommand("org-1", "ms-a", "ms-b", null, null, SkillStatus.ACTIVE));
            PrerequisiteEdge e = service.createPrerequisite(
                    new CreatePrerequisiteCommand("org-1", "ms-b", "ms-c", null, null, SkillStatus.ACTIVE));
            assertEquals("ms-b", e.sourceSkillId());
            assertEquals("ms-c", e.targetSkillId());
        }

        @Test
        void utcid03_rejectsCycle() {
            service.createPrerequisite(new CreatePrerequisiteCommand("org-1", "ms-b", "ms-a", null, null, SkillStatus.ACTIVE));
            PrerequisiteCycleException ex = assertThrows(PrerequisiteCycleException.class,
                    () -> service.createPrerequisite(new CreatePrerequisiteCommand("org-1", "ms-a", "ms-b", null, null, SkillStatus.ACTIVE)));
            assertEquals("This prerequisite creates a cycle", ex.getMessage());
        }

        @Test
        void utcid04_rejectsSelfLoop() {
            IllegalArgumentException ex = assertThrows(IllegalArgumentException.class,
                    () -> service.createPrerequisite(new CreatePrerequisiteCommand("org-1", "ms-a", "ms-a", null, null, SkillStatus.ACTIVE)));
            assertEquals("Self-referencing prerequisite is not allowed: a micro-skill cannot be a prerequisite of itself.", ex.getMessage());
        }

        @Test
        void utcid05_rejectsBlankOrMissingSkill() {
            IllegalArgumentException ex = assertThrows(IllegalArgumentException.class,
                    () -> service.createPrerequisite(new CreatePrerequisiteCommand("org-1", "", "ms-b", null, null, SkillStatus.ACTIVE)));
            assertEquals("Select an owned active approved skill", ex.getMessage());
        }

        @Test
        void utcid06_rejectsDuplicateEdge() {
            service.createPrerequisite(new CreatePrerequisiteCommand("org-1", "ms-a", "ms-b", null, null, SkillStatus.ACTIVE));
            IllegalArgumentException ex = assertThrows(IllegalArgumentException.class,
                    () -> service.createPrerequisite(new CreatePrerequisiteCommand("org-1", "ms-a", "ms-b", null, null, SkillStatus.ACTIVE)));
            assertEquals("Duplicate prerequisite relationship", ex.getMessage());
        }
    }

    private static class InMemoryPrerequisiteRepository implements PrerequisiteRepository {
        final List<PrerequisiteEdge> edges = new ArrayList<>();

        @Override
        public List<PrerequisiteEdge> findAll(String organizationId) {
            return List.copyOf(edges);
        }

        @Override
        public List<PrerequisiteEdge> findForRole(String organizationId, String roleId) {
            return List.copyOf(edges);
        }

        @Override
        public boolean hasPath(String organizationId, String fromSkillId, String toSkillId) {
            if (fromSkillId.equals(toSkillId)) {
                return true;
            }
            for (PrerequisiteEdge edge : edges) {
                if (edge.sourceSkillId().equals(fromSkillId)) {
                    if (edge.targetSkillId().equals(toSkillId) || hasPath(organizationId, edge.targetSkillId(), toSkillId)) {
                        return true;
                    }
                }
            }
            return false;
        }

        @Override
        public PrerequisiteEdge savePrerequisite(String organizationId, String sourceSkillId, String targetSkillId, double minMastery, SkillStatus status) {
            deletePrerequisite(organizationId, sourceSkillId, targetSkillId);
            Instant now = Instant.now();
            PrerequisiteEdge edge = new PrerequisiteEdge(
                    sourceSkillId, sourceSkillId, sourceSkillId,
                    targetSkillId, targetSkillId, targetSkillId,
                    minMastery, status != null ? status : SkillStatus.ACTIVE,
                    now, now);
            edges.add(edge);
            return edge;
        }

        @Override
        public PrerequisiteEdge savePrerequisite(String organizationId, String sourceSkillId, String targetSkillId,
                com.adaptlearngraph.entities.domain.KnowledgeLevel dependentLevel,
                com.adaptlearngraph.entities.domain.KnowledgeLevel prerequisiteLevel, SkillStatus status) {
            if (sourceSkillId == null || sourceSkillId.isBlank() || targetSkillId == null || targetSkillId.isBlank()) {
                throw new IllegalArgumentException("Select an owned active approved skill");
            }
            var existingPairs = edges.stream()
                    .map(e -> new com.adaptlearngraph.entities.domain.PrerequisiteRules.Pair(
                            e.sourceSkillId(), e.dependentKnowledgeLevel(), e.targetSkillId(), e.prerequisiteKnowledgeLevel()))
                    .toList();
            com.adaptlearngraph.entities.domain.PrerequisiteRules.assertAddition(
                    existingPairs,
                    new com.adaptlearngraph.entities.domain.PrerequisiteRules.Pair(
                            sourceSkillId, dependentLevel, targetSkillId, prerequisiteLevel));
            var edge = new PrerequisiteEdge(sourceSkillId, sourceSkillId, sourceSkillId, targetSkillId, targetSkillId,
                    targetSkillId, 0, status, Instant.now(), Instant.now(), dependentLevel, prerequisiteLevel);
            edges.add(edge);
            return edge;
        }

        @Override
        public void deletePrerequisite(String organizationId, String sourceSkillId, String targetSkillId) {
            edges.removeIf(e -> e.sourceSkillId().equals(sourceSkillId) && e.targetSkillId().equals(targetSkillId));
        }
    }

    private static class InMemoryTargetRoleGraphPort implements TargetRoleGraphPort {
        TargetRoleGraph graph;
        final java.util.Map<String, TargetRoleGraph> graphsByTenantAndRole = new java.util.HashMap<>();

        @Override
        public Optional<TargetRoleGraph> findTargetRoleGraph(String organizationId, String roleId) {
            if (!graphsByTenantAndRole.isEmpty()) {
                return Optional.ofNullable(graphsByTenantAndRole.get(organizationId + ":" + roleId));
            }
            return Optional.ofNullable(graph);
        }
    }
}
