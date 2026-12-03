package com.adaptlearngraph.services;

import static org.assertj.core.api.Assertions.*;
import static org.mockito.Mockito.*;
import com.adaptlearngraph.entities.domain.*;
import com.adaptlearngraph.entities.domain.AssessmentPolicyScope.*;
import com.adaptlearngraph.entities.domain.RuleAssessment.*;
import com.adaptlearngraph.repository.*;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.time.Instant;
import java.util.*;
import java.util.stream.*;
import org.junit.jupiter.api.*;

/** Executable cases for the reviewed Report5 matrices; no production fixtures or application DB. */
abstract class ServiceUnitTestSupport {
    record CountCase(int total,int bankB,boolean accepted) {}

    static GroupSpec groupSpec(String skill){return new GroupSpec(new ConfigurationRequirement(skill,KnowledgeLevel.FOUNDATION,List.of()),skill,"v1",SkillProvisionMode.MODULE_ONLY,List.of());}


    static RoleBaselineFlow.Role timingRole(){var levels=List.of(new RoleBaselineFlow.Level("target","T","Senior",1,"","ALL",List.of(),"12 months"),new RoleBaselineFlow.Level("assigned","A","Junior",2,"","ALL",List.of(),"6 months"));
        return new RoleBaselineFlow.Role("role","ROLE","Role","scope","job","Job","v1","hash",levels);}

    static Requirement req(){return new Requirement("skill",KnowledgeLevel.FOUNDATION,List.of());}
    static Candidate question(boolean mandatory){return new Candidate(UUID.randomUUID(),req(),"OUT",mandatory,"Question",List.of(new Option("A","Correct"),new Option("B","Wrong")),"A","content","mapping");}





    static class RiasecFixture {
        final RiasecStore store=mock(RiasecStore.class);
        final RiasecStore.Owner owner=new RiasecStore.Owner(UUID.randomUUID(),UUID.randomUUID());
        final UUID draft=UUID.randomUUID(),editor=UUID.randomUUID();
        final RiasecService service;
        RiasecFixture(Map<String,Integer> answers){
            when(store.transaction(any())).thenAnswer(i->((java.util.function.Supplier<?>)i.getArgument(0)).get());
            var workspace=new RiasecStore.Workspace(draft,answers,4,editor);
            when(store.lock(owner)).thenReturn(workspace);when(store.read(owner)).thenReturn(workspace);when(store.results(owner)).thenReturn(List.of());
            service=new RiasecService(()->new RoleBaselineFlow.Actor(owner.organizationId(),owner.accountId()),store,mock(RiasecCatalog.class));
        }
        RiasecService.Edit edit(long revision,Map<String,Integer> answers){return new RiasecService.Edit(editor,draft,revision,answers);}
        RiasecStore.Result result(UUID id,String status){return new RiasecStore.Result(id,Map.of(),Instant.EPOCH,null,status,null,null,RiasecRules.INSTRUMENT,RiasecRules.SCORING);}
    }



    static com.adaptlearngraph.entities.domain.RequirementPathway.Requirement pathwayNeed(String skill,String version){return new com.adaptlearngraph.entities.domain.RequirementPathway.Requirement(skill,skill,KnowledgeLevel.FOUNDATION,version,List.of("OUT"),com.adaptlearngraph.entities.domain.RequirementPathway.Provision.MODULE_ONLY);}
    static com.adaptlearngraph.entities.domain.RequirementPathway.Option module(){return new com.adaptlearngraph.entities.domain.RequirementPathway.Option("module",1,"content","Module",List.of("OUT"),"v1");}


    static String id(int unit,int scenario){return "UT-WF05-%02d/UTCID%02d".formatted(unit,scenario+1);}
}
