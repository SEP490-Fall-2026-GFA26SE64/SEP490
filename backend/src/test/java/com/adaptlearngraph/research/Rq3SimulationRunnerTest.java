package com.adaptlearngraph.research;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.adaptlearngraph.research.Rq3SimulationRunner.EventSink;
import com.adaptlearngraph.research.Rq3SimulationRunner.ExperimentReport;
import com.adaptlearngraph.research.Rq3SimulationRunner.PolicySingleRun;
import com.adaptlearngraph.research.Rq3SimulationRunner.ProfileSummary;
import com.adaptlearngraph.research.Rq3SimulationRunner.SimParams;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Instant;
import java.util.*;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

/**
 * Simulator invariants. These tests never write the research artifacts and never assert which policy wins;
 * the artifacts are produced only by {@link Rq3SimulationRunner#main}.
 */
class Rq3SimulationRunnerTest {
    private static Rq3SimulationRunner runner;

    @BeforeAll
    static void load() throws Exception {
        Path cwd = Path.of(".").toAbsolutePath().normalize();
        runner = Rq3SimulationRunner.fromWorkspace(cwd.endsWith("backend") ? cwd.getParent() : cwd);
    }

    @Test
    void cohortInputsAndHashesAreLoaded() {
        assertThat(runner.profiles()).hasSize(100);
        ExperimentReport report = runner.subset(2).runFullExperiment(Rq3SimulationRunner.BASE_SEED, 1, SimParams.defaults(), EventSink.NONE, false);
        assertThat(report.engineSourceSha256()).containsOnlyKeys(Rq3SimulationRunner.ENGINE_SOURCES)
                .allSatisfy((file, hash) -> assertThat(hash).hasSize(64));
        assertThat(report.inputSha256()).containsOnlyKeys(Rq3SimulationRunner.INPUT_FILES);
    }

    @Test
    void reportIsDeterministicForFixedSeeds() {
        Rq3SimulationRunner small = runner.subset(12);
        ExperimentReport first = small.runFullExperiment(Rq3SimulationRunner.BASE_SEED, 3, SimParams.defaults(), EventSink.NONE, false);
        ExperimentReport second = small.runFullExperiment(Rq3SimulationRunner.BASE_SEED, 3, SimParams.defaults(), EventSink.NONE, false);
        assertThat(first).isEqualTo(second);
        assertThat(first.checkpoints()).containsExactly(0, 10, 20, 30, 40);
        assertThat(first.a0MeanTargetTrajectory().get(0))
                .isEqualTo(first.s0MeanTargetTrajectory().get(0))
                .isEqualTo(first.s1MeanTargetTrajectory().get(0));
    }

    @Test
    void everyPolicyChargesEqualCostsWithinBudgetAndNeverLosesEvidence() {
        for (double assessmentCost : new double[]{0.5, 1.0, 2.0}) {
            SimParams params = SimParams.defaults().with(0.2, 0.5, 40, assessmentCost, false);
            for (var profile : runner.profiles().subList(0, 20)) {
                for (String policy : Rq3SimulationRunner.POLICIES) {
                    PolicySingleRun run = runner.simulateOne(profile, policy, 1, 77L, params, EventSink.NONE);
                    assertThat(run.budgetUsed()).isLessThanOrEqualTo(params.budget() + 1e-9)
                            .isCloseTo(run.learningActions() * params.learningCost() + run.assessmentAttempts() * assessmentCost,
                                    org.assertj.core.data.Offset.offset(1e-9));
                    double previous = Double.MAX_VALUE;
                    for (int checkpoint : params.checkpoints()) {
                        double distance = run.targetDistanceByCheckpoint().get(checkpoint);
                        assertThat(distance).isBetween(0.0, 1.0).isLessThanOrEqualTo(previous);
                        previous = distance;
                    }
                    if (!"A0".equals(policy)) assertThat(run.distinctRemedialRequirements()).isZero();
                }
            }
        }
    }

