package com.adaptlearngraph.services;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.clearInvocations;
import static org.mockito.Mockito.doAnswer;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.adaptlearngraph.entities.domain.KnowledgeLevel;
import com.adaptlearngraph.entities.domain.ModuleAuthoring;
import com.adaptlearngraph.entities.domain.ModuleAuthoring.Actor;
import com.adaptlearngraph.entities.domain.ModuleAuthoring.Choice;
import com.adaptlearngraph.entities.domain.ModuleAuthoring.Content;
import com.adaptlearngraph.entities.domain.ModuleAuthoring.Document;
import com.adaptlearngraph.entities.domain.ModuleAuthoring.KnowledgeDefinition;
import com.adaptlearngraph.entities.domain.ModuleAuthoring.Save;
import com.adaptlearngraph.entities.domain.ModuleAuthoring.TeachingInput;
import com.adaptlearngraph.repository.ModuleAuthoringPort;
import com.adaptlearngraph.repository.ReviewSubmissionNotifications;
import com.adaptlearngraph.services.ModuleAuthoringService.Failure;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.function.Supplier;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

/**
 * Report 5 — WF-03 Learning Module management, unit tests TC-WF03-UT01..UT09.
 * {@link ModuleAuthoringService} is exercised alone; the persistence/catalog port and notifications are test doubles.
 */
class ModuleAuthoringWf03UnitTest {
    private static final Actor EXPERT_A = new Actor("expert-a", "org", Set.of("EXPERT"));
    private static final Actor EXPERT_B = new Actor("expert-b", "org", Set.of("EXPERT"));
    private static final Actor LD = new Actor("ld-reviewer", "org", Set.of("LD_MANAGER"));
    private static final Actor EMPLOYEE = new Actor("employee-a", "org", Set.of("EMPLOYEE"));

    private ModuleAuthoringPort port;
    private ReviewSubmissionNotifications notices;
    private ModuleAuthoringService service;
    private Actor actor;
    private final Map<String, Document> documents = new HashMap<>();

    @BeforeEach
    void setUp() {
        port = mock(ModuleAuthoringPort.class);
        notices = mock(ReviewSubmissionNotifications.class);
        service = new ModuleAuthoringService(port, null, notices);
        actor = EXPERT_A;
        Content content = new Content("content", "Lesson", "# Learn\nPractice the task.", "text/markdown", "1.0",
                List.of(), "expert-a", ModuleAuthoring.now());
        when(port.actor()).thenAnswer(call -> actor);
        when(port.transaction(any())).thenAnswer(call -> call.<Supplier<?>>getArgument(0).get());
        when(port.requireKnowledge(eq("org"), eq("skill"), eq("FOUNDATION"), any()))
                .thenReturn(new KnowledgeDefinition(KnowledgeLevel.FOUNDATION, "1.0", List.of()));
        when(port.catalog("MicroSkill")).thenReturn(List.of(new Choice("skill", "Skill"), new Choice("support", "Support")));
        when(port.catalog("Expert")).thenReturn(List.of(new Choice("expert-a", "A"), new Choice("expert-b", "B")));
        when(port.contents("org")).thenReturn(List.of(content));
        when(port.lock(anyString(), anyString())).thenAnswer(call -> Optional.ofNullable(documents.get(call.<String>getArgument(1))));
        when(port.managedModuleIds()).thenAnswer(call -> List.copyOf(documents.keySet()));
        when(port.retainsCoverage(any())).thenReturn(true);
        doAnswer(call -> { Document d = call.getArgument(0); documents.put(d.id(), d); return null; }).when(port).save(any());
    }

    private static Save input(String title, int duration) {
        return new Save(title, "LESSON_AND_PRACTICE", "content", duration, List.of(),
                List.of(new TeachingInput("skill")), "FOUNDATION", List.of());
    }

    private Document draft() {
        actor = EXPERT_A;
        return service.create(input("Clean SQL joins", 90));
    }

    private Document submitted() {
        Document doc = draft();
        return service.action(doc.id(), doc.lockVersion(), "submit", null);
    }

    // ---------- FR-WF03-01 Author modules and content: ModuleAuthoringService.create(input) ----------

