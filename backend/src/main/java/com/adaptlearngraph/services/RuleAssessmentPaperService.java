package com.adaptlearngraph.services;

import com.adaptlearngraph.entities.RuleAssessmentAttemptEntity;
import com.adaptlearngraph.entities.domain.KnowledgeLevel;
import com.adaptlearngraph.entities.domain.RuleAssessment.Candidate;
import com.adaptlearngraph.entities.domain.RuleAssessment.Group;
import com.adaptlearngraph.entities.domain.RuleAssessment.GroupResult;
import com.adaptlearngraph.entities.domain.RuleAssessment.GroupRole;
import com.adaptlearngraph.entities.domain.RuleAssessment.GroupRule;
import com.adaptlearngraph.entities.domain.RuleAssessment.Option;
import com.adaptlearngraph.entities.domain.RuleAssessment.Paper;
import com.adaptlearngraph.entities.domain.RuleAssessment.Purpose;
import com.adaptlearngraph.entities.domain.RuleAssessment.Requirement;
import com.adaptlearngraph.exception.AssessmentFailure;
import com.adaptlearngraph.repository.RuleAssessmentAttemptJpaRepository;
import com.adaptlearngraph.services.RuleAssessmentAttemptService.AttemptSummary;
import com.adaptlearngraph.services.RuleAssessmentAttemptService.GroupView;
import com.adaptlearngraph.services.RuleAssessmentAttemptService.Question;
import com.adaptlearngraph.services.RuleAssessmentAttemptService.Start;
import com.adaptlearngraph.services.RuleAssessmentAttemptService.Target;
import com.adaptlearngraph.services.RuleAssessmentAttemptService.View;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.io.IOException;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.UUID;

/** Reads retained papers and maps their views without changing attempt state or award decisions. */
final class RuleAssessmentPaperService {
    record Saved(
        Paper paper,
        List<RuleAssessmentAttemptJpaRepository.PaperRow> rows,
        Map<UUID, String> answers
    ) {}

    private final RuleAssessmentAttemptJpaRepository attempts;
    private final ObjectMapper json;

    RuleAssessmentPaperService(RuleAssessmentAttemptJpaRepository attempts, ObjectMapper json) {
        this.attempts = attempts;
        this.json = json;
    }

    private <T> T read(String value, Class<T> type) {
        try {
            return json.readValue(value, type);
        } catch (Exception invalid) {
            throw integrity();
        }
    }

    private AssessmentFailure integrity() {
        return new AssessmentFailure(503, "ASSESSMENT_INTEGRITY_FAILURE");
    }

    Saved read(RoleBaselineFlow.Actor a, RuleAssessmentAttemptEntity row) {
        var rows = attempts.paper(a.organizationId(), a.learnerId(), row.getId());
        var grouped = new LinkedHashMap<UUID, List<RuleAssessmentAttemptJpaRepository.PaperRow>>();
        var answers = new HashMap<UUID, String>();
        for (var item : rows) {
            grouped.computeIfAbsent(item.getGroupId(), k -> new ArrayList<>()).add(item);
            if (item.getAnswer() != null) {
                answers.put(item.getItemVersionId(), read(item.getAnswer(), String.class));
            }
        }
        var groups = new ArrayList<Group>();
        for (var items : grouped.values()) {
            var g = items.getFirst();
            List<String> outcomes;
            try {
                outcomes = json.readValue(g.getOutcomeCodes(), new TypeReference<List<String>>() {});
            } catch (Exception invalid) {
                throw integrity();
            }
            var requirement = new Requirement(g.getSkillId(), KnowledgeLevel.valueOf(g.getKnowledgeLevel()), outcomes);
            var rule = new GroupRule(g.getSkillId(), requirement.knowledgeLevel(), g.getTotalCount(), g.getRequiredCorrectCount(),
                g.getMandatoryRequired(), g.getAllWrongVeto(), g.getMandatoryCount());
            var candidates = new ArrayList<Candidate>();
            for (var item : items) {
                try {
                    var frozen = json.readTree(item.getFrozenItem());
                    if (!item.getContentHash().equals(frozen.path("contentHash").asText()) || !item.getMappingHash().equals(frozen.path("mappingHash").asText())) {
                        throw integrity();
                    }
                    var original = options(item.getResponseSchema());
                    var order = json.readValue(frozen.get("optionIds").toString(), new TypeReference<List<String>>() {});
                    if (order.size() != original.size() || new HashSet<>(order).size() != order.size()) {
                        throw integrity();
                    }
                    var ordered = order.stream().map(id -> original.stream().filter(o -> o.id().equals(id))
                            .findFirst().orElseThrow(this::integrity)).toList();
                    candidates.add(new Candidate(item.getItemVersionId(), requirement, item.getOutcomeCode(), item.getMandatory(),
                        item.getPrompt(),
                        ordered, correctOption(item.getProtectedKey()), item.getContentHash(), item.getMappingHash()));
                } catch (IOException invalid) {
                    throw integrity();
                }
            }
            groups.add(new Group(g.getGroupId(), requirement, GroupRole.valueOf(g.getRole()), rule, candidates));
        }
        try {
            var snapshot = json.readTree(row.getContextSnapshot());
            if (snapshot.path("groupCount").asInt(-1) != groups.size() || snapshot.path("itemCount").asInt(-1) != rows.size()) {
                throw integrity();
            }
        } catch (IOException invalid) {
            throw integrity();
        }
        return new Saved(new Paper(Purpose.valueOf(row.getPurpose()), groups, row.getStartedAt(), row.getDeadlineAt()),
            rows, Map.copyOf(answers));
    }

