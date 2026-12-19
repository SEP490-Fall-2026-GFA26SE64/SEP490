package com.adaptlearngraph.config;

import com.adaptlearngraph.constants.LocalDemoIdentity;
import com.adaptlearngraph.dtos.OfficialQuestionBankManifest;
import com.adaptlearngraph.repository.DevelopmentSeedJpaRepository;
import com.adaptlearngraph.repository.TechnicalVersionSeedJpaRepository;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import static com.adaptlearngraph.dtos.OfficialQuestionBankManifest. *;

/** Explicit fresh-main development projection. Never a generic tenant resolver or live bank transfer. */
public final class MainDevelopmentBankSeed {
    private static final Map<String, String> HASHES = new ConcurrentHashMap<>();

    public static final UUID ORGANIZATION = UUID.fromString("e0000000-0000-0000-0000-000000000001");
    private MainDevelopmentBankSeed() {}

    public static UUID id(String name) {
        return UUID.nameUUIDFromBytes(("workspace-seed:v2:" + ORGANIZATION + ":" + name).getBytes(StandardCharsets.UTF_8));
    }

    public static UUID projected(String kind, UUID original) {
        return id(kind + ":" + original);
    }

    public static UUID seId(String name) {
        return switch (name) {
            case "bank" -> projected("bank", SoftwareDevelopmentSeed.id("bank"));
            case "model", "mapping", "parameters" -> id("se:" + name);
            default -> id("se:" + name);
        };
    }

    public static UUID securityId(String name) {
        return id("security:" + name);
    }

    public static UUID securityBank() {
        return projected("bank", LocalDemoIdentity.BANK);
    }

    public static boolean catalog(UUID org, String jobPosition) {
        return ORGANIZATION.equals(org) && Set.of(LocalDemoIdentity.OCC, SoftwareDevelopmentSeed.JOB_POSITION).contains(jobPosition);
    }

    public static boolean sourceCatalog(Set<String> jobPositions) {
        return Set.of("OCC-15-1252.00", "OCC-15-1243.00", "OCC-15-1253.00", "OCC-15-1299.08", "OCC-15-1212.00").containsAll(jobPositions);
    }

    public static UUID bank(String jobPosition) {
        return LocalDemoIdentity.OCC.equals(jobPosition) ? securityBank() : SoftwareDevelopmentSeed.JOB_POSITION.equals(jobPosition)
            ? seId("bank") : null;
    }

    /** Internal provenance for the exact main seed; not an API/public item projection. */
    public static JsonNode projectedManifest(String jobPosition) {
        if (!catalog(ORGANIZATION, jobPosition)) {
            throw new IllegalArgumentException("Unsupported development bank scope");
        }
        try {
            var source = LocalDemoIdentity.OCC.equals(jobPosition) ? securitySource() : parse(SoftwareDevelopmentSeed.bankBytes(),
                OfficialQuestionBankManifest.class);
            return JSON.valueToTree(project(source));
        } catch (IOException invalid) {
            throw new IllegalStateException("Development bank source unavailable", invalid);
        }
    }

    static OfficialQuestionBankManifest project(OfficialQuestionBankManifest source) {
        UUID bank = projected("bank", source.questionBank().id());
        var items = new ArrayList<Item>();
        var versions = new HashSet<UUID>();
        var identities = new HashSet<UUID>();
        for (var item : source.items()) {
            require(hash(content(source.questionBank().id(), item)).equals(item.contentHash()), "Original seed item drift");
            UUID version = projected("item-version", item.itemVersionId()), identity = projected("item", item.itemId());
            require(versions.add(version) && identities.add(identity), "Projected seed identity collision");
            var projected = new Item(version, identity, item.version(), item.microSkillId(), item.microSkillName(),
                item.difficulty(), item.prompt(), item.responseSchema(), item.protectedKey(), item.publicationState(),
                "");
            items.add(new Item(version, identity, item.version(), item.microSkillId(), item.microSkillName(), item.difficulty(),
                item.prompt(), item.responseSchema(), item.protectedKey(), item.publicationState(), hash(content(bank,
                projected))));
        }
        return new OfficialQuestionBankManifest(source.formatVersion(), source.manifestVersion() + "-technova-seed-v2",
            source.catalogVersion(), source.sourceSha256(), source.scopeSha256(), source.jobPositionId(), new Bank(bank,
            source.questionBank().name()), List.copyOf(items));
    }

