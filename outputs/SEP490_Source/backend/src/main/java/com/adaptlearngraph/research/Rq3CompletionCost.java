package com.adaptlearngraph.research;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.SerializationFeature;

import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * RQ3 completion analysis: reruns the primary configuration with a budget large enough that every learner-replicate run
 * closes its initial gap, so cost to completion is observed rather than right-censored at 40 units. All other
 * parameters are the frozen primary configuration. Writes report.json and per-profile.csv to the given directory and does
 * not touch the published run directory or the frontend fixture. Usage:
 * {@code Rq3CompletionCost <repoRoot> <outDir> [gitCommit]}.
 */
public final class Rq3CompletionCost {

    public static final int COMPLETION_BUDGET = 400;

    private Rq3CompletionCost() {}

    public static void main(String[] args) throws Exception {
        Path repoRoot = Path.of(args[0]).toAbsolutePath().normalize();
        Path outDir = Path.of(args[1]).toAbsolutePath().normalize();
        String commit = args.length > 2 ? args[2] : "unknown";
        Rq3SimulationRunner runner = Rq3SimulationRunner.fromWorkspace(repoRoot);
        Rq3SimulationRunner.SimParams primary = Rq3SimulationRunner.SimParams.defaults();
        Rq3SimulationRunner.SimParams params = primary.with(primary.eta(), primary.lambda(), COMPLETION_BUDGET,
                primary.assessmentCost(), false);
        long started = System.nanoTime();
        Rq3SimulationRunner.ExperimentReport r = runner.runFullExperiment(Rq3SimulationRunner.BASE_SEED,
                Rq3SimulationRunner.DEFAULT_REPLICATES, params, Rq3SimulationRunner.EventSink.NONE, false);

        List<Rq3SimulationRunner.ProfileSummary> ps = r.profiles();
        double[] s0MinusA0 = ps.stream().mapToDouble(p -> p.s0MeanBudgetUsed() - p.a0MeanBudgetUsed()).toArray();
        double[] a0MinusS1 = ps.stream().mapToDouble(p -> p.a0MeanBudgetUsed() - p.s1MeanBudgetUsed()).toArray();

        StringBuilder csv = new StringBuilder("profileId,roleLevel,unachievedPrerequisiteCount,targetRequirementCount,"
                + "s0Cost,a0Cost,s1Cost,s0LearningActions,a0LearningActions,s1LearningActions,"
                + "s0Assessments,a0Assessments,s1Assessments\n");
        for (Rq3SimulationRunner.ProfileSummary p : ps) {
            csv.append(String.join(",", p.profileId(), p.roleLevel(), String.valueOf(p.unachievedPrerequisiteCount()),
                    String.valueOf(p.targetRequirementCount()),
                    String.valueOf(p.s0MeanBudgetUsed()), String.valueOf(p.a0MeanBudgetUsed()), String.valueOf(p.s1MeanBudgetUsed()),
                    String.valueOf(p.s0MeanLearningActions()), String.valueOf(p.a0MeanLearningActions()), String.valueOf(p.s1MeanLearningActions()),
                    String.valueOf(p.s0MeanAssessments()), String.valueOf(p.a0MeanAssessments()), String.valueOf(p.s1MeanAssessments())))
                    .append('\n');
        }

        Map<String, Object> out = new LinkedHashMap<>();
        out.put("analysis", "RQ3 cost to completion (uncensored)");
        out.put("generatedAt", Instant.now().toString());
        out.put("gitCommit", commit);
        out.put("gitWorkingTree", "uncommitted changes may be present; engineSourceSha256 identifies the exact sources");
        out.put("baseSeed", Rq3SimulationRunner.BASE_SEED);
        out.put("replicates", Rq3SimulationRunner.DEFAULT_REPLICATES);
        out.put("profiles", ps.size());
        out.put("parameters", params);
        out.put("definition", "Same learners, random streams and policies as the primary run; only the budget is raised to "
                + COMPLETION_BUDGET + " units so that runs stop when the pathway is complete. A learner's cost is the mean over "
                + "replicates of the units spent (learning actions plus assessment attempts, including failures and retakes).");
        out.put("secondaryOutcomes", r.secondaryOutcomes());
        out.put("pairedCompleteCaseCost", r.pairedCompleteCaseCost());
        out.put("costS0minusA0", Rq3SimulationRunner.bootstrap(s0MinusA0, Rq3SimulationRunner.BASE_SEED, 10000));
        out.put("costA0minusS1", Rq3SimulationRunner.bootstrap(a0MinusS1, Rq3SimulationRunner.BASE_SEED + 7, 10000));
        out.put("byPrerequisiteExposure", r.byPrerequisiteExposure());
        out.put("byRoleLevel", r.byRoleLevel());
        out.put("targetDistanceAtCompletion", Map.of(
                "S0", r.s0MeanTargetTrajectory().get(COMPLETION_BUDGET),
                "A0", r.a0MeanTargetTrajectory().get(COMPLETION_BUDGET),
                "S1", r.s1MeanTargetTrajectory().get(COMPLETION_BUDGET)));
        out.put("runtimeSeconds", Math.round((System.nanoTime() - started) / 1e9));
        out.put("engineSourceSha256", r.engineSourceSha256());
        out.put("inputSha256", r.inputSha256());

        Files.createDirectories(outDir);
        new ObjectMapper().enable(SerializationFeature.INDENT_OUTPUT).writeValue(outDir.resolve("report.json").toFile(), out);
        Files.writeString(outDir.resolve("per-profile.csv"), csv.toString());
        System.out.println("Wrote " + outDir);
    }
}
