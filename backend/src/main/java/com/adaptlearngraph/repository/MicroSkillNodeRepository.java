package com.adaptlearngraph.repository;

import com.adaptlearngraph.constants.TransactionManagers;
import com.adaptlearngraph.entities.MicroSkillNode;
import org.springframework.data.neo4j.repository.query.Query;
import org.springframework.data.repository.Repository;
import org.springframework.data.repository.query.Param;
import org.springframework.transaction.annotation.Transactional;

/**
 * Organization-scoped access to {@code :MicroSkill} and the skill-to-skill prerequisite relationships. Reads that
 * return whole prerequisite edges run through {@code Neo4jClient}; no unscoped CRUD is exposed.
 */
public interface MicroSkillNodeRepository extends Repository<MicroSkillNode, String> {

    boolean existsByOrganizationIdAndCode(String organizationId, String code);

    @Query("""
            MATCH (s:MicroSkill)
            WHERE s.organizationId = $organizationId
              AND s.id <> $id
              AND toUpper(coalesce(s.code, '')) = toUpper($code)
            RETURN count(s) > 0 AS exists
            """)
    boolean existsByOrganizationIdAndCodeAndIdNot(@Param("organizationId") String organizationId,
            @Param("code") String code, @Param("id") String id);

    // MERGE with ON CREATE / ON MATCH sets (same organization).
    @Transactional(TransactionManagers.NEO4J)
    @Query("""
            MERGE (s:MicroSkill {id: $id})
            ON CREATE SET
                s.organizationId = $organizationId,
                s.code = $code,
                s.name = $name,
                s.description = $description,
                s.definition = $description,
                s.status = $status,
                s.version = '0.10.0',
                s.reviewStatus = 'APPROVED',
                s.departmentId = $departmentId,
                s.departmentName = $departmentName,
                s.jobPositionCode = $jobPositionCode,
                s.jobPositionTitle = $jobPositionTitle,
                s.createdAt = datetime($createdAt),
                s.updatedAt = datetime($updatedAt)
            ON MATCH SET
                s.code = $code,
                s.name = $name,
                s.description = $description,
                s.definition = $description,
                s.status = $status,
                s.departmentId = CASE WHEN $departmentId IS NOT NULL AND $departmentId <> '' THEN $departmentId ELSE s.departmentId END,
                s.departmentName = CASE WHEN $departmentName IS NOT NULL AND $departmentName <> '' THEN $departmentName ELSE s.departmentName END,
                s.jobPositionCode = CASE WHEN $jobPositionCode IS NOT NULL AND $jobPositionCode <> '' THEN $jobPositionCode ELSE s.jobPositionCode END,
                s.jobPositionTitle = CASE WHEN $jobPositionTitle IS NOT NULL AND $jobPositionTitle <> '' THEN $jobPositionTitle ELSE s.jobPositionTitle END,
                s.updatedAt = datetime($updatedAt)
            """)
    void merge(@Param("id") String id, @Param("organizationId") String organizationId, @Param("code") String code,
            @Param("name") String name, @Param("description") String description,
            @Param("status") String status,
            @Param("departmentId") String departmentId, @Param("departmentName") String departmentName,
            @Param("jobPositionCode") String jobPositionCode, @Param("jobPositionTitle") String jobPositionTitle,
            @Param("createdAt") String createdAt, @Param("updatedAt") String updatedAt);

    // Aggregate distinct relationships to avoid Cartesian product inflation.
    @Query("""
            MATCH (s:MicroSkill {id: $id})
            WHERE s.organizationId = $organizationId
            OPTIONAL MATCH (role:TargetRole)-[r:REQUIRES_SKILL]->(s)
            OPTIONAL MATCH (s)-[p1:HAS_SKILL_PREREQUISITE|PREREQUISITE_OF]->()
            OPTIONAL MATCH ()-[p2:HAS_SKILL_PREREQUISITE|PREREQUISITE_OF]->(s)
            OPTIONAL MATCH (:LearningModule)-[t:TEACHES]->(s)
            RETURN count(DISTINCT r) + count(DISTINCT p1) + count(DISTINCT p2) + count(DISTINCT t) AS totalDeps
            """)
    Long countDependencies(@Param("id") String id, @Param("organizationId") String organizationId);

    @Transactional(TransactionManagers.NEO4J)
    @Query("""
            MATCH (s:MicroSkill {id: $id})
            WHERE s.organizationId = $organizationId
            DETACH DELETE s
            """)
    void detachDelete(@Param("organizationId") String organizationId, @Param("id") String id);

    // Variable-length path over two relationship types; endpoints are matched by id or code inside one organization.
    @Query("""
            MATCH (source:MicroSkill), (target:MicroSkill)
            WHERE source.organizationId = $organizationId AND target.organizationId = $organizationId
              AND (source.id = $fromSkillId OR source.code = $fromSkillId)
              AND (target.id = $toSkillId OR target.code = $toSkillId)
            MATCH p = (source)-[:HAS_SKILL_PREREQUISITE|PREREQUISITE_OF*1..25]->(target)
            RETURN count(p) > 0 AS hasPath
            """)
    Boolean hasPrerequisitePath(@Param("organizationId") String organizationId,
            @Param("fromSkillId") String fromSkillId, @Param("toSkillId") String toSkillId);

    // Relationship delete: both endpoints must belong to the requesting organization.
    @Transactional(TransactionManagers.NEO4J)
    @Query("""
            MATCH (source:MicroSkill)-[rel:HAS_SKILL_PREREQUISITE|PREREQUISITE_OF]->(target:MicroSkill)
            WHERE source.organizationId = $organizationId AND target.organizationId = $organizationId
              AND (source.id = $sourceSkillId OR source.code = $sourceSkillId)
              AND (target.id = $targetSkillId OR target.code = $targetSkillId)
            DELETE rel
            """)
    void deletePrerequisite(@Param("organizationId") String organizationId,
            @Param("sourceSkillId") String sourceSkillId, @Param("targetSkillId") String targetSkillId);
}