    @Test
    void policyEventsNeverExposeHiddenLearnerStateAndEvidenceIsNeverDoubleCounted() {
        List<Map<String, Object>> policyEvents = new ArrayList<>();
        List<Map<String, Object>> hiddenEvents = new ArrayList<>();
        EventSink sink = new EventSink() {
            @Override public void policyEvent(Map<String, Object> event) { policyEvents.add(event); }
            @Override public void hiddenEvent(Map<String, Object> event) { hiddenEvents.add(event); }
        };
        var profile = runner.profiles().getFirst();
        for (String policy : Rq3SimulationRunner.POLICIES) runner.simulateOne(profile, policy, 1, 99L, SimParams.defaults(), sink);

        Set<String> hiddenKeys = Set.of("z", "zBefore", "zAfter", "correctProbability", "prerequisiteMeanZ", "draws", "groups");
        assertThat(policyEvents).isNotEmpty().allSatisfy(event -> assertThat(event.keySet()).doesNotContainAnyElementsOf(hiddenKeys));
        assertThat(policyEvents.toString()).doesNotContain("correctProbability", "zBefore");
        assertThat(hiddenEvents).isNotEmpty();
        assertThat(policyEvents.stream().filter(e -> "STOP".equals(e.get("action")))).hasSize(3);

        Map<String, Set<Object>> evidenceByPolicy = new HashMap<>();
        for (var event : policyEvents) {
            Object added = event.get("evidenceAdded");
            if (added instanceof List<?> list) {
                for (Object key : list) assertThat(evidenceByPolicy.computeIfAbsent((String) event.get("policy"), p -> new HashSet<>()).add(key)).isTrue();
            }
        }
    }

    @Test
    void adaptiveEqualsStaticWhenEveryDeclaredPrerequisiteIsAlreadyOfficial() {
        ExperimentReport report = runner.runFullExperiment(Rq3SimulationRunner.BASE_SEED, 1, SimParams.defaults(), EventSink.NONE, false);
        List<String> control = report.profiles().stream().filter(p -> p.unachievedPrerequisiteCount() == 0).map(ProfileSummary::profileId).toList();
        assertThat(control).isNotEmpty();
        for (var profile : runner.profiles()) {
            if (!control.contains(profile.profileId())) continue;
            for (long seed : new long[]{11L, 12L, 13L}) {
                PolicySingleRun s0 = runner.simulateOne(profile, "S0", seed, SimParams.defaults());
                PolicySingleRun a0 = runner.simulateOne(profile, "A0", seed, SimParams.defaults());
                assertThat(a0.targetDistanceByCheckpoint()).isEqualTo(s0.targetDistanceByCheckpoint());
                assertThat(a0.budgetUsed()).isEqualTo(s0.budgetUsed());
                assertThat(a0.distinctRemedialRequirements()).isZero();
            }
        }
    }

    @Test
    void registeredParametersAndReportCarryNoSecondaryAnalysisFields() throws Exception {
        var mapper = new com.fasterxml.jackson.databind.ObjectMapper();
        String params = mapper.writeValueAsString(SimParams.defaults());
        assertThat(params).doesNotContain("untilCompletion", "poolSize", "memoryRate");
        ExperimentReport report = runner.subset(2).runFullExperiment(Rq3SimulationRunner.BASE_SEED, 1, SimParams.defaults(), EventSink.NONE, false);
        assertThat(report.completion()).isNull();
        assertThat(report.experimentId()).isEqualTo(Rq3SimulationRunner.EXPERIMENT_ID);
        assertThat(mapper.writeValueAsString(report)).doesNotContain("\"completion\"");
    }

    @Test
    void examMemoryRequiresAFinitePoolAndValidRates() {
        SimParams base = SimParams.untilCompletionDefaults();
        org.assertj.core.api.Assertions.assertThatThrownBy(() -> base.withExamMemory(0, 0.3)).isInstanceOf(IllegalArgumentException.class);
        org.assertj.core.api.Assertions.assertThatThrownBy(() -> base.withExamMemory(1, 0.0)).isInstanceOf(IllegalArgumentException.class);
        org.assertj.core.api.Assertions.assertThatThrownBy(() -> base.withExamMemory(3, 1.5)).isInstanceOf(IllegalArgumentException.class);
        assertThat(base.budget()).isEqualTo(Rq3SimulationRunner.COMPLETION_SAFETY_CAP);
        assertThat(base.with(0.1, 0.5, base.budget(), 1.0, false).untilCompletion()).isTrue();
    }

