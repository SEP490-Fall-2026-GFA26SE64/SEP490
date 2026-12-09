package com.adaptlearngraph.repository;

import com.adaptlearngraph.entities.ItemVersionEntity;
import com.adaptlearngraph.repository.TechnicalVersionSeedJpaRepository;
import java.util.Collection;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.Repository;
import org.springframework.data.repository.query.Param;

/** Bank/item inventory used by current development seed runners. No IRT provisioning. */
public interface TechnicalVersionSeedJpaRepository extends Repository<ItemVersionEntity, UUID> {
    record ItemPin(UUID itemVersionId, String contentHash) {}

    @Query("select case when count(b) > 0 then true else false end from QuestionBankEntity b where b.questionBankId in :banks")
    boolean anyQuestionBank(@Param("banks") Collection<UUID> bankIds);

    @Query("""
            select case when count(b) > 0 then true else false end from QuestionBankEntity b, AccountEntity a
            where a.accountId = b.createdBy and b.questionBankId = :bank and a.organizationId = :org
            """)
    boolean bankOwnedBy(@Param("bank") UUID bankId, @Param("org") UUID organizationId);

    @Query("""
            select new TechnicalVersionSeedJpaRepository$ItemPin(v.itemVersionId, v.contentHash)
            from ItemVersionEntity v where v.questionBankId = :bank
            """)
    List<ItemPin> itemPins(@Param("bank") UUID bankId);

    @Query("select v.itemVersionId from ItemVersionEntity v where v.questionBankId = :bank")
    List<UUID> itemVersionIds(@Param("bank") UUID bankId);
}
