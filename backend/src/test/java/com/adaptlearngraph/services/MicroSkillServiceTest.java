package com.adaptlearngraph.services;

import com.adaptlearngraph.exception.DuplicateMicroSkillException;
import com.adaptlearngraph.dtos.CreateMicroSkillCommand;
import com.adaptlearngraph.dtos.UpdateMicroSkillCommand;
import com.adaptlearngraph.repository.MicroSkillRepository;
import com.adaptlearngraph.entities.domain.MicroSkill;
import com.adaptlearngraph.entities.domain.MicroSkillId;
import com.adaptlearngraph.exception.MicroSkillInUseException;
import com.adaptlearngraph.entities.domain.SkillStatus;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

@DisplayName("REQ-012: MicroSkill Application Service Tests")
class MicroSkillServiceTest {

    private InMemoryMicroSkillRepository repository;
    private MicroSkillService service;

    @BeforeEach
    void setUp() {
        repository = new InMemoryMicroSkillRepository();
        service = new MicroSkillService(repository);
    }

    @Test
    @DisplayName("REQ-012-F01: Creates MicroSkill successfully")
    void createsMicroSkillSuccessfully() {
        CreateMicroSkillCommand command = new CreateMicroSkillCommand(
                "org-1",
                "CYPHER_QUERY",
                "Cypher Query Language",
                "Graph querying language");

        MicroSkill created = service.createMicroSkill(command);

        assertNotNull(created.getId());
        assertEquals("org-1", created.getOrganizationId());
        assertEquals("CYPHER_QUERY", created.getCode());
        assertEquals(SkillStatus.ACTIVE, created.getStatus());
        assertEquals(1, repository.skills.size());
    }

    @Test
    @DisplayName("REQ-012-F01: Rejects duplicate micro-skill code within the same organization with 409 exception")
    void rejectsDuplicateMicroSkillCode() {
        CreateMicroSkillCommand command1 = new CreateMicroSkillCommand(
                "org-1",
                "CYPHER_QUERY",
                "Cypher Query Language",
                "Graph querying language");
        service.createMicroSkill(command1);

        CreateMicroSkillCommand command2 = new CreateMicroSkillCommand(
                "org-1",
                "cypher_query",
                "Duplicate Cypher",
                "Another desc");

        assertThrows(DuplicateMicroSkillException.class, () -> service.createMicroSkill(command2));
    }

    @Test
    @DisplayName("REQ-012-F02: Lists micro-skills scoped to organization")
    void listsMicroSkillsSuccessfully() {
        CreateMicroSkillCommand command = new CreateMicroSkillCommand(
                "org-1",
                "JAVA_CORE",
                "Java Core",
                "Core fundamentals");
        service.createMicroSkill(command);

        List<MicroSkill> result = service.listMicroSkills("org-1");
        assertEquals(1, result.size());
        assertEquals("JAVA_CORE", result.get(0).getCode());
    }

    @Test
    @DisplayName("REQ-012-F03: Updates micro-skill attributes successfully")
    void updatesMicroSkillSuccessfully() {
        CreateMicroSkillCommand createCmd = new CreateMicroSkillCommand(
                "org-1",
                "SPRING_BOOT",
                "Spring Boot",
                "Old description");
        MicroSkill created = service.createMicroSkill(createCmd);

        UpdateMicroSkillCommand updateCmd = new UpdateMicroSkillCommand(
                "org-1",
                created.getId().toString(),
                "Spring Boot 3",
                "Modern Spring Boot 3 framework",
                SkillStatus.ACTIVE);

        MicroSkill updated = service.updateMicroSkill(updateCmd);
        assertEquals("Spring Boot 3", updated.getName());
        assertEquals("Modern Spring Boot 3 framework", updated.getDescription());
    }

    @Test
    @DisplayName("REQ-012-F04: Deletes unused micro-skill successfully")
    void deletesUnusedMicroSkillSuccessfully() {
        CreateMicroSkillCommand createCmd = new CreateMicroSkillCommand(
                "org-1",
                "TO_DELETE",
                "To Delete Skill",
                "Description");
        MicroSkill created = service.createMicroSkill(createCmd);

        service.deleteMicroSkill("org-1", created.getId().toString());
        assertTrue(repository.findById("org-1", created.getId()).isEmpty());
    }

    @Test
    @DisplayName("REQ-012-F04: Rejects deletion when micro-skill has active dependencies with 409 exception")
    void rejectsDeletionWhenReferenced() {
        CreateMicroSkillCommand createCmd = new CreateMicroSkillCommand(
                "org-1",
                "REFERENCED_SKILL",
                "Referenced Skill",
                "Description");
        MicroSkill created = service.createMicroSkill(createCmd);
        repository.dependencyCounts.put(created.getId().toString(), 3);

        assertThrows(MicroSkillInUseException.class,
                () -> service.deleteMicroSkill("org-1", created.getId().toString()));
    }

