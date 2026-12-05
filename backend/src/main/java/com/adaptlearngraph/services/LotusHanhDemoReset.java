package com.adaptlearngraph.services;

import com.adaptlearngraph.dtos.DemoResetResultDto;
import com.adaptlearngraph.repository.LotusHanhResetStore;
import io.minio.MinioClient;
import io.minio.RemoveObjectArgs;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.ArrayList;
import java.util.List;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

/** Restores the seeded Lotus backup learner to the start of step 12. */
public final class LotusHanhDemoReset {
    private static final Logger log = LoggerFactory.getLogger(LotusHanhDemoReset.class);

    private final LotusHanhResetStore store;
    private final MinioClient files;
    private final String bucket;
    private final String token;

    public LotusHanhDemoReset(LotusHanhResetStore store, MinioClient files, String bucket, String token) {
        this.store = store;
        this.files = files;
        this.bucket = bucket;
        this.token = token;
    }

    DemoResetResultDto restore(String suppliedToken) {
        if (token.isBlank()) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Lotus demo reset is unavailable");
        if (suppliedToken == null || !MessageDigest.isEqual(
                token.getBytes(StandardCharsets.UTF_8), suppliedToken.getBytes(StandardCharsets.UTF_8))) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Lotus demo reset token required");
        }

        var result = store.clearLearningHistory();
        if (result == null) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "The seeded Lotus employee is unavailable");
        }

        int removed = 0;
        List<String> warnings = new ArrayList<>();
        for (String key : result.certificateFiles()) {
            try {
                if (store.removeUnusedCertificateFile(key, () -> removeFile(key))) removed++;
            } catch (RuntimeException failure) {
                log.warn("Lotus demo reset could not remove a private certificate file", failure);
                if (warnings.isEmpty()) warnings.add("Certificate file cleanup is incomplete. Retry the Lotus Hanh reset.");
            }
        }
        return new DemoResetResultDto(0, 0, 0, result.rows() + removed, 0, removed, result.organizations(), List.copyOf(warnings));
    }

    private void removeFile(String key) {
        if (files == null) throw new IllegalStateException("Private learning file storage is unavailable");
        try {
            files.removeObject(RemoveObjectArgs.builder().bucket(bucket).object(key).build());
        } catch (Exception failure) {
            throw new IllegalStateException("Could not remove the private certificate file", failure);
        }
    }
}
