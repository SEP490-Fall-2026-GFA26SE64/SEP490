package com.adaptlearngraph.services;

import com.adaptlearngraph.entities.domain.CompetencyRecord;
import com.adaptlearngraph.exception.DuplicateCompetencyException;
import com.adaptlearngraph.repository.CompetencyRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;

import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

@DisplayName("REQ-002: Competency Service Tests")
class CompetencyServiceTest {

    private InMemoryCompetencyRepository repository;
    private CompetencyService service;

    @BeforeEach
    void setUp() {
        repository = new InMemoryCompetencyRepository();
        service = new CompetencyService(repository);
    }

    @Test
    @DisplayName("Creates competency successfully when code is unique")
    void createsCompetencySuccessfully() {
        CompetencyRecord created = service.createCompetency(
                "org-1",
                "COMP-AI-01",
                "Machine Learning",
                "ML fundamentals",
                List.of(),
                null
        );

        assertNotNull(created.id());
        assertEquals("COMP-AI-01", created.code());
        assertEquals("Machine Learning", created.name());
        assertEquals(1, repository.competencies.size());
    }

    @Test
    @DisplayName("Rejects duplicate competency code in the same organization")
    void rejectsDuplicateCompetencyCode() {
        service.createCompetency(
                "org-1",
                "COMP-AI-01",
                "Machine Learning",
                "ML fundamentals",
                List.of(),
                null
        );

        DuplicateCompetencyException ex = assertThrows(
                DuplicateCompetencyException.class,
                () -> service.createCompetency(
                        "org-1",
                        "comp-ai-01",
                        "ML Advanced",
                        "Another ML competency",
                        List.of(),
                        null
                )
        );

        assertEquals("org-1", ex.getOrganizationId());
        assertEquals("COMP-AI-01", ex.getCode());
        assertEquals(1, repository.competencies.size());
    }

    @Test
    @DisplayName("Rejects updating competency to a code that already belongs to another competency")
    void rejectsUpdatingToDuplicateCode() {
        CompetencyRecord comp1 = service.createCompetency("org-1", "COMP-01", "Comp 1", "Desc 1", List.of(), null);
        CompetencyRecord comp2 = service.createCompetency("org-1", "COMP-02", "Comp 2", "Desc 2", List.of(), null);

        assertThrows(
                DuplicateCompetencyException.class,
                () -> service.updateCompetency("org-1", comp2.id(), "COMP-01", "Comp 2 Updated", "Desc 2", List.of())
        );
    }

    @Test
    @DisplayName("Enforces 2-128 character bounds on competency name and description")
    void enforcesLengthBoundsOnCompetencyNameAndDescription() {
        String tooLong = "x".repeat(129);
        String exact128 = "x".repeat(128);

        assertThrows(IllegalArgumentException.class,
                () -> service.createCompetency("org-1", "COMP-B1", "A", "Valid desc", List.of(), null));
        assertThrows(IllegalArgumentException.class,
                () -> service.createCompetency("org-1", "COMP-B2", tooLong, "Valid desc", List.of(), null));
        assertThrows(IllegalArgumentException.class,
                () -> service.createCompetency("org-1", "COMP-B3", "Valid name", "D", List.of(), null));
        assertThrows(IllegalArgumentException.class,
                () -> service.createCompetency("org-1", "COMP-B4", "Valid name", tooLong, List.of(), null));

        CompetencyRecord minValid = service.createCompetency("org-1", "COMP-B5", "AI", "OK", List.of(), null);
        assertEquals("AI", minValid.name());
        CompetencyRecord maxValid = service.createCompetency("org-1", "COMP-B6", exact128, exact128, List.of(), null);
        assertEquals(128, maxValid.name().length());
        assertEquals(128, maxValid.description().length());
    }