    @Test
    @DisplayName("TC-WF03-UT01 (N) Expert creates a complete module draft with one skill and a knowledge level")
    void createsAnOwnedDraftWithAGeneratedModuleCode() {
        Document doc = service.create(input("Clean SQL joins", 90));

        assertThat(doc.id()).isEqualTo("MOD-skill-FOUNDATION-01");
        assertThat(doc.current().number()).isEqualTo(1);
        assertThat(doc.current().state()).isEqualTo("DRAFT");
        assertThat(doc.current().payload().title()).isEqualTo("Clean SQL joins");
        assertThat(doc.current().payload().teachings()).extracting(t -> t.skillId()).containsExactly("skill");
        assertThat(doc.current().payload().knowledgeLevel()).isEqualTo(KnowledgeLevel.FOUNDATION);
        assertThat(doc.responsibleExpertId()).isEqualTo("expert-a");
        assertThat(doc.lockVersion()).isEqualTo(1);
        assertThat(doc.history()).extracting(e -> e.action()).containsExactly("CREATE");
        verify(port).save(doc);
    }

    @Test
    @DisplayName("TC-WF03-UT02 (B) Title 240/241 characters and duration 1/0 minute at the validation limits")
    void enforcesTitleAndDurationLimits() {
        Document longest = service.create(input("T".repeat(240), 1));
        assertThat(longest.current().payload().title()).hasSize(240);
        assertThat(longest.current().payload().duration()).isEqualTo(1);

        assertThatThrownBy(() -> service.create(input("T".repeat(241), 90)))
                .isInstanceOf(IllegalArgumentException.class).hasMessage("Invalid title");
        assertThatThrownBy(() -> service.create(input("Zero minutes", 0)))
                .isInstanceOf(IllegalArgumentException.class).hasMessage("Duration must be positive");
        assertThat(documents).hasSize(1);
    }

    @Test
    @DisplayName("TC-WF03-UT03 (A) Two skills or an Employee actor are rejected and nothing is stored")
    void rejectsMultipleSkillsAndNonStaff() {
        Save twoSkills = new Save("Two skills", "LESSON_AND_PRACTICE", "content", 90, List.of(),
                List.of(new TeachingInput("skill"), new TeachingInput("support")), "FOUNDATION", List.of());
        assertThatThrownBy(() -> service.create(twoSkills))
                .isInstanceOf(Failure.class).hasMessage("Select one skill and knowledge level")
                .satisfies(e -> assertThat(((Failure) e).status()).isEqualTo(400));

        actor = EMPLOYEE;
        assertThatThrownBy(() -> service.create(input("Learner draft", 90)))
                .isInstanceOf(Failure.class).hasMessage("Expert or L&D access required")
                .satisfies(e -> assertThat(((Failure) e).status()).isEqualTo(403));
        verify(port, never()).save(any());
    }

    // ---------- FR-WF03-02 Submit and enforce permissions: ModuleAuthoringService.action(id, expected, "submit", null) ----------

    @Test
    @DisplayName("TC-WF03-UT04 (N) Responsible Expert submits the exact draft revision for review")
    void responsibleExpertSubmitsDraft() {
        Document doc = draft();

        Document result = service.action(doc.id(), doc.lockVersion(), "submit", null);

        assertThat(result.current().state()).isEqualTo("SUBMITTED");
        assertThat(result.current().number()).isEqualTo(1);
        assertThat(result.lockVersion()).isEqualTo(2);
        assertThat(result.history().getLast().action()).isEqualTo("SUBMIT");
        assertThat(result.history().getLast().actorId()).isEqualTo("expert-a");
        verify(notices).submitted("org", "expert-a", "MODULES", 1);
    }

    @Test
    @DisplayName("TC-WF03-UT05 (B) expectedVersion equal to lockVersion is accepted; lockVersion - 1 is stale")
    void staleLockVersionIsRejected() {
        Document doc = draft();

        assertThatThrownBy(() -> service.action(doc.id(), doc.lockVersion() - 1, "submit", null))
                .isInstanceOf(Failure.class).hasMessage("Module changed. Reload and review the latest revision")
                .satisfies(e -> assertThat(((Failure) e).status()).isEqualTo(409));
        assertThat(documents.get(doc.id()).current().state()).isEqualTo("DRAFT");

        Document result = service.action(doc.id(), doc.lockVersion(), "submit", null);
        assertThat(result.current().state()).isEqualTo("SUBMITTED");
    }

