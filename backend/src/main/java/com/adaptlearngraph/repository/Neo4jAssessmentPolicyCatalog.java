package com.adaptlearngraph.repository;

import com.adaptlearngraph.entities.domain.AssessmentPolicyScope;
import com.adaptlearngraph.entities.domain.AssessmentPolicyScope.*;
import com.adaptlearngraph.entities.domain.RuleAssessment.Purpose;
import com.adaptlearngraph.entities.domain.KnowledgeLevel;
import com.adaptlearngraph.entities.domain.SkillProvisionMode;
import com.adaptlearngraph.exception.AssessmentFailure;
import com.adaptlearngraph.services.RoleBaselineFlow;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.*;
import org.neo4j.driver.Value;

/** Reads the owner's canonical ontology. Discovery never creates or repairs Role/Level nodes. */
public final class Neo4jAssessmentPolicyCatalog implements AssessmentPolicyCatalog {
    private final Neo4jCypher graph;private final ObjectMapper json;
    private final Map<String,com.fasterxml.jackson.databind.JsonNode> legacySkills;
    private final OrganizationMembershipJpaRepository memberships;
    public Neo4jAssessmentPolicyCatalog(Neo4jCypher graph,ObjectMapper json){this(graph,json,null);}
    public Neo4jAssessmentPolicyCatalog(Neo4jCypher graph,ObjectMapper json,OrganizationMembershipJpaRepository memberships){this.graph=graph;this.json=json;this.memberships=memberships;this.legacySkills=legacySkills(json);}
    private Discovery managedBaseline(UUID organization,UUID account) {
        var department=memberships==null?Optional.<UUID>empty():memberships.managedDepartment(organization,account);
        if(department.isEmpty())return new Discovery(List.of(),List.of());
        var owners=graph.read(5,tx->{
            var rows=tx.records("""
                    MATCH (d:Department {organizationId:$org,id:$department})-[assignment:HAS_JOB_POSITION]->(j:JobPosition {organizationId:$org})-[membership:HAS_ROLE]->(r:TargetRole {organizationId:$org})
                    WHERE coalesce(d.status,'ACTIVE')='ACTIVE' AND j.status='ACTIVE'
                      AND coalesce(assignment.status,'ACTIVE')='ACTIVE' AND coalesce(membership.status,'ACTIVE')='ACTIVE'
                      AND (assignment.organizationId IS NULL OR assignment.organizationId=$org)
                      AND (membership.organizationId IS NULL OR membership.organizationId=$org)
                      AND NOT r.status IN ['ARCHIVED','DELETED','INACTIVE','SUPERSEDED']
                    RETURN DISTINCT r.id AS id LIMIT 10001
                    """,Map.of("org",organization.toString(),"department",department.get().toString()));
            if(rows.size()>10000)throw capacity();
            return rows.stream().map(row->row.get("id").asString()).collect(java.util.stream.Collectors.toSet());
        });
        if(owners.isEmpty())return new Discovery(List.of(),List.of());
        var discovery=discover(organization,Purpose.BASELINE);
        return new Discovery(discovery.scopes().stream().filter(scope->owners.contains(scope.ownerId())).toList(),
                discovery.issues().stream().filter(issue->owners.contains(issue.ownerId())).toList());
    }
    private record Skill(String id,String name,String version,SkillProvisionMode mode,boolean invalidMode,
                         List<String> modules,List<String> certificates,Map<KnowledgeLevel,List<String>> outcomes,boolean approved) {}
    private record Edge(String skill,KnowledgeLevel level,String prerequisite,KnowledgeLevel prerequisiteLevel) {}
    private record Need(String skill,String level) {}
    private record RoleLevel(String id,String name,String level,String levelName,int rank,String version,String status,List<Need> needs,Set<String> problems) {}
    @Override public List<Scope> scopes(UUID organization,Purpose purpose){return discover(organization,purpose).scopes();}
    @Override public Discovery discoverForEditor(UUID organization,Purpose purpose,UUID expert) {
        if(purpose==Purpose.BASELINE)return managedBaseline(organization,expert);
        var owners=roleSkills(organization,expert).values().stream().flatMap(Set::stream).collect(java.util.stream.Collectors.toSet());
        if(owners.size()>10000)throw capacity();
        if(owners.isEmpty())return new Discovery(List.of(),List.of());
        var discovery=discover(organization,purpose);
        return new Discovery(discovery.scopes().stream().filter(scope->owners.contains(scope.ownerId())).toList(),
                discovery.issues().stream().filter(issue->owners.contains(issue.ownerId())).toList());
    }
    @Override public Map<String,Set<String>> roleSkills(UUID organization,UUID expert) {
        var params=new HashMap<String,Object>();params.put("org",organization.toString());params.put("expert",expert==null?null:expert.toString());
        return graph.read(5,tx->{
            var rows=tx.records("""
                    MATCH (r:TargetRole {organizationId:$org})-[h:HAS_LEVEL]->(l:Level)
                    MATCH (l)-[q:REQUIRES_SKILL|HAS_COMPETENCY]->(target)
                    OPTIONAL MATCH (target)-[membership:HAS_SKILL]->(member:MicroSkill {organizationId:$org})
                    WHERE membership.status='ACTIVE' AND (membership.organizationId IS NULL OR membership.organizationId=$org)
                    WITH r,h,l,q,coalesce(member,target) AS s
                    WHERE ($expert IS NULL OR r.assignedExpertId=$expert) AND NOT r.status IN ['ARCHIVED','DELETED','INACTIVE','SUPERSEDED'] AND h.status='ACTIVE' AND l.status='ACTIVE'
                      AND (h.organizationId IS NULL OR h.organizationId=$org)
                      AND (l.organizationId IS NULL OR l.organizationId=$org)
                      AND q.status='ACTIVE' AND (q.organizationId IS NULL OR q.organizationId=$org)
                      AND s:MicroSkill AND s.organizationId=$org AND s.status='ACTIVE'
                    RETURN DISTINCT r.id AS role,s.id AS id ORDER BY role,id LIMIT 50001
                    """,params);
            if(rows.size()>50000)throw capacity();
            var result=new TreeMap<String,Set<String>>();
            for(var row:rows)result.computeIfAbsent(row.get("role").asString(),id->new TreeSet<>()).add(row.get("id").asString());
            var frozen=new TreeMap<String,Set<String>>();result.forEach((role,skills)->frozen.put(role,Set.copyOf(skills)));
            return Collections.unmodifiableMap(frozen);
        });
    }
    private record Snapshot(List<org.neo4j.driver.Record> skills,List<org.neo4j.driver.Record> missing,
                            List<org.neo4j.driver.Record> roles,List<org.neo4j.driver.Record> prerequisites) {}
    /** Keep the coherent bounded database read separate from CPU-only scope construction/hashing. */
    private Snapshot snapshot(UUID organization,Purpose purpose) {
        return graph.read(5,tx->{
            var params=Map.<String,Object>of("org",organization.toString());
            var skills=tx.records("MATCH (s:MicroSkill {organizationId:$org}) WHERE s.status='ACTIVE' RETURN s{.id,.name,.version,.provisionMode,.moduleOnlyKnowledgeLevels,.certificateOnlyKnowledgeLevels,.reviewStatus} AS skill ORDER BY s.id LIMIT 10001",params);
            if(skills.size()>10000)throw capacity();
            if(purpose==Purpose.BASELINE) {
                var missing=tx.records("""
                        MATCH (r:TargetRole {organizationId:$org})
                        WHERE NOT r.status IN ['ARCHIVED','DELETED','INACTIVE','SUPERSEDED']
                        UNWIND coalesce(r.levels,[]) AS token
                        WITH r,token
                        WHERE NOT EXISTS {
                            MATCH (r)-[h:HAS_LEVEL]->(l:Level)
                            WHERE h.status='ACTIVE' AND l.status='ACTIVE'
                              AND (h.organizationId IS NULL OR h.organizationId=$org)
                              AND (l.organizationId IS NULL OR l.organizationId=$org)
                              AND (l.id=token OR l.name=token OR l.code=token)
                        }
                        RETURN r.id AS id,r.name AS name,token AS level LIMIT 10001
                        """,params);
                if(missing.size()>10000)throw capacity();
                var roles=tx.records("""
                        MATCH (r:TargetRole {organizationId:$org})-[h:HAS_LEVEL]->(l:Level)
                        WHERE NOT r.status IN ['ARCHIVED','DELETED','INACTIVE','SUPERSEDED']
                          AND h.status='ACTIVE' AND l.status='ACTIVE'
                          AND (l.organizationId IS NULL OR l.organizationId=$org)
                          AND (h.organizationId IS NULL OR h.organizationId=$org)
                        OPTIONAL MATCH (l)-[q:REQUIRES_SKILL]->(s:MicroSkill {organizationId:$org})
                        WHERE q.status='ACTIVE' AND (q.organizationId IS NULL OR q.organizationId=$org)
                        RETURN r{.id,.name,.version,.status} AS role,l.id AS levelId,l.name AS levelName,coalesce(l.rank,0) AS rank,
                            s.id AS skillId,q{.requiredKnowledgeLevels} AS requirement LIMIT 50001
                        """,params);
                if(roles.size()>50000)throw capacity();
                return new Snapshot(skills,missing,roles,List.of());
            }
            var edges=tx.records("""
                        MATCH (s:MicroSkill {organizationId:$org})-[p:HAS_SKILL_PREREQUISITE]->(b:MicroSkill {organizationId:$org})
                        WHERE s.status='ACTIVE' AND p.status='ACTIVE' AND (p.organizationId IS NULL OR p.organizationId=$org)
                        RETURN s.id AS skill,p.dependentKnowledgeLevel AS level,b.id AS prerequisite,p.prerequisiteKnowledgeLevel AS prerequisiteLevel LIMIT 50001
                        """,params);
            if(edges.size()>50000)throw capacity();
            return new Snapshot(skills,List.of(),List.of(),edges);
        });
    }
    @Override public Discovery discover(UUID organization,Purpose purpose) {
        var snapshot=snapshot(organization,purpose);
        var skills=new TreeMap<String,Skill>();
        for(var row:snapshot.skills()) {
            var s=row.get("skill");var outcomes=new EnumMap<KnowledgeLevel,List<String>>(KnowledgeLevel.class);
            outcomes.put(KnowledgeLevel.FOUNDATION,List.of());
            outcomes.put(KnowledgeLevel.INTERMEDIATE,List.of());
            outcomes.put(KnowledgeLevel.ADVANCED,List.of());
            SkillProvisionMode mode=null;boolean invalidMode=false;
            if(!s.get("provisionMode").isNull())try{mode=SkillProvisionMode.valueOf(s.get("provisionMode").asString());}
            catch(IllegalArgumentException invalid){invalidMode=true;}
            var skill=new Skill(text(s,"id"),text(s,"name"),s.get("version").asString(""),mode,invalidMode,
                    list(s,"moduleOnlyKnowledgeLevels"),list(s,"certificateOnlyKnowledgeLevels"),outcomes,
                    "APPROVED".equals(s.get("reviewStatus").asString("")));
            if(skills.putIfAbsent(skill.id(),skill)!=null)throw new AssessmentFailure(503,"AMBIGUOUS_CATALOG_IDENTITY");
        }
        var result=new ArrayList<Scope>();var issues=new ArrayList<Issue>();
        if(purpose==Purpose.BASELINE) {
            var missing=snapshot.missing();
            for(var row:missing)issues.add(new Issue(row.get("id").asString(),row.get("name").asString(),
                    row.get("level").asString(),"CATALOG_MEMBER_LEVEL_IDENTITY_REQUIRED"));
            var roles=snapshot.roles();
            var levels=new LinkedHashMap<String,RoleLevel>();
            for(var row:roles) {
                var r=row.get("role");String id=text(r,"id"),level=row.get("levelId").asString();
                var key=AssessmentPolicyScope.key(purpose,id,level);
                var entry=levels.computeIfAbsent(key,k->new RoleLevel(id,text(r,"name"),level,row.get("levelName").asString(),
                        row.get("rank").asInt(),r.get("version").asString(""),r.get("status").asString(""),new ArrayList<>(),new TreeSet<>()));
                if(!row.get("skillId").isNull()) {
                    var required=list(row.get("requirement"),"requiredKnowledgeLevels");
                    if(required.isEmpty())entry.problems().add("EXACT_KNOWLEDGE_CONFIGURATION_REQUIRED");
                    else for(String knowledge:required) {
                        try{KnowledgeLevel.valueOf(knowledge);entry.needs().add(new Need(row.get("skillId").asString(),knowledge));}
                        catch(IllegalArgumentException invalid){entry.problems().add("INVALID_KNOWLEDGE_CONFIGURATION");}
                    }
                }
            }
            for(var role:levels.values()) {
                var groups=new LinkedHashMap<String,GroupSpec>();var problems=new TreeSet<>(role.problems());
                if(role.version().isBlank())problems.add("EXACT_KNOWLEDGE_CONFIGURATION_REQUIRED");
                for(var need:role.needs()) {
                    var skill=skills.get(need.skill());
                    if(skill==null){problems.add("OWNED_SKILL_CONFIGURATION_REQUIRED");continue;}
                    var knowledge=KnowledgeLevel.valueOf(need.level());
                    for(var candidate:KnowledgeLevel.values())if(candidate.ordinal()<=knowledge.ordinal())add(skill,candidate,groups);
                }
                // Publication workflow metadata does not alter this exact requirement configuration.
                result.add(scope(purpose,role.id(),role.name(),role.level(),role.levelName(),role.rank(),"ROLE_REQUIREMENTS_V2",groups,problems));
            }
        } else {
            var edges=snapshot.prerequisites();
            var prerequisites=new HashMap<String,List<Edge>>();
            var skillPrerequisites=new HashMap<String,List<String>>();
            var invalidPrerequisites=new HashSet<String>();
            for(var row:edges) {
                String source=row.get("skill").asString();
                if(row.get("level").isNull() && row.get("prerequisiteLevel").isNull()) {
                    skillPrerequisites.computeIfAbsent(source,k->new ArrayList<>()).add(row.get("prerequisite").asString());
                    continue;
                }
                Edge edge;
                try {
                    edge=new Edge(source,KnowledgeLevel.valueOf(row.get("level").asString("")),row.get("prerequisite").asString(),KnowledgeLevel.valueOf(row.get("prerequisiteLevel").asString("")));
                }catch(RuntimeException malformed) {
                    // Unknown endpoints affect every level of this source Skill and
                    // all transitive consumers. Never infer levels from legacy scores.
                    invalidPrerequisites.add(source);continue;
                }
                prerequisites.computeIfAbsent(edge.skill()+"\n"+edge.level(),k->new ArrayList<>()).add(edge);
            }
            // Resolve current common-mode and explicit historical per-level mappings alike.
            for(var skill:skills.values())for(var level:KnowledgeLevel.values()) {
                String knowledge=level.name();var groups=new LinkedHashMap<String,GroupSpec>();var problems=new TreeSet<String>();
                expand(skill.id(),level,skills,prerequisites,skillPrerequisites,invalidPrerequisites,groups,new HashSet<>(),new HashSet<>(),problems,true);
                // MAIN's configured lower levels are knowledge scopes, never graph self-edges.
                for(var lower:KnowledgeLevel.values())if(lower.ordinal()<level.ordinal())add(skill,lower,groups);
                result.add(scope(purpose,skill.id(),skill.name(),knowledge,knowledge,level.ordinal(),skill.version(),groups,problems));
                if(result.size()>10000)throw capacity();
            }
        }
        if(purpose==Purpose.BASELINE) {
            var byRole=new TreeMap<String,List<Scope>>();
            for(var scope:List.copyOf(result))byRole.computeIfAbsent(scope.ownerId(),ignored->new ArrayList<>()).add(scope);
            for(var entry:byRole.entrySet()) {
                var members=entry.getValue().stream().sorted(Comparator.comparingInt(Scope::rank).thenComparing(Scope::levelId)).toList();
                var first=members.getFirst();var union=new TreeMap<String,GroupSpec>();var problems=new TreeSet<String>();
                var memberLevels=new ArrayList<com.adaptlearngraph.entities.domain.AssessmentPolicyScope.MemberLevel>();
                for(var member:members) {
                    member.groups().forEach(group->union.put(group.requirement().key(),group));
                    problems.addAll(member.readinessIssues());
                    memberLevels.add(new com.adaptlearngraph.entities.domain.AssessmentPolicyScope.MemberLevel(member.levelId(),member.levelName(),member.rank(),member.groups(),member.readinessIssues()));
                }
                issues.stream().filter(issue->issue.ownerId().equals(entry.getKey())).forEach(issue->problems.add(issue.code()));
                String fingerprint;
                try{fingerprint=RoleBaselineFlow.hash(json.writeValueAsString(List.of("SHARED_ROLE_BASELINE",first.ownerId(),members.stream().map(Scope::catalogHash).toList(),problems)));}
                catch(Exception invalid){throw new AssessmentFailure(503,"CATALOG_SNAPSHOT_INVALID");}
                result.add(new Scope(AssessmentPolicyScope.roleKey(first.ownerId()),purpose,first.ownerId(),first.ownerName(),"ALL_ROLE_LEVELS","All Role levels","ALL_ROLE_LEVELS",0,
                        fingerprint,List.copyOf(union.values()),problems.isEmpty(),List.copyOf(problems),null,memberLevels));
            }
        }
        if(result.size()>10000 || result.stream().map(Scope::key).distinct().count()!=result.size())throw capacity();
        return new Discovery(result,issues);
    }
    private void expand(String id,KnowledgeLevel level,Map<String,Skill> skills,Map<String,List<Edge>> edges,Map<String,List<String>> skillEdges,Set<String> invalidPrerequisites,
                        Map<String,GroupSpec> groups,Set<String> visiting,Set<String> visited,Set<String> problems,boolean includeSkillEdges) {
        String key=id+"\n"+level;
        if(!visiting.add(key)){problems.add("PREREQUISITE_CYCLE");return;}
        if(visited.contains(key)){visiting.remove(key);return;}
        if(visiting.size()>100 || groups.size()>1000)throw new AssessmentFailure(422,"GROUP_CAPACITY_EXCEEDED");
        var skill=skills.get(id);
        if(invalidPrerequisites.contains(id))problems.add("PREREQUISITE_LEVELS_NOT_CONFIGURED");
        if(skill==null)problems.add("OWNED_SKILL_CONFIGURATION_REQUIRED");else add(skill,level,groups);
        for(var edge:edges.getOrDefault(key,List.of()))
            expand(edge.prerequisite(),KnowledgeLevel.ADVANCED,skills,edges,skillEdges,invalidPrerequisites,groups,visiting,visited,problems,true);
        if(includeSkillEdges)for(var targetId:skillEdges.getOrDefault(id,List.of())) {
            KnowledgeLevel targetLevel=KnowledgeLevel.ADVANCED;
            expand(targetId,targetLevel,skills,edges,skillEdges,invalidPrerequisites,groups,visiting,visited,problems,true);
        }
        visiting.remove(key);visited.add(key);
    }
    private SkillProvisionMode provision(Skill skill,KnowledgeLevel level) {
        boolean module=skill.mode()==SkillProvisionMode.MODULE_ONLY || skill.modules().contains(level.name());
        boolean certificate=skill.mode()==SkillProvisionMode.CERTIFICATE_ONLY || skill.certificates().contains(level.name());
        if(skill.invalidMode() || module==certificate)return null;
        return module?SkillProvisionMode.MODULE_ONLY:SkillProvisionMode.CERTIFICATE_ONLY;
    }
    private void add(Skill skill,KnowledgeLevel level,Map<String,GroupSpec> groups) {
        var problems=new TreeSet<String>();var mode=provision(skill,level);
        if((skill.mode()==SkillProvisionMode.MODULE_ONLY || skill.modules().contains(level.name()))
                && (skill.mode()==SkillProvisionMode.CERTIFICATE_ONLY || skill.certificates().contains(level.name())))problems.add("CONFLICTING_PROVISION_MODES");
        if(skill.invalidMode())problems.add("INVALID_PROVISION_CONFIGURATION");
        if(!skill.approved())problems.add("CATALOG_REVIEW_REQUIRED");
        if(skill.version().isBlank())problems.add("EXACT_KNOWLEDGE_CONFIGURATION_REQUIRED");
        var outcomes=skill.outcomes().get(level);
        var need=new ConfigurationRequirement(skill.id(),level,outcomes);
        groups.put(need.key(),new GroupSpec(need,skill.name(),skill.version().isBlank()?null:skill.version(),mode,List.copyOf(problems)));
    }
    private Scope scope(Purpose purpose,String id,String name,String level,String levelName,int rank,String version,
                        Map<String,GroupSpec> groups,Set<String> problems) {
        var ordered=groups.values().stream().sorted(Comparator.comparing(g->g.requirement().key())).toList();
        var allProblems=new TreeSet<>(problems);
        if(ordered.isEmpty())allProblems.add("EXACT_KNOWLEDGE_CONFIGURATION_REQUIRED");
        ordered.forEach(group->allProblems.addAll(group.readinessIssues()));
        String hash;
        try{hash=RoleBaselineFlow.hash(json.writeValueAsString(List.of(purpose,id,name,level,levelName,version,ordered,allProblems)));}
        catch(java.io.IOException invalid){throw new AssessmentFailure(503,"CATALOG_INTEGRITY_FAILURE");}
        return new Scope(AssessmentPolicyScope.key(purpose,id,level),purpose,id,name,level,levelName,level,rank,hash,ordered,allProblems.isEmpty(),List.copyOf(allProblems),legacyHash(purpose,id,name,level,levelName,version,ordered,allProblems));
    }
    private static Map<String,com.fasterxml.jackson.databind.JsonNode> legacySkills(ObjectMapper json) {
        try(var in=Neo4jAssessmentPolicyCatalog.class.getResourceAsStream("/catalog-import/ontology_seed-prerequisite-knowledge.json")) {
            if(in==null)return Map.of();
            byte[] bytes=in.readAllBytes();String hash=java.util.HexFormat.of().formatHex(java.security.MessageDigest.getInstance("SHA-256").digest(bytes));
            if(!Set.of(com.adaptlearngraph.config.LocalCatalogBootstrap.PREREQUISITE_KNOWLEDGE_HASH,com.adaptlearngraph.config.LocalCatalogBootstrap.PREREQUISITE_KNOWLEDGE_CRLF_HASH,com.adaptlearngraph.config.LocalCatalogBootstrap.PREREQUISITE_KNOWLEDGE_LF_HASH).contains(hash))return Map.of();
            var skills=new HashMap<String,com.fasterxml.jackson.databind.JsonNode>();json.readTree(bytes).path("MicroSkills").forEach(s->skills.put(s.path("id").asText(),s));
            return Map.copyOf(skills);
        }catch(Exception unavailable){return Map.of();}
    }
    private String legacyHash(Purpose purpose,String id,String name,String level,String levelName,String version,List<GroupSpec> groups,Set<String> problems) {
        try {
            var legacy=new ArrayList<GroupSpec>();
            for(var group:groups) {
                var r=group.requirement();var skill=legacySkills.get(r.skillId());
                if(skill==null || !skill.path("version").asText().equals(group.skillVersion()))return null;
                String property=switch(r.knowledgeLevel()){case FOUNDATION->"foundationOutcomeCodes";case INTERMEDIATE->"intermediateOutcomeCodes";case ADVANCED->"advancedOutcomeCodes";};
                var codes=json.convertValue(skill.path(property),new com.fasterxml.jackson.core.type.TypeReference<List<String>>(){});
                if(codes==null || codes.isEmpty())return null;
                legacy.add(new GroupSpec(new ConfigurationRequirement(r.skillId(),r.knowledgeLevel(),codes.stream().sorted().toList()),group.skillName(),group.skillVersion(),group.provisionMode(),group.readinessIssues()));
            }
            return RoleBaselineFlow.hash(json.writeValueAsString(List.of(purpose,id,name,level,levelName,version,legacy,problems)));
        }catch(Exception unavailable){return null;}
    }
    private static AssessmentFailure capacity(){return new AssessmentFailure(422,"CATALOG_CAPACITY_EXCEEDED");}
    private static KnowledgeLevel level(String value){try{return KnowledgeLevel.valueOf(value);}catch(RuntimeException invalid){throw new AssessmentFailure(422,"INVALID_KNOWLEDGE_CONFIGURATION");}}
    private static String text(Value value,String field){String result=value.get(field).asString("");if(result.isBlank())throw new AssessmentFailure(503,"CATALOG_INTEGRITY_FAILURE");return result;}
    private static List<String> list(Value value,String field){return value.isNull() || value.get(field).isNull()?List.of():value.get(field).asList(Value::asString).stream().sorted().toList();}
}
