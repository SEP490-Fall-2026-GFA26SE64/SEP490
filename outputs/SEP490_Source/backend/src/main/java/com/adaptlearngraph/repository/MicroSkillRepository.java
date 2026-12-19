package com.adaptlearngraph.repository;

import com.adaptlearngraph.entities.domain.MicroSkill;
import com.adaptlearngraph.entities.domain.MicroSkillId;
import com.adaptlearngraph.entities.domain.SkillStatus;
import java.util.List;
import java.util.Optional;

public interface MicroSkillRepository {
    boolean existsByOrganizationIdAndCode(String organizationId, String code);

    default boolean existsByOrganizationIdAndCodeAndIdNot(String organizationId, String code, String id) {
        return findByCode(organizationId, code)
                .map(existing -> !existing.getId().toString().equals(id))
                .orElse(false);
    }

    MicroSkill save(MicroSkill microSkill);

    Optional<MicroSkill> findById(String organizationId, MicroSkillId id);

    Optional<MicroSkill> findByCode(String organizationId, String code);

    List<MicroSkill> findAll(String organizationId);

    List<MicroSkill> search(String organizationId, String query, SkillStatus status);

    void delete(String organizationId, MicroSkillId id);

    int countDependencies(String organizationId, MicroSkillId id);

    default List<String> describeDependencies(String organizationId, MicroSkillId id) {
        int total = countDependencies(organizationId, id);
        return total > 0 ? List.of(total + " active reference(s)") : List.of();
    }
}
