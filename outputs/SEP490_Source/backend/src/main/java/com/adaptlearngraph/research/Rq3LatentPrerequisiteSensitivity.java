package com.adaptlearngraph.research;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.SerializationFeature;

import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Instant;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * RQ3 sensitivity: some unachieved prerequisites are already known by the learner but carry no official evidence.
 * S1 front-loads them regardless; A0 adds a prerequisite only after an assessment reveals a failing prerequisite group.
 * All other parameters are the frozen primary configuration. Writes one summary JSON and does not touch the
 * published run directory or the frontend fixture. Usage:
 * {@code Rq3LatentPrerequisiteSensitivity <repoRoot> <outDir> [gitCommit]}.
 */
public final class Rq3LatentPrerequisiteSensitivity {

    public static final List<Double> SHARES = List.of(0.0, 0.25, 0.50, 0.75, 1.0);

    private Rq3LatentPrerequisiteSensitivity() {}

    public static void main(String[] args) throws Exception {
        Path repoRoot = Path.of(args[0]).toAbsolutePath().normalize();
        Path outDir = Path.of(args[1]).toAbsolutePath().normalize();
        String commit = args.length > 2 ? args[2] : "unknown";
        Rq3SimulationRunner runner = Rq3SimulationRunner.fromWorkspace(repoRoot);
        Rq3SimulationRunner.SimParams params = Rq3SimulationRunner.SimParams.defaults();
        long started = System.nanoTime();
        List<Map<String, Object>> rows = new ArrayList<>();
        for (double share : SHARES) {
            runner.withLatentKnownPrerequisiteShare(share);
            Rq3SimulationRunner.ExperimentReport r = runner.runFullExperiment(
                    Rq3SimulationRunner.BASE_SEED, Rq3SimulationRunner.DEFAULT_REPLICATES, params,
                    Rq3SimulationRunner.EventSink.NONE, false);
            int b = params.budget();
            int a0BetterThanS1 = 0, tiesS1 = 0, s1BetterThanA0 = 0;
            for (Rq3SimulationRunner.ProfileSummary p : r.profiles()) {
                double d = p.deltaTargetDistanceA0vsS1();
                if (d > 1e-9) a0BetterThanS1++;
                else if (d < -1e-9) s1BetterThanA0++;
                else tiesS1++;
            }
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("latentKnownPrerequisiteShare", share);
            row.put("dS0", r.s0MeanTargetTrajectory().get(b));
            row.put("dA0", r.a0MeanTargetTrajectory().get(b));
            row.put("dS1", r.s1MeanTargetTrajectory().get(b));
            row.put("gapS0", r.s0MeanGapTrajectory().get(b));
            row.put("gapA0", r.a0MeanGapTrajectory().get(b));
            row.put("gapS1", r.s1MeanGapTrajectory().get(b));
            row.put("targetTrajectoryS0", r.s0MeanTargetTrajectory());
            row.put("targetTrajectoryA0", r.a0MeanTargetTrajectory());
            row.put("targetTrajectoryS1", r.s1MeanTargetTrajectory());
            row.put("deltaS0minusA0", r.deltaTargetDistanceA0vsS0());
            row.put("deltaS1minusA0", r.deltaTargetDistanceA0vsS1());
            row.put("a0WinsTiesLossesVsS0", List.of(r.a0WinsOverS0(), r.a0TiesWithS0(), r.a0LossesToS0()));
            row.put("a0BetterTiesWorseVsS1", List.of(a0BetterThanS1, tiesS1, s1BetterThanA0));
            row.put("a0MeanSupplementedPrerequisites", r.a0MeanSupplementedPrerequisites());
            row.put("meanLearningActions", Map.of("S0", r.s0MeanLearningActions(), "A0", r.a0MeanLearningActions(), "S1", r.s1MeanLearningActions()));
            row.put("meanAssessments", Map.of("S0", r.s0MeanAssessments(), "A0", r.a0MeanAssessments(), "S1", r.s1MeanAssessments()));
            row.put("secondaryOutcomes", r.secondaryOutcomes());
            row.put("byPrerequisiteExposure", r.byPrerequisiteExposure());
            rows.add(row);
            System.out.printf("share=%.2f D S0=%.4f A0=%.4f S1=%.4f  S1-A0=%+.4f [%+.4f, %+.4f]%n", share,
                    r.s0MeanTargetTrajectory().get(b), r.a0MeanTargetTrajectory().get(b), r.s1MeanTargetTrajectory().get(b),
                    r.deltaTargetDistanceA0vsS1().mean(), r.deltaTargetDistanceA0vsS1().ci95Low(), r.deltaTargetDistanceA0vsS1().ci95High());
        }
        runner.withLatentKnownPrerequisiteShare(0.0);
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("analysis", "RQ3 latent-known prerequisite sensitivity");
        out.put("generatedAt", Instant.now().toString());
        out.put("gitCommit", commit);
        out.put("gitWorkingTree", "uncommitted changes may be present; engineSourceSha256 identifies the exact sources");
        out.put("baseSeed", Rq3SimulationRunner.BASE_SEED);
        out.put("replicates", Rq3SimulationRunner.DEFAULT_REPLICATES);
        out.put("profiles", runner.profiles().size());
        out.put("primaryParameters", params);
        out.put("definition", "For each learner and replicate, each unachieved prerequisite outside the learning needs (the set S1 front-loads) "
                + "is independently marked as already known with probability = share; its initial hidden knowledge is then drawn from "
                + "0.80-0.95 (the range used for officially achieved requirements). It still has no official evidence. Draws are keyed by "
                + "seed, learner and requirement, so all three policies see the same learners.");
        out.put("deltaSigns", "deltaS0minusA0 > 0 and deltaS1minusA0 > 0 mean A0 is closer to the target");
        out.put("runtimeSeconds", Math.round((System.nanoTime() - started) / 1e9));
        out.put("engineSourceSha256", runner.runFullExperiment(Rq3SimulationRunner.BASE_SEED, 1, params,
                Rq3SimulationRunner.EventSink.NONE, false).engineSourceSha256());
        out.put("rows", rows);
        Files.createDirectories(outDir);
        new ObjectMapper().enable(SerializationFeature.INDENT_OUTPUT).writeValue(outDir.resolve("report.json").toFile(), out);
        System.out.println("Wrote " + outDir.resolve("report.json"));
    }
}
