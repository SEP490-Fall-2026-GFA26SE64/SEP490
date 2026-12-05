package com.adaptlearngraph.services;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.mock;

import com.adaptlearngraph.entities.domain.QuestionBank;
import com.adaptlearngraph.entities.domain.QuestionBank.Actor;
import com.adaptlearngraph.entities.domain.QuestionBank.Choice;
import com.adaptlearngraph.entities.domain.QuestionBank.Content;
import com.adaptlearngraph.entities.domain.QuestionBank.Failure;
import com.adaptlearngraph.entities.domain.QuestionBank.Question;
import com.adaptlearngraph.entities.domain.QuestionBank.Row;
import com.adaptlearngraph.repository.QuestionBankPorts.Catalog;
import com.adaptlearngraph.repository.QuestionBankPorts.Store;
import com.adaptlearngraph.repository.ReviewSubmissionNotifications;
import com.adaptlearngraph.services.QuestionBankUseCase.Command;
import com.adaptlearngraph.services.QuestionBankUseCase.Preview;
import com.adaptlearngraph.services.QuestionBankUseCase.Save;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import java.util.function.Function;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

/**
 * Report 5 — WF-04 Question Bank management, unit tests TC-WF04-UT01..UT09.
 * {@link QuestionBankService} is exercised alone; the store is an in-memory copy-on-commit double and the skill
 * catalog is a stub, so a rejected command never changes the bank.
 */
class QuestionBankWf04UnitTest {
    private static final Instant NOW = Instant.parse("2026-12-05T00:00:00Z");
    private final UUID org = UUID.randomUUID();
    private final UUID expert = UUID.randomUUID();
    private final UUID peer = UUID.randomUUID();
    private final UUID ld = UUID.randomUUID();
    private final ObjectMapper json = new ObjectMapper().findAndRegisterModules();
    private final Content complete = new Content("Which JOIN keeps unmatched left rows?",
            List.of("LEFT JOIN", "INNER JOIN", "CROSS JOIN", "SELF JOIN"), 0, "skill", "SQL joins", null,
            "LEFT JOIN keeps every row of the left table.", "FOUNDATION", null, false);

    private Actor actor;
    private QuestionBank bank;
    private QuestionBankService service;

    @BeforeEach
    void setUp() {
        bank = new QuestionBank();
        bank.id = UUID.randomUUID();
        bank.organization = org;
        bank.name = "SQL bank";
        actor = new Actor(expert, org, "DOMAIN_EXPERT");
        Store store = new Store() {
            @Override
            public <T> T atomic(Actor a, Function<QuestionBank, T> operation) {
                try {
                    QuestionBank copy = json.readValue(json.writeValueAsBytes(bank), QuestionBank.class);
                    T out = operation.apply(copy);
                    bank = copy;
                    return out;
                } catch (Failure e) {
                    throw e;
                } catch (Exception e) {
                    throw new IllegalStateException(e);
                }
            }
        };
        Catalog catalog = new Catalog() {
            @Override public List<Choice> skills(Actor a) { return List.of(new Choice("skill", "SQL joins")); }
            @Override public String requireSkill(Actor a, String id) {
                if (!"skill".equals(id)) throw new Failure(400, "Invalid skill");
                return "SQL joins";
            }
            @Override public String requireKnowledge(Actor a, String skill, String level) {
                requireSkill(a, skill);
                if (!Set.of("FOUNDATION", "INTERMEDIATE", "ADVANCED").contains(level)) throw new Failure(400, "Invalid knowledge");
                return "1.0";
            }
            @Override public List<Choice> experts(Actor a) { return List.of(new Choice(expert.toString(), "Expert"), new Choice(peer.toString(), "Peer")); }
            @Override public List<Choice> managers(Actor a) { return List.of(new Choice(ld.toString(), "L&D")); }
            @Override public void requireExpert(Actor a, UUID id) {
                if (!List.of(expert, peer).contains(id)) throw new Failure(409, "Inactive Expert");
            }
        };
        service = new QuestionBankService(() -> actor, catalog, store, Clock.fixed(NOW, ZoneOffset.UTC), 500, 10_485_760,
                mock(ReviewSubmissionNotifications.class));
    }

