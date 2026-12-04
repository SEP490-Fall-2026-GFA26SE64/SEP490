package com.adaptlearngraph.repository;

import com.adaptlearngraph.constants.TransactionManagers;
import com.adaptlearngraph.entities.SubscriptionPlanEntity;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.Repository;
import org.springframework.data.repository.query.Param;
import org.springframework.transaction.annotation.Transactional;

/**
 * Global subscription plans; versions are immutable and appended. The effective version is the highest revision whose
 * effective_from has been reached; a later revision with a future effective_from is a scheduled change.
 * current_version_id is advanced to the effective version on each write and is not the source of truth for reads.
 */
public interface SubscriptionPlanJpaRepository extends Repository<SubscriptionPlanEntity, UUID> {
    String SELECT = """
            select new com.adaptlearngraph.repository.SubscriptionPlanJpaRepository$Current(p.planId, p.code, v.versionId,
                v.revision, v.name, v.description, v.priceVnd, v.currency, v.durationMonths, v.employeeSeats, v.createdAt,
                v.createdBy, v.effectiveFrom)
            from SubscriptionPlanEntity p join SubscriptionPlanVersionEntity v on v.planId = p.planId
            """;
    String EFFECTIVE = SELECT + """
            where v.revision = (select max(x.revision) from SubscriptionPlanVersionEntity x
                where x.planId = p.planId and x.effectiveFrom <= :now)
            """;
    String LATEST = SELECT + """
            where v.revision = (select max(x.revision) from SubscriptionPlanVersionEntity x where x.planId = p.planId)
            """;

    record Current(UUID planId, String code, UUID versionId, Long revision, String name, String description, Long priceVnd,
                   String currency, Integer durationMonths, Integer employeeSeats, Instant createdAt, UUID createdBy,
                   Instant effectiveFrom) {}

    @Query(EFFECTIVE + "order by v.employeeSeats, p.code")
    List<Current> effectivePlans(@Param("now") Instant now);

    @Query(EFFECTIVE + "and p.planId = :planId")
    Optional<Current> effective(@Param("planId") UUID planId, @Param("now") Instant now);

    @Query(LATEST + "and v.effectiveFrom > :now")
    List<Current> scheduledPlans(@Param("now") Instant now);

    @Query(LATEST + "and p.planId = :planId")
    Optional<Current> latest(@Param("planId") UUID planId);

    @Query(value = "SELECT plan_id FROM platform.subscription_plan WHERE plan_id = :planId FOR UPDATE", nativeQuery = true)
    Optional<UUID> lock(@Param("planId") UUID planId);

    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Transactional(TransactionManagers.JPA)
    @Query("update SubscriptionPlanEntity p set p.currentVersionId = :versionId where p.planId = :planId")
    int point(@Param("planId") UUID planId, @Param("versionId") UUID versionId);
}
