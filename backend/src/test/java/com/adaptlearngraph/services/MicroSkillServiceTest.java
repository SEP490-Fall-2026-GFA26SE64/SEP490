package com.adaptlearngraph.services;

import com.adaptlearngraph.exception.DuplicateMicroSkillException;
import com.adaptlearngraph.dtos.CreateMicroSkillCommand;
import com.adaptlearngraph.dtos.UpdateMicroSkillCommand;
import com.adaptlearngraph.repository.MicroSkillRepository;
import com.adaptlearngraph.entities.domain.MicroSkill;
import com.adaptlearngraph.entities.domain.MicroSkillId;
import com.adaptlearngraph.exception.MicroSkillInUseException;
import com.adaptlearngraph.entities.domain.SkillProvision;
import com.adaptlearngraph.entities.domain.SkillStatus;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;

import java.util.ArrayList;
import java.util.List;
import java.util.NoSuchElementException;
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

    @Nested
    @DisplayName("Report 5 — UT-WF02-F05: MicroSkillService.createMicroSkill")
    class UtWf02F05CreateMicroSkill {
        private static final String VALID_DESC =
                "Topics, partitions, consumer groups, offset management, retries and dead-letter topics with Spring for Apache Kafka.";
        private static final String MAX_128_NAME = "x".repeat(128);
        private static final String MAX_128_DESC = "d".repeat(128);

        @Test
        void utcid01_createsValidMicroSkill() {
            MicroSkill created = service.createMicroSkill(new CreateMicroSkillCommand(
                    "org-1", "MS-KAFKA", "Apache Kafka Producers & Consumers", VALID_DESC, SkillProvision.empty(),
                    "dept-eng", "Engineering", "JP-BE", "Backend Engineer"));
            assertEquals("MS-KAFKA", created.getCode());
            assertEquals(SkillStatus.ACTIVE, created.getStatus());
        }

        @Test
        void utcid02_rejectsDuplicateCode() {
            service.createMicroSkill(new CreateMicroSkillCommand("org-1", "MS-KAFKA", "Kafka", VALID_DESC));
            DuplicateMicroSkillException ex = assertThrows(DuplicateMicroSkillException.class,
                    () -> service.createMicroSkill(new CreateMicroSkillCommand("org-1", "MS-KAFKA", "Apache Kafka Producers & Consumers", VALID_DESC)));
            assertEquals("Micro-skill with code 'MS-KAFKA' already exists in organization 'org-1'", ex.getMessage());
        }

        @Test
        void utcid03_rejectsBlankCode() {
            IllegalArgumentException ex = assertThrows(IllegalArgumentException.class,
                    () -> service.createMicroSkill(new CreateMicroSkillCommand("org-1", "", "Apache Kafka Producers & Consumers", VALID_DESC)));
            assertEquals("code cannot be blank", ex.getMessage());
        }

        @Test
        void utcid04_minBoundaryName2Chars() {
            MicroSkill created = service.createMicroSkill(new CreateMicroSkillCommand("org-1", "MS-KAFKA", "Py", VALID_DESC));
            assertEquals("Py", created.getName());
        }

        @Test
        void utcid05_blankNameThrowsIllegalArgument() {
            IllegalArgumentException ex = assertThrows(IllegalArgumentException.class,
                    () -> service.createMicroSkill(new CreateMicroSkillCommand("org-1", "MS-KAFKA", "", VALID_DESC)));
            assertEquals("Micro-skill name must be between 2 and 128 characters.", ex.getMessage());
        }

        @Test
        void utcid06_maxBoundaryName128Chars() {
            MicroSkill created = service.createMicroSkill(new CreateMicroSkillCommand("org-1", "MS-KAFKA", MAX_128_NAME, VALID_DESC));
            assertEquals(128, created.getName().length());
        }

        @Test
        void utcid07_blankDescriptionThrowsIllegalArgument() {
            IllegalArgumentException ex = assertThrows(IllegalArgumentException.class,
                    () -> service.createMicroSkill(new CreateMicroSkillCommand("org-1", "MS-KAFKA", "Apache Kafka Producers & Consumers", "")));
            assertEquals("Micro-skill description must be between 2 and 128 characters.", ex.getMessage());
        }

        @Test
        void utcid08_maxBoundaryDescription128Chars() {
            MicroSkill created = service.createMicroSkill(new CreateMicroSkillCommand("org-1", "MS-KAFKA", "Apache Kafka Producers & Consumers", MAX_128_DESC));
            assertEquals(128, created.getDescription().length());
        }

        @Test
        void utcid09_and_utcid10_createsWithNullScopeAndEmptyProvision() {
            MicroSkill s9 = service.createMicroSkill(new CreateMicroSkillCommand("org-1", "MS-KAFKA-9", "Apache Kafka", VALID_DESC, SkillProvision.empty(), null, null, null, null));
            assertNotNull(s9.getId());
            MicroSkill s10 = service.createMicroSkill(new CreateMicroSkillCommand("org-1", "MS-KAFKA-10", "Apache Kafka", VALID_DESC, SkillProvision.empty(), "dept-eng", "Eng", "JP-BE", "BE"));
            assertNotNull(s10.getId());
        }
    }

    @Nested
    @DisplayName("Report 5 — UT-WF02-F06: MicroSkillService.updateMicroSkill")
    class UtWf02F06UpdateMicroSkill {
        private static final String VALID_DESC =
                "Topics, partitions, consumer groups, offset management, retries and dead-letter topics with Spring for Apache Kafka.";
        private MicroSkill existing;

        @BeforeEach
        void seed() {
            existing = service.createMicroSkill(new CreateMicroSkillCommand("org-1", "MS-ORIG", "Original Skill", VALID_DESC));
        }

        @Test
        void utcid01_updatesValidFields() {
            MicroSkill u = service.updateMicroSkill(new UpdateMicroSkillCommand(
                    "org-1", existing.getId().toString(), "Apache Kafka Producers & Consumers", VALID_DESC, SkillStatus.ACTIVE,
                    SkillProvision.empty(), existing.getVersion(), "MS-KAFKA", null, null, null, null));
            assertEquals("MS-KAFKA", u.getCode());
        }

        @Test
        void utcid02_rejectsDuplicateCode() {
            service.createMicroSkill(new CreateMicroSkillCommand("org-1", "MS-KAFKA", "Other", VALID_DESC));
            DuplicateMicroSkillException ex = assertThrows(DuplicateMicroSkillException.class,
                    () -> service.updateMicroSkill(new UpdateMicroSkillCommand(
                            "org-1", existing.getId().toString(), "Apache Kafka Producers & Consumers", VALID_DESC, SkillStatus.ACTIVE,
                            SkillProvision.empty(), existing.getVersion(), "MS-KAFKA", null, null, null, null)));
            assertEquals("Micro-skill with code 'MS-KAFKA' already exists in organization 'org-1'", ex.getMessage());
        }

        @Test
        void utcid03_rejectsInvalidCodePattern() {
            IllegalArgumentException ex = assertThrows(IllegalArgumentException.class,
                    () -> service.updateMicroSkill(new UpdateMicroSkillCommand(
                            "org-1", existing.getId().toString(), "Apache Kafka Producers & Consumers", VALID_DESC, SkillStatus.ACTIVE,
                            SkillProvision.empty(), existing.getVersion(), "!", null, null, null, null)));
            assertEquals("Micro-skill code must be 2-64 characters and only contain letters, numbers, hyphens, and underscores.", ex.getMessage());
        }

        @Test
        void utcid04_minBoundaryName2Chars() {
            MicroSkill u = service.updateMicroSkill(new UpdateMicroSkillCommand(
                    "org-1", existing.getId().toString(), "Py", VALID_DESC, SkillStatus.ACTIVE,
                    SkillProvision.empty(), existing.getVersion(), "MS-KAFKA", null, null, null, null));
            assertEquals("Py", u.getName());
        }

        @Test
        void utcid05_blankNameThrowsIllegalArgument() {
            IllegalArgumentException ex = assertThrows(IllegalArgumentException.class,
                    () -> service.updateMicroSkill(new UpdateMicroSkillCommand(
                            "org-1", existing.getId().toString(), "", VALID_DESC, SkillStatus.ACTIVE,
                            SkillProvision.empty(), existing.getVersion(), "MS-KAFKA", null, null, null, null)));
            assertEquals("Micro-skill name must be between 2 and 128 characters.", ex.getMessage());
        }

        @Test
        void utcid06_maxBoundaryName128Chars() {
            MicroSkill u = service.updateMicroSkill(new UpdateMicroSkillCommand(
                    "org-1", existing.getId().toString(), "x".repeat(128), VALID_DESC, SkillStatus.ACTIVE,
                    SkillProvision.empty(), existing.getVersion(), "MS-KAFKA", null, null, null, null));
            assertEquals(128, u.getName().length());
        }

        @Test
        void utcid07_blankDescriptionThrowsIllegalArgument() {
            IllegalArgumentException ex = assertThrows(IllegalArgumentException.class,
                    () -> service.updateMicroSkill(new UpdateMicroSkillCommand(
                            "org-1", existing.getId().toString(), "Apache Kafka Producers & Consumers", "", SkillStatus.ACTIVE,
                            SkillProvision.empty(), existing.getVersion(), "MS-KAFKA", null, null, null, null)));
            assertEquals("Micro-skill description must be between 2 and 128 characters.", ex.getMessage());
        }

        @Test
        void utcid08_maxBoundaryDescription128Chars() {
            MicroSkill u = service.updateMicroSkill(new UpdateMicroSkillCommand(
                    "org-1", existing.getId().toString(), "Apache Kafka Producers & Consumers", "d".repeat(128), SkillStatus.ACTIVE,
                    SkillProvision.empty(), existing.getVersion(), "MS-KAFKA", null, null, null, null));
            assertEquals(128, u.getDescription().length());
        }

        @Test
        void utcid09_and_utcid10_nullVersionOrNullProvisionSucceeds() {
            MicroSkill u9 = service.updateMicroSkill(new UpdateMicroSkillCommand(
                    "org-1", existing.getId().toString(), "Apache Kafka", VALID_DESC, SkillStatus.ACTIVE,
                    null, null, "MS-KAFKA", null, null, null, null));
            assertEquals("MS-KAFKA", u9.getCode());
            MicroSkill u10 = service.updateMicroSkill(new UpdateMicroSkillCommand(
                    "org-1", existing.getId().toString(), "Apache Kafka", VALID_DESC, SkillStatus.ACTIVE,
                    null, u9.getVersion(), "MS-KAFKA", null, null, null, null));
            assertEquals("MS-KAFKA", u10.getCode());
        }
    }

    @Nested
    @DisplayName("Report 5 — UT-WF02-F07: MicroSkillService.deleteMicroSkill")
    class UtWf02F07DeleteMicroSkill {
        @Test
        void utcid01_deletesUnreferencedSkill() {
            MicroSkill skill = service.createMicroSkill(new CreateMicroSkillCommand("org-1", "MS-KAFKA", "Kafka", "Valid desc"));
            service.deleteMicroSkill("org-1", skill.getId().toString());
            assertTrue(repository.findById("org-1", skill.getId()).isEmpty());
        }

        @Test
        void utcid02_missingSkillThrowsNoSuchElement() {
            String missingId = "99999999-9999-9999-9999-999999999999";
            NoSuchElementException ex = assertThrows(NoSuchElementException.class,
                    () -> service.deleteMicroSkill("org-1", missingId));
            assertEquals("MicroSkill not found with id: " + missingId, ex.getMessage());
        }

        @Test
        void utcid03_04_05_referencedSkillThrowsMicroSkillInUse() {
            MicroSkill skill = service.createMicroSkill(new CreateMicroSkillCommand("org-1", "MS-KAFKA", "Kafka", "Valid desc"));
            repository.dependencyDescriptions.put(skill.getId().toString(),
                    List.of("TargetRole: DEVOPS-ENG", "Prerequisite: MS-DOCKER"));
            MicroSkillInUseException ex = assertThrows(MicroSkillInUseException.class,
                    () -> service.deleteMicroSkill("org-1", skill.getId().toString()));
            assertEquals("Cannot delete micro-skill MS-KAFKA because it is still referenced by: TargetRole: DEVOPS-ENG; Prerequisite: MS-DOCKER. Remove these references first.",
                    ex.getMessage());
        }

        @Test
        void utcid06_nullOrganizationIdThrowsNullPointer() {
            MicroSkill skill = service.createMicroSkill(new CreateMicroSkillCommand("org-1", "MS-KAFKA", "Kafka", "Valid desc"));
            NullPointerException ex = assertThrows(NullPointerException.class,
                    () -> service.deleteMicroSkill(null, skill.getId().toString()));
            assertEquals("organizationId cannot be null", ex.getMessage());
        }
    }

    @Nested
    @DisplayName("Report 5 — UT-WF02-F08: MicroSkillService.searchMicroSkills")
    class UtWf02F08SearchMicroSkills {
        @BeforeEach
        void seed() {
            service.createMicroSkill(new CreateMicroSkillCommand("org-1", "MS-KAFKA", "Apache Kafka Producers & Consumers",
                    "Topics, partitions, consumer groups, offset management, retries and dead-letter topics with Spring for Apache Kafka."));
        }

        @Test
        void utcid01_matchesByCode() {
            assertEquals(1, service.searchMicroSkills("org-1", "MS-KAFKA", null).size());
        }

        @Test
        void utcid02_03_04_nonMatchingQueryReturnsEmpty() {
            assertTrue(service.searchMicroSkills("org-1", "MS-INVALID99", null).isEmpty());
            assertTrue(service.searchMicroSkills("org-1", "Invalid name", null).isEmpty());
            assertTrue(service.searchMicroSkills("org-1", "Invalid description", null).isEmpty());
        }

        @Test
        void utcid05_and_utcid06_filtersByStatusAndNullQuery() {
            assertEquals(1, service.searchMicroSkills("org-1", "MS-KAFKA", SkillStatus.ACTIVE).size());
            assertTrue(service.searchMicroSkills("org-1", null, SkillStatus.RETIRED).isEmpty());
            assertEquals(1, service.searchMicroSkills("org-1", null, SkillStatus.ACTIVE).size());
        }

        @Test
        void utcid07_nullOrganizationIdThrowsNullPointer() {
            NullPointerException ex = assertThrows(NullPointerException.class,
                    () -> service.searchMicroSkills(null, "MS-KAFKA", null));
            assertEquals("organizationId cannot be null", ex.getMessage());
        }
    }

    private static class InMemoryMicroSkillRepository implements MicroSkillRepository {
        final List<MicroSkill> skills = new ArrayList<>();
        final java.util.Map<String, Integer> dependencyCounts = new java.util.HashMap<>();
        final java.util.Map<String, List<String>> dependencyDescriptions = new java.util.HashMap<>();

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
            List<String> desc = dependencyDescriptions.get(id.toString());
            if (desc != null && !desc.isEmpty()) {
                return desc.size();
            }
            return dependencyCounts.getOrDefault(id.toString(), 0);
        }

        @Override
        public List<String> describeDependencies(String organizationId, MicroSkillId id) {
            List<String> desc = dependencyDescriptions.get(id.toString());
            if (desc != null) {
                return desc;
            }
            int count = dependencyCounts.getOrDefault(id.toString(), 0);
            if (count <= 0) {
                return List.of();
            }
            return List.of(count + " active reference(s)");
        }
    }
}