    @Test
    void untilCompletionRunsStopOnlyAtReleaseBlockOrSafetyCap() {
        SimParams params = SimParams.untilCompletionDefaults();
        for (var profile : runner.profiles().subList(0, 25)) {
            for (String policy : Rq3SimulationRunner.POLICIES) {
                PolicySingleRun run = runner.simulateOne(profile, policy, 1, 41L, params, EventSink.NONE);
                assertThat(run.stopReason()).isNotEqualTo("BUDGET_EXHAUSTED");
                assertThat(run.budgetUsed()).isLessThanOrEqualTo(params.budget() + 1e-9);
                if ("PATHWAY_RELEASED".equals(run.stopReason())) assertThat(run.pathwayReleased()).isTrue();
                assertThat(run.totalSteps()).isEqualTo(run.distinctAssignedModules() + run.retakes());
                assertThat(run.passesViaElimination()).isZero();
                assertThat(run.trueTargetDistance()).isBetween(0.0, 1.0);
            }
        }
    }

    @Test
    void finitePoolWithoutMemoryNeverCreditsElimination() {
        SimParams params = SimParams.untilCompletionDefaults().withExamMemory(2, 0.0);
        for (var profile : runner.profiles().subList(0, 15)) {
            for (String policy : Rq3SimulationRunner.POLICIES) {
                assertThat(runner.simulateOne(profile, policy, 1, 43L, params, EventSink.NONE).passesViaElimination()).isZero();
            }
        }
    }

    @Test
    void examMemoryOnlyExcludesWrongOptionsAndStaysOutOfPolicyEvents() {
        SimParams params = SimParams.untilCompletionDefaults().withExamMemory(2, 1.0);
        List<Map<String, Object>> policyEvents = new ArrayList<>();
        List<Map<String, Object>> hiddenEvents = new ArrayList<>();
        EventSink sink = new EventSink() {
            @Override public void policyEvent(Map<String, Object> event) { policyEvents.add(event); }
            @Override public void hiddenEvent(Map<String, Object> event) { hiddenEvents.add(event); }
        };
        int withMemory = 0, without = 0, viaElimination = 0;
        for (var profile : runner.profiles().subList(0, 30)) {
            PolicySingleRun remembered = runner.simulateOne(profile, "S0", 1, 47L, params, sink);
            PolicySingleRun forgotten = runner.simulateOne(profile, "S0", 1, 47L, params.withExamMemory(2, 0.0), EventSink.NONE);
            withMemory += remembered.retakes();
            without += forgotten.retakes();
            viaElimination += remembered.passesViaElimination();
        }
        assertThat(viaElimination).isPositive();
        assertThat(withMemory).isLessThan(without);
        assertThat(policyEvents.toString()).doesNotContain("poolItems", "excludedOptions");
        List<Integer> excluded = new ArrayList<>();
        for (var event : hiddenEvents) {
            if (event.get("groups") instanceof List<?> groups) {
                for (Object group : groups) {
                    if (((Map<?, ?>) group).get("excludedOptions") instanceof List<?> counts) counts.forEach(c -> excluded.add((Integer) c));
                }
            }
        }
        assertThat(excluded).isNotEmpty().allSatisfy(e -> assertThat(e).isBetween(0, Rq3SimulationRunner.OPTION_COUNT - 1));
        assertThat(excluded).anySatisfy(e -> assertThat(e).isPositive());
    }