    @Test
    @DisplayName("Allows editing micro-skill code with uniqueness validation and preserves department/job position scope")
    void allowsEditingCodeWithUniquenessValidationAndPreservesScope() {
        MicroSkill first = service.createMicroSkill(new CreateMicroSkillCommand(
                "org-1", "MS-JUNIT", "Unit Testing", "JUnit 5", null,
                "dept-eng", "Software Engineering", "BE-01", "Backend Engineer"));
        service.createMicroSkill(new CreateMicroSkillCommand(
                "org-1", "MS-DOCKER", "Docker", "Containers", null,
                "dept-eng", "Software Engineering", "BE-01", "Backend Engineer"));

        assertEquals("Software Engineering", first.getDepartmentName());
        assertEquals("Backend Engineer", first.getJobPositionTitle());

        // Duplicate code rejected
        assertThrows(DuplicateMicroSkillException.class, () -> service.updateMicroSkill(new UpdateMicroSkillCommand(
                "org-1", first.getId().toString(), "Unit Testing", "JUnit 5", SkillStatus.ACTIVE,
                null, first.getVersion(), "ms-docker", null, null, null, null)));

        // Unique code accepted and normalized
        MicroSkill renamed = service.updateMicroSkill(new UpdateMicroSkillCommand(
                "org-1", first.getId().toString(), "Unit Testing Updated", "JUnit 5", SkillStatus.ACTIVE,
                null, first.getVersion(), "ms-junit-5", null, null, null, null));
        assertEquals("MS-JUNIT-5", renamed.getCode());
        assertEquals("Software Engineering", renamed.getDepartmentName());
        assertEquals("Backend Engineer", renamed.getJobPositionTitle());
    }

    @Test
    @DisplayName("Enforces 2-128 character bounds on micro-skill name and description")
    void enforcesLengthBoundsOnMicroSkillNameAndDescription() {
        String tooLong = "x".repeat(129);
        String exact128 = "x".repeat(128);

        assertThrows(IllegalArgumentException.class,
                () -> service.createMicroSkill(new CreateMicroSkillCommand("org-1", "MS-B1", "A", "Valid desc")));
        assertThrows(IllegalArgumentException.class,
                () -> service.createMicroSkill(new CreateMicroSkillCommand("org-1", "MS-B2", tooLong, "Valid desc")));
        assertThrows(IllegalArgumentException.class,
                () -> service.createMicroSkill(new CreateMicroSkillCommand("org-1", "MS-B3", "Valid Name", "D")));
        assertThrows(IllegalArgumentException.class,
                () -> service.createMicroSkill(new CreateMicroSkillCommand("org-1", "MS-B4", "Valid Name", tooLong)));

        MicroSkill minValid = service.createMicroSkill(new CreateMicroSkillCommand("org-1", "MS-B5", "Go", "OK"));
        assertEquals("Go", minValid.getName());
        MicroSkill maxValid = service.createMicroSkill(new CreateMicroSkillCommand("org-1", "MS-B6", exact128, exact128));
        assertEquals(128, maxValid.getName().length());
        assertEquals(128, maxValid.getDescription().length());
    }

    private static class InMemoryMicroSkillRepository implements MicroSkillRepository {
        final List<MicroSkill> skills = new ArrayList<>();
        final java.util.Map<String, Integer> dependencyCounts = new java.util.HashMap<>();

        @Override
        public boolean existsByOrganizationIdAndCode(String organizationId, String code) {
            return skills.stream()
                    .anyMatch(s -> s.getOrganizationId().equals(organizationId) && s.getCode().equalsIgnoreCase(code));
        }

        @Override
        public MicroSkill save(MicroSkill microSkill) {
            skills.removeIf(s -> s.getId().equals(microSkill.getId()));
            skills.add(microSkill);
            return microSkill;
        }

        @Override
        public Optional<MicroSkill> findById(String organizationId, MicroSkillId id) {
            return skills.stream()
                    .filter(s -> s.getOrganizationId().equals(organizationId) && s.getId().equals(id))
                    .findFirst();
        }

        @Override
        public Optional<MicroSkill> findByCode(String organizationId, String code) {
            return skills.stream()
                    .filter(s -> s.getOrganizationId().equals(organizationId) && s.getCode().equalsIgnoreCase(code))
                    .findFirst();
        }

        @Override
        public List<MicroSkill> findAll(String organizationId) {
            return skills.stream()
                    .filter(s -> s.getOrganizationId().equals(organizationId))
                    .toList();
        }

        @Override
        public List<MicroSkill> search(String organizationId, String query, SkillStatus status) {
            return skills.stream()
                    .filter(s -> s.getOrganizationId().equals(organizationId))
                    .filter(s -> query == null || query.isBlank()
                            || s.getName().toLowerCase().contains(query.toLowerCase())
                            || s.getCode().toLowerCase().contains(query.toLowerCase()))
                    .filter(s -> status == null || s.getStatus() == status)
                    .toList();
        }

        @Override
        public void delete(String organizationId, MicroSkillId id) {
            skills.removeIf(s -> s.getOrganizationId().equals(organizationId) && s.getId().equals(id));
        }

        @Override
        public int countDependencies(String organizationId, MicroSkillId id) {
            return dependencyCounts.getOrDefault(id.toString(), 0);
        }
    }
}
