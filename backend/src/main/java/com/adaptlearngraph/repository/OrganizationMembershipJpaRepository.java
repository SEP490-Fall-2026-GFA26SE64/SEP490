package com.adaptlearngraph.repository;

import com.adaptlearngraph.constants.TransactionManagers;
import com.adaptlearngraph.entities.OrganizationMembershipEntity;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.Repository;
import org.springframework.data.repository.query.Param;
import org.springframework.transaction.annotation.Transactional;

/** Organization memberships; every read and write is scoped by organization (or by the acting account itself). */
public interface OrganizationMembershipJpaRepository
        extends Repository<OrganizationMembershipEntity, UUID>, InsertOnlyRepository<OrganizationMembershipEntity> {

    /** Trusted Admin assignment; browser storage is never configuration authority. */
    @Query("""
            select m.departmentId from OrganizationMembershipEntity m
            join AccountEntity a on a.accountId=m.accountId and a.organizationId=m.organizationId
            join OrganizationMembershipRoleEntity r on r.membershipId=m.membershipId
            join DepartmentReferenceEntity d on d.departmentId=m.departmentId and d.organizationId=m.organizationId
            where m.organizationId=:organization and m.accountId=:account
              and m.active=true and a.active=true and d.active=true and r.roleCode='LD_MANAGER'
            """)
    Optional<UUID> managedDepartment(@Param("organization") UUID organization, @Param("account") UUID account);

    /** Shared helpers are available to every active Employee in their own organization. */
    @Query(value="""
            SELECT count(*)>0 FROM platform.account a
            JOIN platform.organization o ON o.organization_id=a.organization_id
            JOIN platform.organization_membership m ON m.account_id=a.account_id AND m.organization_id=o.organization_id
            JOIN platform.organization_membership_role r ON r.membership_id=m.membership_id
            WHERE a.account_id=:account AND o.organization_id=:organization AND a.active=true AND m.active=true
              AND r.role_code='EMPLOYEE'
            """,nativeQuery=true)
    boolean autoFillEmployee(@Param("organization") UUID organization,@Param("account") UUID account);

    /** Interactive Lotus demo only. The Brightpath completion worker retains its own eligibility rule. */
    @Query(value="""
            SELECT EXISTS (
                SELECT 1 FROM platform.account a
                JOIN platform.organization o ON o.organization_id=a.organization_id
                JOIN platform.organization_membership m ON m.account_id=a.account_id AND m.organization_id=o.organization_id
                JOIN platform.organization_membership_role r ON r.membership_id=m.membership_id
                JOIN platform.lotus_seed_release s ON s.organization_id=o.organization_id AND s.version=1 AND s.completed
                WHERE a.account_id=:account AND a.organization_id=:organization AND a.active AND m.active
                  AND a.account_id='7cd19901-96f6-3fe9-8c6c-869b15c55a00'
                  AND a.organization_id='5eed0000-0000-4000-8000-000000000001'
                  AND o.code='SEED-LOTUS' AND a.normalized_identifier='hanh.do@lotus-digital.example.com'
                  AND r.role_code='EMPLOYEE'
            )
            """,nativeQuery=true)
    boolean lotusDemoAutoFillEmployee(@Param("organization") UUID organization,@Param("account") UUID account);

    record ActorAccount(Boolean accountActive, UUID organizationId, Boolean membershipActive, UUID membershipId) {}

    record Listed(UUID membershipId, UUID accountId, String fullName, String email, Boolean active, UUID departmentId,
                  UUID jobPositionReferenceId, Long revision, String departmentName, String jobPositionName,
                  Boolean accountActive) {}

    @Query("""
            select new com.adaptlearngraph.repository.OrganizationMembershipJpaRepository$ActorAccount(a.active, a.organizationId,
                coalesce(m.active, false), m.membershipId)
            from AccountEntity a left join OrganizationMembershipEntity m on m.accountId = a.accountId
            where a.accountId = :account
            """)
    Optional<ActorAccount> actor(@Param("account") UUID accountId);

    @Query("""
            select new com.adaptlearngraph.repository.OrganizationMembershipJpaRepository$Listed(m.membershipId, m.accountId,
                coalesce(p.fullName, r.adminName), a.identifier, m.active, m.departmentId, m.jobPositionReferenceId, m.revision,
                d.name, o.name, a.active)
            from OrganizationMembershipEntity m join AccountEntity a on a.accountId = m.accountId
            left join OrganizationRegistrationEntity r on r.accountId = m.accountId
            left join WorkspaceAccountProfileEntity p on p.accountId = m.accountId
            left join DepartmentReferenceEntity d on d.departmentId = m.departmentId and d.organizationId = m.organizationId
            left join JobPositionDepartmentReferenceEntity o on o.jobPositionReferenceId = m.jobPositionReferenceId
                and o.organizationId = m.organizationId and o.departmentId = m.departmentId
            where m.organizationId = :organization order by a.identifier
            """)
    List<Listed> members(@Param("organization") UUID organizationId);

    /** Own placement only; does not grant employees access to the member directory. */
    @Query("""
            select o.name from OrganizationMembershipEntity m
            join AccountEntity a on a.accountId=m.accountId and a.organizationId=m.organizationId
            join JobPositionDepartmentReferenceEntity o on o.jobPositionReferenceId=m.jobPositionReferenceId
                and o.organizationId=m.organizationId and o.departmentId=m.departmentId
            where m.organizationId=:organization and m.accountId=:account and m.active=true and a.active=true
            """)
    Optional<String> ownJobPositionName(@Param("organization") UUID organizationId,@Param("account") UUID accountId);

    record Administrator(UUID organizationId, UUID accountId, String fullName, String email,
                         Boolean active, Boolean accountActive) {}

    @Query("""
            select new com.adaptlearngraph.repository.OrganizationMembershipJpaRepository$Administrator(
                m.organizationId, m.accountId, coalesce(p.fullName, r.adminName), a.identifier, m.active, a.active)
            from OrganizationMembershipEntity m join AccountEntity a on a.accountId = m.accountId
                and a.organizationId = m.organizationId
            join OrganizationMembershipRoleEntity role on role.membershipId = m.membershipId
            left join WorkspaceAccountProfileEntity p on p.accountId = m.accountId
            left join OrganizationRegistrationEntity r on r.accountId = m.accountId
            where m.organizationId in :organizations and role.roleCode = 'ORGANIZATION_ADMINISTRATOR'
            order by a.identifier, m.accountId
            """)
    List<Administrator> administrators(@Param("organizations") List<UUID> organizationIds);

    /** Active seats: active membership of an active account with any role except ORGANIZATION_ADMINISTRATOR. */
    @Query("""
            select count(distinct m) from OrganizationMembershipEntity m join AccountEntity a on a.accountId = m.accountId
            join OrganizationMembershipRoleEntity r on r.membershipId = m.membershipId
            where m.organizationId = :organization and m.active = true and a.active = true and r.roleCode != 'ORGANIZATION_ADMINISTRATOR'
            """)
    long usedSeats(@Param("organization") UUID organizationId);

    record UsedSeats(UUID organizationId, Long seats) {}

    /** Batched {@link #usedSeats(UUID)} for the platform directory; organizations without used seats are absent. */
    @Query("""
            select new com.adaptlearngraph.repository.OrganizationMembershipJpaRepository$UsedSeats(m.organizationId, count(distinct m))
            from OrganizationMembershipEntity m join AccountEntity a on a.accountId = m.accountId
            join OrganizationMembershipRoleEntity r on r.membershipId = m.membershipId
            where m.organizationId in :organizations and m.active = true and a.active = true and r.roleCode != 'ORGANIZATION_ADMINISTRATOR'
            group by m.organizationId
            """)
    List<UsedSeats> usedSeats(@Param("organizations") List<UUID> organizationIds);

    @Query("""
            select count(distinct a.accountId) from AccountEntity a join OrganizationMembershipEntity m on m.accountId = a.accountId
            join OrganizationMembershipRoleEntity r on r.membershipId = m.membershipId
            where m.organizationId = :organization and a.active = true and m.active = true and r.roleCode != 'ORGANIZATION_ADMINISTRATOR'
            """)
    long distinctEmployeeAccounts(@Param("organization") UUID organizationId);

    @Query("""
            select count(m) from OrganizationMembershipEntity m join AccountEntity a on a.accountId = m.accountId
            join OrganizationMembershipRoleEntity r on r.membershipId = m.membershipId
            where m.organizationId = :organization and m.active = true and a.active = true
              and r.roleCode = 'ORGANIZATION_ADMINISTRATOR'
            """)
    long activeAdministrators(@Param("organization") UUID organizationId);

    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Transactional(TransactionManagers.JPA)
    @Query("""
            update OrganizationMembershipEntity m set m.departmentId = :department, m.jobPositionReferenceId = :jobPosition
            where m.membershipId = :member and m.organizationId = :organization
            """)
    int assignReferences(@Param("organization") UUID organizationId, @Param("member") UUID membershipId,
            @Param("department") UUID departmentId, @Param("jobPosition") UUID jobPositionReferenceId);

    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Transactional(TransactionManagers.JPA)
    @Query("""
            update OrganizationMembershipEntity m set m.active = :active, m.revision = m.revision + 1, m.updatedAt = :now
            where m.membershipId = :member and m.organizationId = :organization
            """)
    int changeActive(@Param("organization") UUID organizationId, @Param("member") UUID membershipId,
            @Param("active") boolean active, @Param("now") Instant now);

    record Staff(UUID accountId, String name) {}

    /** Active staff of one organization with the given role, ordered by display name as before. */
    @Query("""
            select new com.adaptlearngraph.repository.OrganizationMembershipJpaRepository$Staff(a.accountId,
                coalesce(p.fullName, a.identifier))
            from AccountEntity a join OrganizationMembershipEntity m on m.accountId = a.accountId
            join OrganizationMembershipRoleEntity r on r.membershipId = m.membershipId
            left join WorkspaceAccountProfileEntity p on p.accountId = a.accountId
            where a.organizationId = :organization and m.organizationId = :organization and a.active = true and m.active = true
              and r.roleCode = :role
            order by coalesce(p.fullName, a.identifier), a.accountId
            """)
    List<Staff> staff(@Param("organization") UUID organizationId, @Param("role") String roleCode);
}
