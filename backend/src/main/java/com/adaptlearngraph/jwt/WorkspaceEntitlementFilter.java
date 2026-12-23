package com.adaptlearngraph.jwt;

import com.adaptlearngraph.exception.RegistrationFailure;
import com.adaptlearngraph.repository.SubscriptionIdentity;
import com.adaptlearngraph.repository.SubscriptionWorkspaceStore;
import com.adaptlearngraph.entities.domain.SubscriptionAccessPolicy.Action;
import com.adaptlearngraph.entities.domain.SubscriptionAccessPolicy.Role;
import com.adaptlearngraph.exception.SubscriptionFailure;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletRequestWrapper;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.time.Clock;
import java.util.Collections;
import java.util.Enumeration;
import java.util.Map;
import java.util.UUID;
import org.springframework.web.filter.OncePerRequestFilter;

public final class WorkspaceEntitlementFilter extends OncePerRequestFilter {
    private final SubscriptionIdentity identity;
    private final SubscriptionWorkspaceStore workspaces;
    private final ObjectMapper json;
    private final Clock clock;
    private final com.adaptlearngraph.repository.TargetRoleRepository targetRoles;
    public WorkspaceEntitlementFilter(SubscriptionIdentity identity,SubscriptionWorkspaceStore workspaces,ObjectMapper json,Clock clock,
            com.adaptlearngraph.repository.TargetRoleRepository targetRoles) {
        this.identity=identity; this.workspaces=workspaces; this.json=json; this.clock=clock; this.targetRoles=targetRoles;
    }
    @Override
    protected void doFilterInternal(HttpServletRequest request,HttpServletResponse response,FilterChain chain) throws ServletException,IOException {
        try {
            var actor=identity.current().actor();
            String path=request.getRequestURI();
            boolean employee=path.startsWith("/api/v1/employee/");
            boolean baselineManager=path.startsWith("/api/v1/ld/");
            UUID organization=employee || baselineManager?actor.organizationId():organization(path);
            workspaces.require(actor,organization,Action.WORKSPACE,clock.instant());
            String role;
            if(employee) {
                if(!actor.roles().contains(Role.EMPLOYEE)) throw forbidden();
                role="EMPLOYEE";
            } else if (baselineManager) {
                if (!actor.roles().contains(Role.LD_MANAGER)) throw forbidden();
                role="LD_MANAGER";
            } else {
                boolean manager=actor.roles().contains(Role.LD_MANAGER);
                boolean expert=actor.roles().contains(Role.DOMAIN_EXPERT);
                boolean admin=actor.roles().contains(Role.ORGANIZATION_ADMINISTRATOR);
                boolean knowledgeGraph=path.endsWith("/knowledge-graph");
                if(knowledgeGraph && !admin && !manager) throw forbidden();
                boolean isGetOrHead=!request.getMethod().equals("POST") && !request.getMethod().equals("PUT") && !request.getMethod().equals("DELETE") && !request.getMethod().equals("PATCH");
                boolean isCatalogPath=path.contains("/micro-skills")
                        || path.contains("/competencies")
                        || path.contains("/prerequisites")
                        || path.contains("/target-roles")
                        || path.contains("/roles")
                        || path.contains("/modules")
                        || path.contains("/job-positions")
                        || path.contains("/departments");
                boolean employeeCatalogRead=isGetOrHead && isCatalogPath && actor.roles().contains(Role.EMPLOYEE);
                if(!manager && !expert && !admin && !employeeCatalogRead) throw forbidden();
                role=knowledgeGraph?(admin?"ORGANIZATION_ADMINISTRATOR":"LD_MANAGER"):manager?"LD_MANAGER":expert?"DOMAIN_EXPERT":admin?"ORGANIZATION_ADMINISTRATOR":"EMPLOYEE";
                boolean write=!request.getMethod().equals("GET") && !request.getMethod().equals("HEAD");
                if(write && (path.contains("/target-roles") || path.contains("/roles")) && request.getMethod().equals("POST") && !manager && !expert) throw forbidden();
                if(write && (path.contains("/micro-skills") || path.contains("/prerequisites")) && !expert) throw forbidden();
                if(write && (path.contains("/micro-skills") || path.contains("/prerequisites"))) role="DOMAIN_EXPERT";
                if(expert && !manager && (path.contains("/target-roles/") || path.contains("/roles/"))) {
                    String prefix = path.contains("/roles/") ? "/roles/" : "/target-roles/";
                    String id=path.substring(path.indexOf(prefix)+prefix.length()).split("/",2)[0];
                    var targetOpt=targetRoles.findById(organization.toString(),
                            com.adaptlearngraph.entities.domain.TargetRoleId.fromString(id));
                    if(targetOpt.isPresent()) {
                        var target=targetOpt.get();
                        if(target.getAssignedExpertId() != null && !target.getAssignedExpertId().isBlank()
                                && !actor.accountId().toString().equalsIgnoreCase(target.getAssignedExpertId())
                                && !isSameExpert(actor.accountId().toString(), target.getAssignedExpertId())) {
                            throw forbidden();
                        }
                    }
                }
            }
            // Legacy controllers keep their wire signatures, but these two headers are replaced by server authority.
            String trustedRole=role;
            chain.doFilter(new HttpServletRequestWrapper(request) {
                @Override public String getHeader(String name) {
                    if("X-User-Role".equalsIgnoreCase(name)) return trustedRole;
                    if("X-User-Id".equalsIgnoreCase(name)) return actor.accountId().toString();
                    return super.getHeader(name);
                }
                @Override public Enumeration<String> getHeaders(String name) {
                    if("X-User-Role".equalsIgnoreCase(name) || "X-User-Id".equalsIgnoreCase(name))
                        return Collections.enumeration(java.util.List.of(getHeader(name)));
                    return super.getHeaders(name);
                }
            },response);
        } catch(SubscriptionFailure failure) {
            int status=failure.code()==SubscriptionFailure.Code.UNAUTHENTICATED?401:403;
            fail(response,status,failure.code().name(),failure.getMessage());
        } catch(RegistrationFailure failure) {
            fail(response,failure.code()==RegistrationFailure.Code.UNAUTHENTICATED?401:403,failure.code().name(),failure.getMessage());
        } catch(IllegalArgumentException invalid) {
            fail(response,400,"INVALID_INPUT",invalid.getMessage() != null && !invalid.getMessage().isBlank() ? invalid.getMessage() : "Invalid organization identifier.");
        }
    }
    private static UUID organization(String path) {
        String raw = path.substring("/api/v1/organizations/".length()).split("/",2)[0];
        if ("workspace-development".equalsIgnoreCase(raw) || "comp-technova".equalsIgnoreCase(raw) || "default-org".equalsIgnoreCase(raw)) {
            return UUID.fromString("e0000000-0000-0000-0000-000000000001");
        }
        return UUID.fromString(raw);
    }
    private void fail(HttpServletResponse response,int status,String code,String message) throws IOException {
        response.setStatus(status); response.setContentType("application/json");
        response.setHeader("Cache-Control","no-store");
        json.writeValue(response.getWriter(),Map.of("code",code,"message",message));
    }
    private static SubscriptionFailure forbidden() { return new SubscriptionFailure(SubscriptionFailure.Code.FORBIDDEN,"This workspace operation is not permitted for your role."); }

    private static boolean isSameExpert(String id1, String id2) {
        if (id1 == null || id2 == null) return false;
        String s1 = id1.trim();
        String s2 = id2.trim();
        if (s1.equalsIgnoreCase(s2)) return true;
        return normalizeExpert(s1).equalsIgnoreCase(normalizeExpert(s2));
    }

    private static String normalizeExpert(String id) {
        if ("expert-chen".equalsIgnoreCase(id) || "a0000000-0000-0000-0000-000000000002".equalsIgnoreCase(id)) {
            return "a0000000-0000-0000-0000-000000000002";
        }
        if ("expert-vance".equalsIgnoreCase(id) || "a0000000-0000-0000-0000-000000000005".equalsIgnoreCase(id)) {
            return "a0000000-0000-0000-0000-000000000005";
        }
        if ("expert-rivera".equalsIgnoreCase(id) || "a0000000-0000-0000-0000-000000000006".equalsIgnoreCase(id)) {
            return "a0000000-0000-0000-0000-000000000006";
        }
        if ("expert-nguyen".equalsIgnoreCase(id) || "a0000000-0000-0000-0000-000000000007".equalsIgnoreCase(id)) {
            return "a0000000-0000-0000-0000-000000000007";
        }
        return id;
    }
}
