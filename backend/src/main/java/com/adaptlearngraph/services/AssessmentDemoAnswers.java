package com.adaptlearngraph.services;

import com.adaptlearngraph.entities.domain.KnowledgeLevel;
import com.adaptlearngraph.entities.domain.RuleAssessment.Group;
import com.adaptlearngraph.entities.domain.RuleAssessment.GroupRole;
import com.adaptlearngraph.entities.domain.RuleAssessment.Purpose;
import com.adaptlearngraph.repository.Neo4jWorkspaceCatalogWriter;
import com.adaptlearngraph.services.RuleAssessmentAttemptService.View;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

/** Existing demo presets only; attempt writes and authorization remain in the ordinary lifecycle. */
final class AssessmentDemoAnswers {
    private AssessmentDemoAnswers() {}

    enum FillMode {
        BRIGHTPATH, LOTUS, ALL_CORRECT
    }

    static List<?> command(FillMode mode, UUID id, long expected) {
        return switch (mode) {
            case BRIGHTPATH -> List.of(id, expected);
            case ALL_CORRECT -> List.of(id, expected, true);
            case LOTUS -> List.of(id, expected, "LOTUS_REACT_SENIOR_V1");
        };
    }

    static Strategy forPaper(
        FillMode mode,
        RoleBaselineFlow.Actor actor,
        View current,
        boolean baseline,
        UUID previousAttemptId
    ) {
        var names = new HashMap<String, String>();
        current.groups().forEach(g -> names.put(g.requirement().skillId(), g.skillName()));
        // Other papers remain available to this Employee through the ordinary preset.
        if (mode == FillMode.LOTUS && !AssessmentDemoAnswers.lotusPaper(actor, current)) {
            mode = FillMode.BRIGHTPATH;
        }
        boolean firstTransaction = mode == FillMode.BRIGHTPATH && !baseline && previousAttemptId == null && current.groups()
            .stream().anyMatch(g -> g.role() == GroupRole.MAIN && g.skillName().equals("Transaction Management") && g.requirement().knowledgeLevel() == KnowledgeLevel.ADVANCED);
        boolean firstReactAdvanced = mode == FillMode.LOTUS && !baseline && previousAttemptId == null
            && current.groups().stream().anyMatch(g -> g.role() == GroupRole.MAIN && g.skillName().equals("React")
                && g.requirement().knowledgeLevel() == KnowledgeLevel.ADVANCED);
        return new Strategy(mode, names, baseline, firstTransaction, firstReactAdvanced);
    }

    record Strategy(
        FillMode mode,
        Map<String, String> names,
        boolean baseline,
        boolean firstTransaction,
        boolean firstReactAdvanced
    ) {
        int correctQuota(Group group) {
            String name = names.get(group.requirement().skillId());
            var level = group.requirement().knowledgeLevel();
            boolean fail = switch (mode) {
                case ALL_CORRECT -> false;
                case BRIGHTPATH -> baseline ? level == KnowledgeLevel.ADVANCED && Set.of("Transaction Management",
                    "Java Streams & Lambdas").contains(name)
                    : firstTransaction && (name.equals("Transaction Management") && level != KnowledgeLevel.FOUNDATION
                        || name.equals("Spring Data JPA & Hibernate"));
                case LOTUS -> baseline ? level == KnowledgeLevel.ADVANCED && Set.of("React", "Technical Handoff").contains(name)
                    : firstReactAdvanced && ("React".equals(name) && level != KnowledgeLevel.FOUNDATION
                        || "Change Verification".equals(name) && level == KnowledgeLevel.ADVANCED);
            };
            // One correct when possible avoids a zero-score prerequisite veto while remaining below threshold.
            return fail ? Math.max(0, group.rule().requiredCorrectCount() - 1) : group.items().size();
        }
    }

    static boolean lotusPaper(RoleBaselineFlow.Actor actor, View paper) {
        var target = paper.target();
        var demoRole = Neo4jWorkspaceCatalogWriter.importedId(actor.organizationId().toString(), "TargetRole", "FE-REACT");
        var senior = Neo4jWorkspaceCatalogWriter.importedId(actor.organizationId().toString(), "Level", "FE-REACT:3");
        if (target == null || !demoRole.equals(target.roleId()) || !senior.equals(target.levelId())) {
            return false;
        }
        if (paper.purpose() == Purpose.BASELINE) {
            return true;
        }
        return target.stepId() != null && paper.groups().stream().anyMatch(group -> {
            if (group.role() != GroupRole.MAIN) {
                return false;
            }
            var level = group.requirement().knowledgeLevel();
            return "React".equals(group.skillName()) && (level == KnowledgeLevel.INTERMEDIATE || level == KnowledgeLevel.ADVANCED)
                || "Change Verification".equals(group.skillName()) && level == KnowledgeLevel.ADVANCED;
        });
    }
}