    @Test
    @DisplayName("Allows updating competency while preserving its own code")
    void allowsUpdatingCompetencyPreservingOwnCode() {
        CompetencyRecord comp1 = service.createCompetency("org-1", "COMP-01", "Comp 1", "Desc 1", List.of(), null);

        CompetencyRecord updated = service.updateCompetency(
                "org-1", comp1.id(), "COMP-01", "Comp 1 Renamed", "Updated Desc", List.of()
        );

        assertEquals("COMP-01", updated.code());
        assertEquals("Comp 1 Renamed", updated.name());
        assertEquals("Updated Desc", updated.description());
    }

    @Test
    @DisplayName("Creates competency with department and job position metadata")
    void createsCompetencyWithDepartmentAndJobPosition() {
        CompetencyRecord created = service.createCompetency(
                "org-1",
                "COMP-QA-01",
                "Automated Testing",
                "QA testing competency",
                List.of(),
                null,
                "dept-qa-01",
                "Quality Engineering & Assurance",
                "15-1253.00",
                "Software Quality Assurance Analysts and Testers"
        );

        assertNotNull(created.id());
        assertEquals("dept-qa-01", created.departmentId());
        assertEquals("Quality Engineering & Assurance", created.departmentName());
        assertEquals("15-1253.00", created.jobPositionCode());
        assertEquals("Software Quality Assurance Analysts and Testers", created.jobPositionTitle());
    }

    @Test
    @DisplayName("Allows updating competency when expert department and job position match")
    void allowsUpdatingCompetencyWhenDepartmentAndJobPositionMatch() {
        CompetencyRecord comp = service.createCompetency(
                "org-1",
                "COMP-QA-01",
                "Automated Testing",
                "QA testing competency",
                List.of(),
                null,
                "dept-qa-01",
                "Quality Engineering & Assurance",
                "15-1253.00",
                "Software Quality Assurance Analysts and Testers"
        );

        CompetencyRecord updated = service.updateCompetency(
                "org-1",
                comp.id(),
                "COMP-QA-01",
                "Automated Testing Refined",
                "Updated desc",
                List.of(),
                "dept-qa-01",
                "Quality Engineering & Assurance",
                "15-1253.00",
                "Software Quality Assurance Analysts and Testers"
        );

        assertEquals("Automated Testing Refined", updated.name());
        assertEquals("dept-qa-01", updated.departmentId());
        assertEquals("15-1253.00", updated.jobPositionCode());
    }

    @Test
    @DisplayName("Rejects updating competency when expert department does not match")
    void rejectsUpdatingCompetencyWhenDepartmentMismatches() {
        CompetencyRecord comp = service.createCompetency(
                "org-1",
                "COMP-QA-01",
                "Automated Testing",
                "QA testing competency",
                List.of(),
                null,
                "dept-qa-01",
                "Quality Engineering & Assurance",
                "15-1253.00",
                "Software Quality Assurance Analysts and Testers"
        );

        IllegalArgumentException ex = assertThrows(
                IllegalArgumentException.class,
                () -> service.updateCompetency(
                        "org-1",
                        comp.id(),
                        "COMP-QA-01",
                        "Hacked Name",
                        "Desc",
                        List.of(),
                        "dept-dev-01", // Mismatched department!
                        "Engineering & Cognitive Systems",
                        "15-1253.00",
                        "Software Quality Assurance Analysts and Testers"
                )
        );

        assertEquals("Domain experts can only edit competencies assigned to their own department.", ex.getMessage());
    }

    @Test
    @DisplayName("Rejects updating competency when expert job position does not match")
    void rejectsUpdatingCompetencyWhenJobPositionMismatches() {
        CompetencyRecord comp = service.createCompetency(
                "org-1",
                "COMP-QA-01",
                "Automated Testing",
                "QA testing competency",
                List.of(),
                null,
                "dept-qa-01",
                "Quality Engineering & Assurance",
                "15-1253.00",
                "Software Quality Assurance Analysts and Testers"
        );

        IllegalArgumentException ex = assertThrows(
                IllegalArgumentException.class,
                () -> service.updateCompetency(
                        "org-1",
                        comp.id(),
                        "COMP-QA-01",
                        "Hacked Name",
                        "Desc",
                        List.of(),
                        "dept-qa-01",
                        "Quality Engineering & Assurance",
                        "15-1252.00", // Mismatched job position!
                        "Software Developers"
                )
        );

        assertEquals("Domain experts can only edit competencies assigned to their own job position.", ex.getMessage());
    }