    private void asExpert() { actor = new Actor(expert, org, "DOMAIN_EXPERT"); }
    private void asPeer() { actor = new Actor(peer, org, "DOMAIN_EXPERT"); }
    private void asManager() { actor = new Actor(ld, org, "LD_MANAGER"); }
    private Question first() { return bank.questions.getFirst(); }
    private void act(String action, String reason) {
        service.command(new Command(first().id, first().revision, action, reason, null));
    }
    private void createComplete() {
        asExpert();
        service.save(new Save(null, null, null, complete, false));
    }
    private void submit() { createComplete(); act("SUBMIT", null); }
    private void publish() { submit(); asManager(); act("VIEW", null); act("APPROVE", null); }
    private static List<Row> rows(int count) {
        var out = new ArrayList<Row>();
        for (int i = 0; i < count; i++) {
            out.add(new Row(null, new Content("Question " + i, List.of("A" + i, "B" + i, "C" + i, "D" + i), 0,
                    "skill", "SQL joins", null, "Because " + i, "FOUNDATION", null, false)));
        }
        return out;
    }

    // ---------- FR-WF04-01 Author and import questions: QuestionBankService.save(input) / preview(input) ----------

    @Test
    @DisplayName("TC-WF04-UT01 (N) Expert saves an incomplete draft and receives a generated immutable Q-UUID code")
    void savesIncompleteDraftWithGeneratedCode() {
        var draft = new Content("Draft about joins", List.of(), null, "skill", null, null, null);

        var view = service.save(new Save(null, null, null, draft, false));

        Question q = view.questions().getFirst();
        assertThat(q.code).matches("Q-[0-9A-F]{8}-[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{12}");
        assertThat(q.owner).isEqualTo(expert);
        assertThat(q.createdBy).isEqualTo(expert);
        assertThat(q.createdAt).isEqualTo(NOW);
        assertThat(q.revision).isEqualTo(1);
        assertThat(q.versions).singleElement().satisfies(v -> {
            assertThat(v.state).isEqualTo("DRAFT");
            assertThat(v.number).isEqualTo(1);
            assertThat(v.content.correctAnswer()).isNull();
            assertThat(v.content.options()).containsExactly("", "", "", "");
        });
        assertThat(view.history()).extracting(a -> a.action()).containsExactly("CREATED");
    }

    @Test
    @DisplayName("TC-WF04-UT02 (B) Import preview accepts exactly 500 rows and rejects 0 and 501 rows")
    void importPreviewRowLimits() {
        var exact = service.preview(new Preview(rows(500)));
        assertThat(exact.rows).hasSize(500);
        assertThat(exact.errors).isEmpty();

        assertThatThrownBy(() -> service.preview(new Preview(rows(501))))
                .isInstanceOf(Failure.class).hasMessage("Import 1–500 rows")
                .satisfies(e -> assertThat(((Failure) e).status()).isEqualTo(400));
        assertThatThrownBy(() -> service.preview(new Preview(List.of())))
                .isInstanceOf(Failure.class).hasMessage("Import 1–500 rows");
        assertThat(bank.questions).isEmpty();
    }

    @Test
    @DisplayName("TC-WF04-UT03 (A) Submitting duplicate choices or saving a client-supplied code is rejected")
    void rejectsDuplicateChoicesAndSuppliedCode() {
        var duplicated = new Content("Pick one", List.of("LEFT JOIN", " left   join ", "INNER JOIN", "CROSS JOIN"), 0,
                "skill", null, null, "Explanation", "FOUNDATION", null, false);
        service.save(new Save(null, null, null, duplicated, false));

        assertThatThrownBy(() -> act("SUBMIT", null))
                .isInstanceOf(Failure.class).hasMessage("Four nonempty distinct choices required")
                .satisfies(e -> assertThat(((Failure) e).status()).isEqualTo(400));
        assertThat(first().versions.getLast().state).isEqualTo("DRAFT");

        assertThatThrownBy(() -> service.save(new Save(null, null, "CUSTOM-001", complete, true)))
                .isInstanceOf(Failure.class)
                .hasMessage("Question codes are generated automatically. Remove code and use the latest template.");
        assertThat(bank.questions).hasSize(1);
    }

    // ---------- FR-WF04-02 Review and version: QuestionBankService.command(VIEW | APPROVE | RETURN) ----------

    @Test
    @DisplayName("TC-WF04-UT04 (N) L&D opens the exact submitted version and approves it to PUBLISHED")
    void managerViewsAndPublishes() {
        submit();
        asManager();

        act("VIEW", null);
        act("APPROVE", null);

        var v = first().versions.getLast();
        assertThat(v.state).isEqualTo("PUBLISHED");
        assertThat(v.reviewedBy).isEqualTo(ld);
        assertThat(v.reviewedAt).isEqualTo(NOW);
        assertThat(v.submittedBy).isEqualTo(expert);
        assertThat(v.publicationSource).isEqualTo("STAFF_REVIEW");
        assertThat(bank.history).extracting(a -> a.action()).containsSubsequence("CREATED", "SUBMITTED", "APPROVED");
    }