    View view(RoleBaselineFlow.Actor a, RuleAssessmentAttemptEntity row, Saved saved) {
        var names = new HashMap<String, String>();
        Target target;
        try {
            var context = json.readTree(row.getContextSnapshot()).get("context");
            var start = json.treeToValue(context.get("start"), Start.class);
            target = new Target(row.getSelectionId(), row.getSelectionRevision(), context.path("roleId").asText(""),
                context.path("roleName").asText(""),
                context.path("levelId").asText(""), context.path("levelName").asText(""), context.path("jobPositionId").asText(""),
                context.path("jobPositionName").asText(""),
                start.stepId(), start.moduleId(), start.moduleRevision(), start.certificateSubmissionId());
            for (var definition : context.get("requirements")) {
                names.put(definition.get("requirement").get("skillId").asText(), definition.get("skillName").asText());
            }
        } catch (Exception invalid) {
            throw integrity();
        }
        var groups = saved.paper().groups().stream().map(g -> new GroupView(g.id(), Objects.requireNonNull(names.get(g.requirement().skillId())),
            g.requirement(), g.role(), g.rule().totalCount(),
            g.rule().requiredCorrectCount(), g.rule().mandatoryRequired())).toList();
        var candidates = new HashMap<UUID, Candidate>();
        saved.paper().groups().forEach(g -> g.items().forEach(i -> candidates.put(i.itemVersionId(), i)));
        var mandatoryGroups = new HashSet<UUID>();
        saved.paper().groups().stream().filter(g -> g.rule().mandatoryRequired()).forEach(g -> mandatoryGroups.add(g.id()));
        var questions = saved.rows().stream().map(i -> new Question(i.getPosition(), i.getItemVersionId(), i.getGroupId(),
            i.getPrompt(),
            candidates.get(i.getItemVersionId()).options(), saved.answers().get(i.getItemVersionId()), i.getMandatory()
                && mandatoryGroups.contains(i.getGroupId()))).toList();
        var results = new ArrayList<GroupResult>();
        if ("FINALIZED".equals(row.getState())) {
            var stored = attempts.results(a.organizationId(), a.learnerId(), row.getId());
            if (stored.size() != groups.size()) {
                throw integrity();
            }
            for (var group : saved.paper().groups()) {
                var result = stored.stream().filter(r -> r.getGroupId().equals(group.id())).findFirst()
                    .orElseThrow(this::integrity);
                if (result.getTotalCount() != group.items().size()) {
                    throw integrity();
                }
                try {
                    results.add(new GroupResult(group.id(), group.requirement(), group.role(), result.getCorrectCount(),
                        result.getTotalCount(),
                        result.getMandatorySatisfied(), result.getPassed(), result.getVetoTriggered(),
                        json.readValue(result.getReasons(), new TypeReference<List<String>>() {})));
                } catch (IOException invalid) {
                    throw integrity();
                }
            }
        }
        return new View(row.getId(), Purpose.valueOf(row.getPurpose()), target, row.getState(), row.getRevision(),
            row.getStartedAt(), row.getDeadlineAt(), attempts.clock(),
            row.getFinishedAt(), row.getFinishReason(), row.getPreviousAttemptId(), groups, questions, List.copyOf(results));
    }

    AttemptSummary summary(RuleAssessmentAttemptEntity row) {
        try {
            var c = json.readTree(row.getContextSnapshot()).get("context");
            var start = json.treeToValue(c.get("start"), Start.class);
            var target = new Target(row.getSelectionId(), row.getSelectionRevision(), c.path("roleId").asText(""),
                c.path("roleName").asText(""), c.path("levelId").asText(""), c.path("levelName").asText(""),
                c.path("jobPositionId").asText(""), c.path("jobPositionName").asText(""), start.stepId(), start.moduleId(),
                start.moduleRevision(), start.certificateSubmissionId());
            return new AttemptSummary(row.getId(), target, row.getState(), row.getStartedAt(), row.getDeadlineAt(),
                row.getFinishedAt(), row.getFinishReason(), row.getPreviousAttemptId());
        } catch (Exception invalid) {
            throw integrity();
        }
    }

    List<Option> options(String value) {
        try {
            return json.readValue(json.readTree(value).get("options").toString(), new TypeReference<List<Option>>() {});
        } catch (Exception invalid) {
            throw integrity();
        }
    }

    String correctOption(String value) {
        try {
            var key = json.readTree(value).get("correctOptionId");
            if (key == null || !key.isTextual()) {
                throw integrity();
            }
            return key.textValue();
        } catch (Exception invalid) {
            throw integrity();
        }
    }
}