    @Test
    @DisplayName("Blocks deleting competency when linked to micro-skills or target role bindings")
    void blocksDeletingCompetencyWhenReferenced() {
        CompetencyRecord comp = service.createCompetency("org-1", "COMP-DEL-01", "Linked Comp", "Desc", List.of(), null);
        repository.linkedSkillCounts.put(comp.id(), 2);
        repository.roleBindingCounts.put(comp.id(), 1);

        IllegalStateException ex = assertThrows(
                IllegalStateException.class,
                () -> service.deleteCompetency("org-1", comp.id())
        );
        assertTrue(ex.getMessage().contains("2 micro-skill(s)"));
        assertTrue(ex.getMessage().contains("1 target role binding(s)"));

        repository.linkedSkillCounts.put(comp.id(), 0);
        repository.roleBindingCounts.put(comp.id(), 0);
        service.deleteCompetency("org-1", comp.id());
        assertTrue(repository.findById("org-1", comp.id()).isEmpty());
    }

    @Nested
    @DisplayName("Report 5 — UT-WF02-F01: CompetencyService.createCompetency")
    class UtWf02F01CreateCompetency {
        private static final String VALID_DESC =
                "Integrates services asynchronously with Kafka/RabbitMQ: topics, consumer groups, retries and idempotent consumers.";
        private static final String MAX_128_DESC =
                "Async service integration with Kafka and RabbitMQ via topics, consumer groups, retries, and idempotent consumers for resilience.";

        @Test
        void utcid01_createsWithValidFields() {
            CompetencyRecord r = service.createCompetency("org-1", "COMP-MSG", "Deep Learning", VALID_DESC, List.of(), null);
            assertEquals("COMP-MSG", r.code());
            assertEquals("Deep Learning", r.name());
            assertEquals("ACTIVE", r.status());
        }

        @Test
        void utcid02_rejectsDuplicateCode() {
            service.createCompetency("org-1", "COMP-MSG", "Existing", VALID_DESC, List.of(), null);
            DuplicateCompetencyException ex = assertThrows(DuplicateCompetencyException.class,
                    () -> service.createCompetency("org-1", "COMP-MSG", "Deep Learning", VALID_DESC, List.of(), null));
            assertEquals("Competency with code 'COMP-MSG' already exists in organization 'org-1'", ex.getMessage());
        }

        @Test
        void utcid03_blankCodeAutoGenerates() {
            CompetencyRecord r = service.createCompetency("org-1", "", "Deep Learning", VALID_DESC, List.of(), null);
            assertTrue(r.code().startsWith("COMP-GEN-"));
        }

        @Test
        void utcid04_minBoundaryName2Chars() {
            CompetencyRecord r = service.createCompetency("org-1", "COMP-MSG", "AI", VALID_DESC, List.of(), null);
            assertEquals("AI", r.name());
        }

        @Test
        void utcid05_blankNameThrowsIllegalArgument() {
            IllegalArgumentException ex = assertThrows(IllegalArgumentException.class,
                    () -> service.createCompetency("org-1", "COMP-MSG", "", VALID_DESC, List.of(), null));
            assertEquals("Competency name must be between 2 and 128 characters.", ex.getMessage());
        }

        @Test
        void utcid06_maxBoundaryDescription128Chars() {
            assertEquals(128, MAX_128_DESC.length());
            CompetencyRecord r = service.createCompetency("org-1", "COMP-MSG", "Deep Learning", MAX_128_DESC, List.of(), null);
            assertEquals(128, r.description().length());
        }