    @Test
    @DisplayName("TC-WF04-UT05 (B) Return reason of 2000 characters is accepted; 2001 characters or a stale revision is rejected")
    void returnReasonAndRevisionLimits() {
        submit();
        asManager();
        long current = first().revision;

        assertThatThrownBy(() -> service.command(new Command(first().id, current - 1, "RETURN", "Fix", null)))
                .isInstanceOf(Failure.class).hasMessage("Question changed. Reload and review the current version.")
                .satisfies(e -> assertThat(((Failure) e).status()).isEqualTo(409));
        assertThatThrownBy(() -> service.command(new Command(first().id, current, "RETURN", "R".repeat(2001), null)))
                .isInstanceOf(Failure.class).hasMessage("Reason is required or too long")
                .satisfies(e -> assertThat(((Failure) e).status()).isEqualTo(400));
        assertThat(first().versions.getLast().state).isEqualTo("SUBMITTED");

        service.command(new Command(first().id, current, "RETURN", "R".repeat(2000), null));
        assertThat(first().versions.getLast().state).isEqualTo("DRAFT");
        assertThat(first().versions.getLast().reason).hasSize(2000);
    }

    @Test
    @DisplayName("TC-WF04-UT06 (A) Approval without opening the version, or by an Expert, is rejected")
    void approvalWithoutViewOrByExpertIsRejected() {
        submit();
        assertThatThrownBy(() -> act("APPROVE", null))
                .isInstanceOf(Failure.class).hasMessage("L&D Manager required")
                .satisfies(e -> assertThat(((Failure) e).status()).isEqualTo(403));

        asManager();
        assertThatThrownBy(() -> act("APPROVE", null))
                .isInstanceOf(Failure.class).hasMessage("Open this exact submitted version before approval")
                .satisfies(e -> assertThat(((Failure) e).status()).isEqualTo(409));
        assertThat(first().versions.getLast().state).isEqualTo("SUBMITTED");
        assertThat(first().versions.getLast().reviewedBy).isNull();
    }

    // ---------- FR-WF04-03 Security and availability: QuestionBankService.command(REQUEST_RETIRE | CONFIRM_AVAILABILITY) / read() ----------

    @Test
    @DisplayName("TC-WF04-UT07 (N) Owner requests retirement and L&D confirms it; the published version is kept")
    void retirementIsRequestedAndConfirmed() {
        publish();
        asExpert();
        act("REQUEST_RETIRE", "Outdated syntax");
        assertThat(first().request).isEqualTo("RETIRE");
        assertThat(first().retired).isFalse();

        asManager();
        act("CONFIRM_AVAILABILITY", "Confirmed by L&D");

        assertThat(first().retired).isTrue();
        assertThat(first().request).isNull();
        assertThat(first().versions).singleElement().satisfies(v -> assertThat(v.state).isEqualTo("PUBLISHED"));
        assertThat(bank.history).extracting(a -> a.action()).contains("REQUEST_RETIRE", "RETIRE_CONFIRMED");
    }

    @Test
    @DisplayName("TC-WF04-UT08 (B) No published version or an already pending request blocks a retirement request")
    void retirementRequiresOnePublishedVersionAndNoPendingRequest() {
        createComplete();
        assertThatThrownBy(() -> act("REQUEST_RETIRE", "Too early"))
                .isInstanceOf(Failure.class).hasMessage("Publish a question before requesting availability changes")
                .satisfies(e -> assertThat(((Failure) e).status()).isEqualTo(409));

        act("SUBMIT", null);
        asManager();
        act("VIEW", null);
        act("APPROVE", null);
        asExpert();
        act("REQUEST_RETIRE", "Outdated");
        assertThatThrownBy(() -> act("REQUEST_RETIRE", "Again"))
                .isInstanceOf(Failure.class).hasMessage("An availability request is already pending");
        assertThat(first().request).isEqualTo("RETIRE");
    }

    @Test
    @DisplayName("TC-WF04-UT09 (A) Employees cannot read the bank and a peer Expert cannot request retirement")
    void employeeAndPeerAreDenied() {
        publish();
        actor = new Actor(UUID.randomUUID(), org, "EMPLOYEE");
        assertThatThrownBy(() -> service.read())
                .isInstanceOf(Failure.class).hasMessage("Question Bank staff access required")
                .satisfies(e -> assertThat(((Failure) e).status()).isEqualTo(403));

        asPeer();
        assertThatThrownBy(() -> act("REQUEST_RETIRE", "Not mine"))
                .isInstanceOf(Failure.class).hasMessage("Only the responsible Expert can change this question")
                .satisfies(e -> assertThat(((Failure) e).status()).isEqualTo(403));
        assertThat(first().request).isNull();
        assertThat(first().retired).isFalse();
    }
}