    static OfficialQuestionBankManifest securitySource() {
        try (var in = MainDevelopmentBankSeed.class.getResourceAsStream("/db/seed/question-bank-15-1212.00-v1-ontology-v09.json")) {
            if (in == null) {
                throw new IllegalStateException("Security source missing");
            }
            byte[] bytes = in.readAllBytes();
            require(sha256(bytes).equals("08349b4cf50c4e12ff5700cb428606c09377298516c968f3c5fc42d23aaaf221"), "Security source drift");
            return parse(bytes, OfficialQuestionBankManifest.class);
        } catch (IOException invalid) {
            throw new IllegalStateException("Security source unavailable", invalid);
        }
    }

    public static String projectionHash(String jobPosition) {
        return HASHES.computeIfAbsent(jobPosition, MainDevelopmentBankSeed::calculateProjectionHash);
    }

    private static String calculateProjectionHash(String jobPosition) {
        try {
            var source = LocalDemoIdentity.OCC.equals(jobPosition) ? securitySource() : parse(SoftwareDevelopmentSeed.bankBytes(),
                OfficialQuestionBankManifest.class);
            require(catalog(ORGANIZATION, jobPosition) && jobPosition.equals(source.jobPositionId()), "Unsupported seed scope");
            // Historical technical pins used the original wire field. A Java/API rename must not
            // change immutable fitted/model provenance or force existing seeded versions to be replaced.
            var provenance = JSON.valueToTree(Map.of("namespace", "workspace-seed:v2", "organization", ORGANIZATION,
                "source", source, "projected", project(source)));
            for (String part : List.of("source", "projected")) {
                var manifest = (ObjectNode) provenance.path(part);
                manifest.set("occupationId", manifest.remove("jobPositionId"));
                // These are the original, pinned catalog/scope bytes before the terminology-only refactor.
                if (LocalDemoIdentity.OCC.equals(jobPosition)) {
                    manifest.put("sourceSha256", "6bb30de3dea6afa5aa306246b74ae696c896338991949bb9f392fd79f51a9b02");
                    manifest.put("scopeSha256", "454b5531a43dba70c29597d866cb29f5e614a02de5e6e596c379bb2712c667a6");
                } else {
                    manifest.put("sourceSha256", "f7325462f0e8810624c05141798a3ca330b6ae8fb3844fc6e1437951e79832f7");
                }
            }
            return hash(provenance);
        } catch (IOException invalid) {
            throw new IllegalStateException(invalid);
        }
    }

    static void prepareOwner(DevelopmentSeedJpaRepository seeds) {
        UUID actor = id("bank-owner");
        seeds.upsertActiveOrganization(ORGANIZATION, "TECHNOVA", "TechNova Cognitive Labs");
        require(seeds.activeOrganizationExists(ORGANIZATION, "TECHNOVA"), "TechNova owner tenant drift");
        seeds.insertAccountIgnoringConflicts(actor, ORGANIZATION, "technova-bank-seed-owner.invalid", "technova-bank-seed-owner.invalid",
            "DEVELOPMENT_NO_LOGIN");
        require(seeds.fixtureAccountExists(actor, ORGANIZATION, "technova-bank-seed-owner.invalid", "DEVELOPMENT_NO_LOGIN"),
            "TechNova seed creator drift");
    }

    static void requireFreshOrProjected(TechnicalVersionSeedJpaRepository technical) {
        if (technical.anyQuestionBank(List.of(LocalDemoIdentity.BANK, SoftwareDevelopmentSeed.id("bank")))) {
            throw new IllegalStateException("Fresh main seed refuses legacy-bank ownership drift; existing banks/data are retained");
        }
    }
}