        @Test
        void utcid07_blankDescriptionThrowsIllegalArgument() {
            IllegalArgumentException ex = assertThrows(IllegalArgumentException.class,
                    () -> service.createCompetency("org-1", "COMP-MSG", "Deep Learning", "", List.of("MS-REST-DESIGN"), null));
            assertEquals("Competency description must be between 2 and 128 characters.", ex.getMessage());
        }

        @Test
        void utcid08_createsWithLinkedMicroSkill() {
            CompetencyRecord r = service.createCompetency("org-1", "COMP-MSG", "Deep Learning", VALID_DESC, List.of("MS-REST-DESIGN"), null);
            assertEquals(List.of("MS-REST-DESIGN"), repository.savedSkillIds.get(r.id()));
        }

        @Test
        void utcid09_minBoundaryNameWithLinkedMicroSkill() {
            CompetencyRecord r = service.createCompetency("org-1", "COMP-MSG", "AI", VALID_DESC, List.of("MS-REST-DESIGN"), null);
            assertEquals("AI", r.name());
            assertEquals(List.of("MS-REST-DESIGN"), repository.savedSkillIds.get(r.id()));
        }
    }

    @Nested
    @DisplayName("Report 5 — UT-WF02-F02: CompetencyService.updateCompetency")
    class UtWf02F02UpdateCompetency {
        private static final String VALID_DESC =
                "Integrates services asynchronously with Kafka/RabbitMQ: topics, consumer groups, retries and idempotent consumers.";
        private static final String MAX_128_DESC =
                "Async service integration with Kafka and RabbitMQ via topics, consumer groups, retries, and idempotent consumers for resilience.";
        private CompetencyRecord existing;

        @BeforeEach
        void seed() {
            existing = service.createCompetency("org-1", "COMP-ORIG", "Original Name", VALID_DESC, List.of(), null);
        }

        @Test
        void utcid01_updatesValidFields() {
            CompetencyRecord r = service.updateCompetency("org-1", existing.id(), "COMP-MSG", "Messaging & Event-Driven Integration", VALID_DESC, List.of());
            assertEquals("COMP-MSG", r.code());
            assertEquals("Messaging & Event-Driven Integration", r.name());
        }

        @Test
        void utcid02_rejectsDuplicateCode() {
            service.createCompetency("org-1", "COMP-MSG", "Other", VALID_DESC, List.of(), null);
            DuplicateCompetencyException ex = assertThrows(DuplicateCompetencyException.class,
                    () -> service.updateCompetency("org-1", existing.id(), "COMP-MSG", "Messaging & Event-Driven Integration", VALID_DESC, List.of()));
            assertEquals("Competency with code 'COMP-MSG' already exists in organization 'org-1'", ex.getMessage());
        }

        @Test
        void utcid03_blankCodePreservesExistingCode() {
            CompetencyRecord r = service.updateCompetency("org-1", existing.id(), "", "Messaging & Event-Driven Integration", VALID_DESC, List.of());
            assertEquals("COMP-ORIG", r.code());
        }

        @Test
        void utcid04_minBoundaryName2Chars() {
            CompetencyRecord r = service.updateCompetency("org-1", existing.id(), "COMP-MSG", "AI", VALID_DESC, List.of());
            assertEquals("AI", r.name());
        }

        @Test
        void utcid05_blankNameThrowsIllegalArgument() {
            IllegalArgumentException ex = assertThrows(IllegalArgumentException.class,
                    () -> service.updateCompetency("org-1", existing.id(), "COMP-MSG", "", VALID_DESC, List.of()));
            assertEquals("Competency name must be between 2 and 128 characters.", ex.getMessage());
        }

        @Test
        void utcid06_maxBoundaryDescription128Chars() {
            CompetencyRecord r = service.updateCompetency("org-1", existing.id(), "COMP-MSG", "Messaging & Event-Driven Integration", MAX_128_DESC, List.of());
            assertEquals(128, r.description().length());
        }