    @Test
    void everyReplicateStartsFromAFreshLearnerWithNoCarriedExamMemory() {
        // Learner state (hidden knowledge, evidence, attempt counts, remembered wrong options) lives only inside one
        // simulateOne call. A replicate must give the same run whether it is simulated first, alone or after others.
        SimParams params = SimParams.untilCompletionDefaults().withExamMemory(2, 1.0);
        var profile = runner.profiles().get(3);
        long seedOfReplicate5 = Rq3SimulationRunner.BASE_SEED + 5 * 1009L;
        Map<String, PolicySingleRun> alone = new HashMap<>();
        for (String policy : Rq3SimulationRunner.POLICIES) alone.put(policy, runner.simulateOne(profile, policy, 5, seedOfReplicate5, params, EventSink.NONE));
        for (int rep = 1; rep <= 4; rep++) {
            for (String policy : Rq3SimulationRunner.POLICIES) {
                runner.simulateOne(profile, policy, rep, Rq3SimulationRunner.BASE_SEED + rep * 1009L, params, EventSink.NONE);
            }
        }
        for (String policy : Rq3SimulationRunner.POLICIES) {
            assertThat(runner.simulateOne(profile, policy, 5, seedOfReplicate5, params, EventSink.NONE)).isEqualTo(alone.get(policy));
        }
        // Replicates use different seeds, so a fresh learner per replicate still yields varied runs.
        Set<Integer> stepsAcrossReplicates = new HashSet<>();
        for (int rep = 1; rep <= 10; rep++) {
            stepsAcrossReplicates.add(runner.simulateOne(profile, "S0", rep, Rq3SimulationRunner.BASE_SEED + rep * 1009L, params, EventSink.NONE).totalSteps());
        }
        assertThat(stepsAcrossReplicates).hasSizeGreaterThan(1);
    }

    @Test
    void completionOutcomesFollowTheStepDefinitions() {
        List<PolicySingleRun> runs = List.of(run(4, 2, "PATHWAY_RELEASED", 1), run(5, 10, "PATHWAY_RELEASED", 0), run(3, 0, "SAFETY_CAP_REACHED", 0));
        var outcomes = Rq3SimulationRunner.completionOutcomes("S0", runs);
        assertThat(outcomes.completedCount()).isEqualTo(2);
        assertThat(outcomes.safetyCapCount()).isEqualTo(1);
        assertThat(outcomes.meanAssignedModules()).isEqualTo(4.0);
        assertThat(outcomes.meanRetakes()).isEqualTo(4.0);
        assertThat(outcomes.meanTotalSteps()).isEqualTo(8.0);          // (6 + 15 + 3) / 3
        assertThat(outcomes.medianTotalSteps()).isEqualTo(6.0);
        assertThat(outcomes.stallRate()).isEqualTo(0.5);              // 12 retakes / 24 steps
        assertThat(outcomes.meanWastedHours()).isEqualTo(4.0 * Rq3SimulationRunner.HOURS_PER_RETAKE);
        assertThat(outcomes.passesViaElimination()).isEqualTo(1);
    }

    @Test
    void stepHeadToHeadUsesPerProfileMeansAndTieTolerance() {
        var a0 = List.of(List.of(run(4, 0, "PATHWAY_RELEASED", 0)), List.of(run(4, 4, "PATHWAY_RELEASED", 0)), List.of(run(4, 1, "PATHWAY_RELEASED", 0)));
        var other = List.of(List.of(run(4, 3, "PATHWAY_RELEASED", 0)), List.of(run(4, 1, "PATHWAY_RELEASED", 0)), List.of(run(4, 1, "PATHWAY_RELEASED", 0)));
        var result = Rq3SimulationRunner.stepHeadToHead("A0 vs S0", a0, other, 1L);
        assertThat(result.a0Wins()).isEqualTo(1);
        assertThat(result.a0Losses()).isEqualTo(1);
        assertThat(result.ties()).isEqualTo(1);
        assertThat(result.deltaTotalSteps().mean()).isEqualTo(0.0);
    }

