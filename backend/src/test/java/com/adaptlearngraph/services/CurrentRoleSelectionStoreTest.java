package com.adaptlearngraph.services;
import static org.assertj.core.api.Assertions.*;
import java.util.*;
import java.util.stream.*;
import org.junit.jupiter.api.*;
@Tag("bm04-wf05")
@Tag("report5")
class CurrentRoleSelectionStoreTest extends ServicePersistenceTestSupport {
    @TestFactory Stream<DynamicTest> ut06Lifecycle(){return IntStream.range(3,5).mapToObj(i->DynamicTest.dynamicTest(ServiceUnitTestSupport.id(6,i),()->{
        var p=pathway();var a=p.a;UUID old=a.selection.selectionId(),evidence=UUID.randomUUID();var sql=ScopedAssessmentPolicyPersistenceTest.sql;
        sql.update("INSERT INTO platform.skill_knowledge_evidence(id,organization_id,learner_id,skill_id,knowledge_level,requirement_snapshot,source_kind,source_id,source_version,achieved_at) VALUES (?,?,?,'History Skill','FOUNDATION','{\"skillVersion\":\"v1\"}'::jsonb,'CERTIFICATE',?,1,clock_timestamp())",evidence,a.f.org,a.f.actor,UUID.randomUUID());
        String retained=sql.queryForObject("SELECT row_to_json(e)::text FROM platform.skill_knowledge_evidence e WHERE id=?",String.class,evidence);
        if(i==4){p.confirm();assertThatThrownBy(()->a.flow.choose("R2","L2",old,UUID.randomUUID().toString())).hasMessage("TARGET_ROLE_LEVEL_LOCKED");assertThat(a.selections.current(a.current).orElseThrow().selectionId()).isEqualTo(old);}
        else {var changed=a.flow.choose("R2","L2",old,UUID.randomUUID().toString());assertThat(changed.selectionId()).isNotEqualTo(old);
            assertThat(ScopedAssessmentPolicyPersistenceTest.sql.queryForObject("SELECT ended_at IS NOT NULL FROM platform.employee_role_selection WHERE selection_id=?",Boolean.class,old)).isTrue();
            assertThat(a.selections.current(a.current).orElseThrow().selectionId()).isEqualTo(changed.selectionId());}
        assertThat(count("employee_role_selection","organization_id",a.f.org)).isEqualTo(i==3?2:1);
        assertThat(count("rule_assessment_attempt","organization_id",a.f.org)).isEqualTo(1);assertThat(sql.queryForObject("SELECT row_to_json(e)::text FROM platform.skill_knowledge_evidence e WHERE id=?",String.class,evidence)).isEqualTo(retained);
    }));}
}