        @Test
        void utcid07_blankDescriptionThrowsIllegalArgument() {
            IllegalArgumentException ex = assertThrows(IllegalArgumentException.class,
                    () -> service.updateCompetency("org-1", existing.id(), "COMP-MSG", "Messaging & Event-Driven Integration", "", List.of("MS-REST-DESIGN")));
            assertEquals("Competency description must be between 2 and 128 characters.", ex.getMessage());
        }

        @Test
        void utcid08_updatesWithLinkedMicroSkill() {
            CompetencyRecord r = service.updateCompetency("org-1", existing.id(), "COMP-MSG", "Messaging & Event-Driven Integration", VALID_DESC, List.of("MS-REST-DESIGN"));
            assertEquals(List.of("MS-REST-DESIGN"), repository.savedSkillIds.get(r.id()));
        }

        @Test
        void utcid09_minBoundaryNameWithLinkedMicroSkill() {
            CompetencyRecord r = service.updateCompetency("org-1", existing.id(), "COMP-MSG", "AI", VALID_DESC, List.of("MS-REST-DESIGN"));
            assertEquals("AI", r.name());
            assertEquals(List.of("MS-REST-DESIGN"), repository.savedSkillIds.get(r.id()));
        }
    }

    @Nested
    @DisplayName("Report 5 — UT-WF02-F03: CompetencyService.listCompetencies")
    class UtWf02F03ListCompetencies {
        @BeforeEach
        void seed() {
            service.createCompetency("org-1", "COMP-API", "REST API Design & Security",
                    "Designs consistent, versioned REST APIs and secures them with Spring Security, OAuth2 and JWT.",
                    List.of(), null, "dept-se", "Software Engineering", "JP-BE", "Backend Engineer");
        }

        @Test
        void utcid01_matchesByCodeAndScope() {
            assertEquals(1, service.listCompetencies("org-1", "COMP-API", "dept-se", "JP-BE").size());
        }

        @Test
        void utcid02_nonMatchingCodeReturnsEmpty() {
            assertTrue(service.listCompetencies("org-1", "COMP-INVALID-99", "dept-se", "JP-BE").isEmpty());
        }

        @Test
        void utcid03_nonMatchingNameReturnsEmpty() {
            assertTrue(service.listCompetencies("org-1", "Invalid name", "dept-se", "JP-BE").isEmpty());
        }

        @Test
        void utcid04_nonMatchingDescriptionReturnsEmpty() {
            assertTrue(service.listCompetencies("org-1", "Invalid description", "dept-se", "JP-BE").isEmpty());
        }

        @Test
        void utcid05_differentDepartmentReturnsEmpty() {
            assertTrue(service.listCompetencies("org-1", "COMP-API", "dept-hr", "JP-BE").isEmpty());
        }

        @Test
        void utcid06_differentJobPositionReturnsEmpty() {
            assertTrue(service.listCompetencies("org-1", "COMP-API", "dept-se", "JP-HR").isEmpty());
        }

        @Test
        void utcid07_matchesByNameKeyword() {
            assertEquals(1, service.listCompetencies("org-1", "REST API", "dept-se", "JP-BE").size());
        }

        @Test
        void utcid08_nullFiltersReturnAllForOrg() {
            assertEquals(1, service.listCompetencies("org-1", null, null, null).size());
        }

        @Test
        void utcid09_emptyOrgReturnsEmptyList() {
            assertTrue(service.listCompetencies("org-empty", null, null, null).isEmpty());
        }
    }

    @Nested
    @DisplayName("Report 5 — UT-WF02-F04: CompetencyService.deleteCompetency")
    class UtWf02F04DeleteCompetency {
        @Test
        void utcid01_deletesUnlinkedCompetency() {
            CompetencyRecord comp = service.createCompetency("org-1", "COMP-API", "API", "Valid desc", List.of(), null);
            service.deleteCompetency("org-1", comp.id());
            assertTrue(repository.findById("org-1", comp.id()).isEmpty());
        }