    private static PolicySingleRun run(int modules, int retakes, String stop, int viaElimination) {
        return new PolicySingleRun(Map.of(), Map.of(), 0.5, 0.0, "PATHWAY_RELEASED".equals(stop), null, null, null,
                2.0 * (modules + retakes), modules + retakes, modules + retakes, retakes, retakes, 0, modules, 0, stop,
                viaElimination, 0.4);
    }

    @Test
    void sensitivityCheckpointsFollowTheHorizon() {
        assertThat(SimParams.defaults().with(0.2, 0.5, 20, 1.0, false).checkpoints()).containsExactly(0, 5, 10, 15, 20);
        assertThat(SimParams.defaults().with(0.2, 0.5, 80, 1.0, false).checkpoints()).containsExactly(0, 20, 40, 60, 80);
    }

    @Test
    void runsWithoutARunIdGoToANewDemoFolderAndNeverReuseAFolder(@TempDir Path repo) throws Exception {
        Instant now = Instant.parse("2026-12-01T07:30:00Z");
        Path demo = Rq3SimulationRunner.resolveOutputDir(repo, false, null, now);
        assertThat(repo.relativize(demo).toString()).startsWith("documents/research/results/demo/rq3-registered-2026120");
        assertThat(Rq3SimulationRunner.resolveOutputDir(repo, true, " ", now).getFileName().toString())
                .startsWith("rq3-until-completion-");
        assertThat(Rq3SimulationRunner.resolveOutputDir(repo, false, "20261201-rerun", now))
                .isEqualTo(repo.resolve("documents/research/results/rq3/20261201-rerun"));

        Path official = repo.resolve("documents/research/results/rq3/" + Rq3SimulationRunner.RUN_ID);
        Files.createDirectories(official);
        assertThatThrownBy(() -> Rq3SimulationRunner.resolveOutputDir(repo, false, Rq3SimulationRunner.RUN_ID, now))
                .isInstanceOf(IllegalStateException.class).hasMessageContaining("refusing to overwrite");
        Files.createDirectories(demo);
        assertThatThrownBy(() -> Rq3SimulationRunner.resolveOutputDir(repo, false, null, now))
                .isInstanceOf(IllegalStateException.class);
    }

    @Test
    void comparisonReportsMatchDifferenceMissingAndEngineHashOnlyChanges(@TempDir Path dir) throws Exception {
        Path official = Files.createDirectories(dir.resolve("official"));
        Path run = Files.createDirectories(dir.resolve("run"));
        Files.writeString(official.resolve("report.json"), "{\"engineSourceSha256\":{\"a\":\"1\"},\"value\":1}");
        Files.writeString(official.resolve("events.jsonl.gz"), "events");
        Files.writeString(run.resolve("report.json"), "{\"engineSourceSha256\":{\"a\":\"2\"},\"value\":1}");
        Files.writeString(run.resolve("events.jsonl.gz"), "events");
        Files.writeString(run.resolve("hidden-state.jsonl.gz"), "hidden");
        Files.writeString(official.resolve("SHA256SUMS.txt"),
                Rq3SimulationRunner.sha256File(official.resolve("report.json")) + "  report.json\n"
                        + Rq3SimulationRunner.sha256File(official.resolve("events.jsonl.gz")) + "  events.jsonl.gz\n");

        List<String> lines = Rq3SimulationRunner.compareWithOfficial(run, official);
        assertThat(lines.get(0)).startsWith("MATCH (results identical").endsWith("report.json");
        assertThat(lines.get(1)).isEqualTo("MATCH  events.jsonl.gz");
        assertThat(lines.get(2)).isEqualTo("MISSING  hidden-state.jsonl.gz");

        Files.writeString(run.resolve("report.json"), "{\"engineSourceSha256\":{\"a\":\"1\"},\"value\":2}");
        assertThat(Rq3SimulationRunner.compareWithOfficial(run, official).get(0)).isEqualTo("DIFFERENT  report.json");
        assertThat(Rq3SimulationRunner.compareWithOfficial(run, dir.resolve("none")).get(0)).startsWith("NO OFFICIAL CHECKSUMS");
    }
}
