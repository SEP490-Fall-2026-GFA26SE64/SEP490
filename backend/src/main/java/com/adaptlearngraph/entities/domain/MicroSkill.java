package com.adaptlearngraph.entities.domain;

import java.time.Instant;
import java.util.Objects;

public final class MicroSkill {
    private final MicroSkillId id;
    private final String organizationId;
    private final String code;
    private final String name;
    private final String description;
    private final SkillStatus status;
    private final Instant createdAt;
    private final Instant updatedAt;
    private final SkillProvision provision;
    private final String version;
    private final String expectedVersion;
    private final String departmentId;
    private final String departmentName;
    private final String jobPositionCode;
    private final String jobPositionTitle;

    public MicroSkill(
            MicroSkillId id,
            String organizationId,
            String code,
            String name,
            String description,
            SkillStatus status,
            Instant createdAt,
            Instant updatedAt) {
        this(id, organizationId, code, name, description, status, createdAt, updatedAt, SkillProvision.empty(), null, null, null, null, null, null);
    }

    public MicroSkill(MicroSkillId id, String organizationId, String code, String name, String description,
            SkillStatus status, Instant createdAt, Instant updatedAt,
            SkillProvision provision, String version, String expectedVersion) {
        this(id, organizationId, code, name, description, status, createdAt, updatedAt, provision, version, expectedVersion, null, null, null, null);
    }

    public MicroSkill(MicroSkillId id, String organizationId, String code, String name, String description,
            SkillStatus status, Instant createdAt, Instant updatedAt,
            SkillProvision provision, String version, String expectedVersion,
            String departmentId, String departmentName, String jobPositionCode, String jobPositionTitle) {
        this.id = Objects.requireNonNull(id, "MicroSkill id cannot be null");
        this.organizationId = requireNonBlank(organizationId, "organizationId cannot be blank");
        this.code = normalizeCode(code);
        this.name = requireNonBlank(name, "name cannot be blank").trim();
        this.description = description != null ? description.trim() : "";
        this.status = Objects.requireNonNullElse(status, SkillStatus.ACTIVE);
        this.createdAt = Objects.requireNonNullElseGet(createdAt, Instant::now);
        this.updatedAt = Objects.requireNonNullElseGet(updatedAt, Instant::now);
        this.provision = Objects.requireNonNull(provision);
        this.version = version;
        this.expectedVersion = expectedVersion;
        this.departmentId = departmentId != null && !departmentId.isBlank() ? departmentId.trim() : null;
        this.departmentName = departmentName != null && !departmentName.isBlank() ? departmentName.trim() : null;
        this.jobPositionCode = jobPositionCode != null && !jobPositionCode.isBlank() ? jobPositionCode.trim() : null;
        this.jobPositionTitle = jobPositionTitle != null && !jobPositionTitle.isBlank() ? jobPositionTitle.trim() : null;
    }

    public static MicroSkill createNew(
            String organizationId,
            String code,
            String name,
            String description) {
        Instant now = Instant.now();
        return new MicroSkill(
                MicroSkillId.generate(),
                organizationId,
                code,
                name,
                description,
                SkillStatus.ACTIVE,
                now,
                now, SkillProvision.empty(), java.util.UUID.randomUUID().toString(), null);
    }

    public MicroSkill update(
            String newName,
            String newDescription,
            SkillStatus newStatus) {
        return update(this.code, newName, newDescription, newStatus);
    }

    public MicroSkill update(
            String newCode,
            String newName,
            String newDescription,
            SkillStatus newStatus) {
        return new MicroSkill(
                this.id,
                this.organizationId,
                newCode != null && !newCode.isBlank() ? newCode : this.code,
                newName != null ? newName : this.name,
                newDescription != null ? newDescription : this.description,
                newStatus != null ? newStatus : this.status,
                this.createdAt,
                Instant.now(), this.provision, java.util.UUID.randomUUID().toString(), this.version,
                this.departmentId, this.departmentName, this.jobPositionCode, this.jobPositionTitle);
    }

    public MicroSkill withProvision(SkillProvision value) {
        return new MicroSkill(id, organizationId, code, name, description, status, createdAt, updatedAt,
                value == null ? provision : value, version, expectedVersion,
                departmentId, departmentName, jobPositionCode, jobPositionTitle);
    }

    public MicroSkill withScope(String departmentId, String departmentName, String jobPositionCode, String jobPositionTitle) {
        return new MicroSkill(id, organizationId, code, name, description, status, createdAt, updatedAt,
                provision, version, expectedVersion,
                departmentId != null && !departmentId.isBlank() ? departmentId : this.departmentId,
                departmentName != null && !departmentName.isBlank() ? departmentName : this.departmentName,
                jobPositionCode != null && !jobPositionCode.isBlank() ? jobPositionCode : this.jobPositionCode,
                jobPositionTitle != null && !jobPositionTitle.isBlank() ? jobPositionTitle : this.jobPositionTitle);
    }

    public SkillProvision getProvision() { return provision; }
    public String getVersion() { return version; }
    public String getExpectedVersion() { return expectedVersion; }
    public String getDepartmentId() { return departmentId; }
    public String getDepartmentName() { return departmentName; }
    public String getJobPositionCode() { return jobPositionCode; }
    public String getJobPositionTitle() { return jobPositionTitle; }

    private static String requireNonBlank(String value, String message) {
        if (value == null || value.isBlank()) {
            throw new IllegalArgumentException(message);
        }
        return value;
    }

    private static String normalizeCode(String code) {
        requireNonBlank(code, "code cannot be blank");
        return code.trim().toUpperCase();
    }

    public MicroSkillId getId() {
        return id;
    }

    public String getOrganizationId() {
        return organizationId;
    }

    public String getCode() {
        return code;
    }

    public String getName() {
        return name;
    }

    public String getDescription() {
        return description;
    }

    public SkillStatus getStatus() {
        return status;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }
}