        @Test
        void utcid02_nonExistentIdIsNoOp() {
            service.deleteCompetency("org-1", "comp-nonexistent");
            assertTrue(repository.competencies.isEmpty());
        }

        @Test
        void utcid03_and_utcid06_blocksWhenLinkedToMicroSkill() {
            CompetencyRecord comp = service.createCompetency("org-1", "COMP-API", "API", "Valid desc", List.of(), null);
            repository.linkedSkillCounts.put(comp.id(), 1);
            IllegalStateException ex = assertThrows(IllegalStateException.class,
                    () -> service.deleteCompetency("org-1", comp.id()));
            assertEquals("Cannot delete competency because it is still linked to: 1 micro-skill(s). Unlink them first.", ex.getMessage());
        }

        @Test
        void utcid04_blocksWhenLinkedToRoleBinding() {
            CompetencyRecord comp = service.createCompetency("org-1", "COMP-API", "API", "Valid desc", List.of(), null);
            repository.roleBindingCounts.put(comp.id(), 1);
            IllegalStateException ex = assertThrows(IllegalStateException.class,
                    () -> service.deleteCompetency("org-1", comp.id()));
            assertEquals("Cannot delete competency because it is still linked to: 1 target role binding(s). Unlink them first.", ex.getMessage());
        }

        @Test
        void utcid05_blocksWhenLinkedToBothSkillAndRole() {
            CompetencyRecord comp = service.createCompetency("org-1", "COMP-API", "API", "Valid desc", List.of(), null);
            repository.linkedSkillCounts.put(comp.id(), 1);
            repository.roleBindingCounts.put(comp.id(), 1);
            IllegalStateException ex = assertThrows(IllegalStateException.class,
                    () -> service.deleteCompetency("org-1", comp.id()));
            assertEquals("Cannot delete competency because it is still linked to: 1 micro-skill(s) and 1 target role binding(s). Unlink them first.", ex.getMessage());
        }
    }

    @Nested
    @DisplayName("Report 5 — UT-WF02-F20: CompetencyService.updateCompetency (Skill Linking & Scope Guard)")
    class UtWf02F20LinkCompetencyMicroSkills {
        private CompetencyRecord comp;

        @BeforeEach
        void seed() {
            comp = service.createCompetency("org-1", "COMP-BE", "Backend Core", "Core backend skills",
                    List.of("ms-old"), null, "dept-eng", "Engineering", "JP-BE", "Backend Engineer");
        }

        @Test
        void utcid01_linksSingleMicroSkill() {
            CompetencyRecord updated = service.updateCompetency("org-1", comp.id(), "COMP-BE", "Backend Core",
                    "Core backend skills", List.of("ms-1"), "dept-eng", "Engineering", "JP-BE", "Backend Engineer");
            assertEquals(List.of("ms-1"), repository.savedSkillIds.get(updated.id()));
        }

        @Test
        void utcid02_linksMultipleMicroSkills() {
            CompetencyRecord updated = service.updateCompetency("org-1", comp.id(), "COMP-BE", "Backend Core",
                    "Core backend skills", List.of("ms-1", "ms-2"), "dept-eng", "Engineering", "JP-BE", "Backend Engineer");
            assertEquals(List.of("ms-1", "ms-2"), repository.savedSkillIds.get(updated.id()));
        }

        @Test
        void utcid03_unlinksAllMicroSkills() {
            CompetencyRecord updated = service.updateCompetency("org-1", comp.id(), "COMP-BE", "Backend Core",
                    "Core backend skills", List.of(), "dept-eng", "Engineering", "JP-BE", "Backend Engineer");
            assertTrue(repository.savedSkillIds.get(updated.id()).isEmpty());
        }