    @Test
    @DisplayName("TC-WF03-UT06 (A) A peer Expert cannot submit a module owned by another Expert")
    void peerExpertCannotSubmit() {
        Document doc = draft();
        clearInvocations(port);
        actor = EXPERT_B;

        assertThatThrownBy(() -> service.action(doc.id(), doc.lockVersion(), "submit", null))
                .isInstanceOf(Failure.class).hasMessage("Only the responsible Expert can manage this module")
                .satisfies(e -> assertThat(((Failure) e).status()).isEqualTo(403));
        assertThat(documents.get(doc.id()).current().state()).isEqualTo("DRAFT");
        verify(port, never()).save(any());
        verify(notices, never()).submitted(anyString(), anyString(), anyString(), org.mockito.ArgumentMatchers.anyInt());
    }

    // ---------- FR-WF03-03 Review, release and archive: ModuleAuthoringService.action(id, expected, approve|return|approve-archive, feedback) ----------

    @Test
    @DisplayName("TC-WF03-UT07 (N) L&D Manager approves a submitted module and it is released")
    void managerApprovesAndReleases() {
        Document doc = submitted();
        actor = LD;

        Document result = service.action(doc.id(), doc.lockVersion(), "approve", null);

        assertThat(result.current().state()).isEqualTo("RELEASED");
        assertThat(result.releasedRevision()).isEqualTo(1);
        assertThat(result.everReleased()).isTrue();
        assertThat(result.current().decidedBy()).isEqualTo("ld-reviewer");
        assertThat(result.current().payload().metadata().reviewStatus()).isEqualTo("APPROVED");
        assertThat(result.current().payload().metadata().status()).isEqualTo("ACTIVE");
        assertThat(result.history()).extracting(e -> e.action()).containsSubsequence("SUBMIT", "APPROVE", "RELEASED");
        verify(port).project(any(), any(), eq(false));
    }

    @Test
    @DisplayName("TC-WF03-UT08 (B) Return feedback of 2000 characters is accepted; 2001 or blank is rejected")
    void returnFeedbackLengthLimits() {
        Document doc = submitted();
        actor = LD;
        long version = doc.lockVersion();

        assertThatThrownBy(() -> service.action(doc.id(), version, "return", "F".repeat(2001)))
                .isInstanceOf(IllegalArgumentException.class).hasMessage("Invalid feedback");
        assertThatThrownBy(() -> service.action(doc.id(), version, "return", "   "))
                .isInstanceOf(IllegalArgumentException.class).hasMessage("Invalid feedback");
        assertThat(documents.get(doc.id()).current().state()).isEqualTo("SUBMITTED");

        Document returned = service.action(doc.id(), version, "return", "F".repeat(2000));
        assertThat(returned.current().state()).isEqualTo("RETURNED");
        assertThat(returned.current().feedback()).hasSize(2000);
        assertThat(returned.current().payload().metadata().reviewStatus()).isEqualTo("REJECTED");
    }

    @Test
    @DisplayName("TC-WF03-UT09 (A) Archive that removes required skill coverage, or an Expert approving, is rejected")
    void archiveWithoutCoverageAndExpertApprovalAreRejected() {
        Document submittedDoc = submitted();
        assertThatThrownBy(() -> service.action(submittedDoc.id(), submittedDoc.lockVersion(), "approve", null))
                .isInstanceOf(Failure.class).hasMessage("L&D approval required")
                .satisfies(e -> assertThat(((Failure) e).status()).isEqualTo(403));

        actor = LD;
        Document released = service.action(submittedDoc.id(), submittedDoc.lockVersion(), "approve", null);
        actor = EXPERT_A;
        Document requested = service.action(released.id(), released.lockVersion(), "request-archive", null);
        assertThat(requested.current().state()).isEqualTo("ARCHIVE_REQUESTED");

        when(port.retainsCoverage(any())).thenReturn(false);
        actor = LD;
        assertThatThrownBy(() -> service.action(requested.id(), requested.lockVersion(), "approve-archive", null))
                .isInstanceOf(Failure.class).hasMessage("Archive would remove a required skill provider")
                .satisfies(e -> assertThat(((Failure) e).status()).isEqualTo(409));
        assertThat(documents.get(requested.id()).current().state()).isEqualTo("ARCHIVE_REQUESTED");
        assertThat(documents.get(requested.id()).archived()).isFalse();
    }
}
