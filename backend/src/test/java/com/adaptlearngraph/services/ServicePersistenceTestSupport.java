package com.adaptlearngraph.services;

import static org.assertj.core.api.Assertions.*;
import static org.mockito.Mockito.*;
import com.adaptlearngraph.entities.domain.*;
import com.adaptlearngraph.entities.domain.RuleAssessment.*;
import com.adaptlearngraph.repository.*;
import com.adaptlearngraph.repository.InitialPathwayPorts.Actor;
import com.adaptlearngraph.repository.InitialPathwayPorts.Role;
import jakarta.persistence.EntityManager;
import java.time.*;
import java.util.*;
import java.util.stream.*;
import org.junit.jupiter.api.*;
import org.springframework.transaction.support.TransactionTemplate;

/** The reviewed matrices, with disposable PostgreSQL and controlled catalog/storage ports. */
abstract class ServicePersistenceTestSupport {
    @BeforeAll static void start(){ScopedAssessmentPolicyPersistenceTest.start();}
    @AfterAll static void stop(){ScopedAssessmentPolicyPersistenceTest.stop();}
    static Stream<DynamicTest> cases(int unit,int count,org.junit.jupiter.api.function.ThrowingConsumer<Integer> work){
        return IntStream.range(0,count).mapToObj(i->DynamicTest.dynamicTest(ServiceUnitTestSupport.id(unit,i),()->work.accept(i)));
    }
    static RuleAssessmentAttemptPersistenceTest attempt() throws Exception {var f=new RuleAssessmentAttemptPersistenceTest();f.setup();return f;}
    static RequirementPathwayPersistenceTest pathway() throws Exception {var f=new RequirementPathwayPersistenceTest();f.setup();return f;}
    static CertificateEvidencePersistenceTest certificate() throws Exception {var f=new CertificateEvidencePersistenceTest();f.setup();return f;}
    static void configure(RuleAssessmentAttemptPersistenceTest a,int count,int seconds,int wait,int max) {
        var f=a.f;when(f.bank.availableCount(any(),anyString(),anyString(),anyString())).thenReturn(count);
        var active=f.service.read(Purpose.BASELINE,f.baseline.key(),0,20);
        var draft=f.service.create(Purpose.BASELINE,f.baseline.key(),new ScopedAssessmentPolicyService.Create(UUID.randomUUID(),active.activationRevision()));
        var config=new Policy(null,wait,max,List.of(new GroupRule("S-A",KnowledgeLevel.FOUNDATION,count,Math.min(2,count),false,false)),new BaselineTiming(seconds));
        var saved=f.service.save(Purpose.BASELINE,f.baseline.key(),new ScopedAssessmentPolicyService.Save(UUID.randomUUID(),draft.draft().id(),draft.draft().revision(),f.baseline.catalogHash(),config));
        f.publish(f.baseline,saved);
    }
    static void addQuestions(RuleAssessmentAttemptPersistenceTest a,int count){
        var sql=ScopedAssessmentPolicyPersistenceTest.sql;UUID bank=sql.queryForObject("SELECT question_bank_id FROM platform.question_bank_scope WHERE organization_id=?",UUID.class,a.f.org);
        for(int n=0;n<count;n++){UUID item=UUID.randomUUID();
            sql.update("INSERT INTO platform.item_version(item_version_id,item_id,version,question_bank_id,prompt,response_schema,protected_key,publication_state,content_hash,micro_skill_id,micro_skill_name_snapshot,difficulty) VALUES (?,?,1,?,'Document question','{\"options\":[{\"id\":\"A\",\"text\":\"Correct\"},{\"id\":\"B\",\"text\":\"Wrong\"}]}'::jsonb,'{\"correctOptionId\":\"A\"}'::jsonb,'PUBLISHED',?,'S-A','Skill A','EASY')",item,item,bank,"c".repeat(64));
            sql.update("INSERT INTO platform.assessment_item_knowledge_mapping(item_version_id,organization_id,question_bank_id,skill_id,knowledge_level,outcome_code,mandatory,mapping_version,mapping_hash) VALUES (?,?,?,'S-A','FOUNDATION','OUT-1',false,1,?)",item,a.f.org,bank,"d".repeat(64));
            sql.update("INSERT INTO platform.assessment_item_skill_scope(item_version_id,skill_version,source) VALUES (?,'v1','PUBLICATION')",item);
        }
    }
    static RuleAssessmentAttemptService withClock(RuleAssessmentAttemptPersistenceTest a,Instant now){
        var db=ScopedAssessmentPolicyPersistenceTest.db;var repo=mock(RuleAssessmentAttemptJpaRepository.class,org.mockito.AdditionalAnswers.delegatesTo(db.bean(RuleAssessmentAttemptJpaRepository.class)));doReturn(now).when(repo).clock();
        return new RuleAssessmentAttemptService(()->a.current,a.selections,a.contexts,repo,db.bean(AssessmentRulePolicyJpaRepository.class),db.bean(ScopedAssessmentPolicyJpaRepository.class),a.f.catalog,db.bean(AssessmentItemKnowledgeMappingJpaRepository.class),db.bean(OutboxEventJpaRepository.class),db.bean(ProcessingJobJpaRepository.class),new PostgresAdvisoryLocks(db.bean(EntityManager.class)),new TransactionTemplate(db.transactionManager()),a.f.json,1000,db.bean(AuditEventJpaRepository.class));
    }
    static int count(String table,String column,Object value){return ScopedAssessmentPolicyPersistenceTest.sql.queryForObject("SELECT count(*) FROM platform."+table+" WHERE "+column+"=?",Integer.class,value);}
    static void noAchievements(RuleAssessmentAttemptPersistenceTest a){assertThat(count("skill_knowledge_evidence","organization_id",a.f.org)).isZero();}



}