        @Test
        void utcid04_rejectsDifferentDepartment() {
            IllegalArgumentException ex = assertThrows(IllegalArgumentException.class,
                    () -> service.updateCompetency("org-1", comp.id(), "COMP-BE", "Backend Core",
                            "Core backend skills", List.of("ms-1"), "dept-other", "Other", "JP-BE", "Backend Engineer"));
            assertEquals("Domain experts can only edit competencies assigned to their own department.", ex.getMessage());
        }

        @Test
        void utcid05_rejectsDifferentJobPosition() {
            IllegalArgumentException ex = assertThrows(IllegalArgumentException.class,
                    () -> service.updateCompetency("org-1", comp.id(), "COMP-BE", "Backend Core",
                            "Core backend skills", List.of("ms-1"), "dept-eng", "Engineering", "JP-OTHER", "Other Role"));
            assertEquals("Domain experts can only edit competencies assigned to their own job position.", ex.getMessage());
        }
    }

    private static class InMemoryCompetencyRepository implements CompetencyRepository {
        final List<CompetencyRecord> competencies = new ArrayList<>();
        final java.util.Map<String, String> orgById = new java.util.HashMap<>();
        final java.util.Map<String, List<String>> savedSkillIds = new java.util.HashMap<>();
        final java.util.Map<String, Integer> linkedSkillCounts = new java.util.HashMap<>();
        final java.util.Map<String, Integer> roleBindingCounts = new java.util.HashMap<>();

        @Override
        public int countLinkedSkills(String organizationId, String id) {
            return linkedSkillCounts.getOrDefault(id, 0);
        }

        @Override
        public int countRoleBindings(String organizationId, String id) {
            return roleBindingCounts.getOrDefault(id, 0);
        }

        @Override
        public List<CompetencyRecord> findAllCompetencies(String organizationId, String search) {
            return findAllCompetencies(organizationId, search, null, null);
        }

        @Override
        public List<CompetencyRecord> findAllCompetencies(String organizationId, String search, String departmentId, String jobPositionCode) {
            return competencies.stream()
                    .filter(c -> organizationId.equals(orgById.get(c.id())))
                    .filter(c -> search == null || search.isBlank()
                            || (c.code() != null && c.code().toLowerCase().contains(search.toLowerCase()))
                            || (c.name() != null && c.name().toLowerCase().contains(search.toLowerCase()))
                            || (c.description() != null && c.description().toLowerCase().contains(search.toLowerCase())))
                    .filter(c -> departmentId == null || departmentId.isBlank()
                            || departmentId.equals(c.departmentId()))
                    .filter(c -> jobPositionCode == null || jobPositionCode.isBlank()
                            || jobPositionCode.equals(c.jobPositionCode()))
                    .toList();
        }

        @Override
        public Optional<CompetencyRecord> findById(String organizationId, String id) {
            return competencies.stream().filter(c -> c.id().equals(id) && organizationId.equals(orgById.get(c.id()))).findFirst();
        }

        @Override
        public boolean existsByOrganizationIdAndCode(String organizationId, String code) {
            return competencies.stream()
                    .anyMatch(c -> organizationId.equals(orgById.get(c.id())) && c.code() != null && c.code().equalsIgnoreCase(code));
        }

        @Override
        public boolean existsByOrganizationIdAndCodeAndIdNot(String organizationId, String code, String id) {
            return competencies.stream()
                    .anyMatch(c -> organizationId.equals(orgById.get(c.id())) && !c.id().equals(id) && c.code() != null && c.code().equalsIgnoreCase(code));
        }

        @Override
        public CompetencyRecord save(String organizationId, CompetencyRecord record, List<String> skillIds, String levelId) {
            competencies.removeIf(c -> c.id().equals(record.id()));
            competencies.add(record);
            orgById.put(record.id(), organizationId);
            savedSkillIds.put(record.id(), skillIds != null ? List.copyOf(skillIds) : List.of());
            return record;
        }

        @Override
        public void deleteById(String organizationId, String id) {
            competencies.removeIf(c -> c.id().equals(id));
            orgById.remove(id);
            savedSkillIds.remove(id);
        }
    }
}

