package com.adaptlearngraph.apis;

import com.adaptlearngraph.dtos.CompetencyDto.CompetencyResponse;
import com.adaptlearngraph.dtos.CompetencyDto.CreateCompetencyRequest;
import com.adaptlearngraph.dtos.CompetencyDto.MemberSkillResponse;
import com.adaptlearngraph.exception.DuplicateCompetencyException;
import com.adaptlearngraph.services.CompetencyApplicationService;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.http.MediaType;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(CompetencyController.class)
@DisplayName("WF-02: Competency HTTP Controller Tests")
class CompetencyControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @MockitoBean
    private CompetencyApplicationService competencies;

    @Test
    @WithMockUser
    @DisplayName("GET /api/v1/organizations/{orgId}/competencies returns 200 OK")
    void listCompetenciesReturns200() throws Exception {
        CompetencyResponse item = new CompetencyResponse(
                "comp-1", "COMP-GRAPH", "Graph Modeling", "Model competency graphs",
                "ALL", "ACTIVE", "1.0", "lvl-1", "FOUNDATION", "Backend Engineer",
                List.of(new MemberSkillResponse("sk-1", "NEO4J", "Neo4j")), 1);
        when(competencies.listCompetencies("org-1", null, null, null)).thenReturn(List.of(item));

        mockMvc.perform(get("/api/v1/organizations/org-1/competencies"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].code").value("COMP-GRAPH"))
                .andExpect(jsonPath("$[0].memberSkillCount").value(1));
    }

    @Test
    @WithMockUser
    @DisplayName("POST /api/v1/organizations/{orgId}/competencies returns 201 Created")
    void createCompetencyReturns201() throws Exception {
        CreateCompetencyRequest request = new CreateCompetencyRequest(
                "COMP-GRAPH", "Graph Modeling", "Model competency graphs", "lvl-1", List.of("sk-1"));
        CompetencyResponse created = new CompetencyResponse(
                "comp-1", "COMP-GRAPH", "Graph Modeling", "Model competency graphs",
                "ALL", "ACTIVE", "1.0", "lvl-1", "FOUNDATION", "Backend Engineer",
                List.of(new MemberSkillResponse("sk-1", "NEO4J", "Neo4j")), 1);
        when(competencies.createCompetency(eq("org-1"), any(CreateCompetencyRequest.class))).thenReturn(created);

        mockMvc.perform(post("/api/v1/organizations/org-1/competencies")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value("comp-1"))
                .andExpect(jsonPath("$.code").value("COMP-GRAPH"));
    }

    @Test
    @WithMockUser
    @DisplayName("POST /api/v1/organizations/{orgId}/competencies returns 400 Bad Request on invalid input")
    void createCompetencyReturns400OnInvalidInput() throws Exception {
        CreateCompetencyRequest request = new CreateCompetencyRequest("", "", "", null, List.of());
        when(competencies.createCompetency(eq("org-1"), any(CreateCompetencyRequest.class)))
                .thenThrow(new IllegalArgumentException("Competency code and name are required"));

        mockMvc.perform(post("/api/v1/organizations/org-1/competencies")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").value("Bad Request"));
    }

    @Test
    @WithMockUser
    @DisplayName("POST /api/v1/organizations/{orgId}/competencies returns 403 Forbidden for unauthorized domain expert scope")
    void createCompetencyReturns403WhenDomainExpertScopeForbidden() throws Exception {
        CreateCompetencyRequest request = new CreateCompetencyRequest(
                "COMP-OTHER", "Other Dept", "Out of scope", "lvl-1", List.of("sk-1"));
        when(competencies.createCompetency(eq("org-1"), any(CreateCompetencyRequest.class)))
                .thenThrow(new IllegalArgumentException("Domain experts can only create competencies in their assigned department"));

        mockMvc.perform(post("/api/v1/organizations/org-1/competencies")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.error").value("Forbidden"));
    }

    @Test
    @WithMockUser
    @DisplayName("POST /api/v1/organizations/{orgId}/competencies returns 409 Conflict on duplicate code")
    void createCompetencyReturns409OnDuplicate() throws Exception {
        CreateCompetencyRequest request = new CreateCompetencyRequest(
                "COMP-GRAPH", "Graph Modeling", "Duplicate", "lvl-1", List.of("sk-1"));
        when(competencies.createCompetency(eq("org-1"), any(CreateCompetencyRequest.class)))
                .thenThrow(new DuplicateCompetencyException("org-1", "COMP-GRAPH"));

        mockMvc.perform(post("/api/v1/organizations/org-1/competencies")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("COMP-GRAPH"));
    }

    @Test
    @WithMockUser
    @DisplayName("DELETE /api/v1/organizations/{orgId}/competencies/{id} returns 409 Conflict when linked to a Target Role")
    void deleteCompetencyReturns409WhenLinked() throws Exception {
        doThrow(new IllegalStateException("Competency is still linked to active Target Role levels"))
                .when(competencies).deleteCompetency("org-1", "comp-1");

        mockMvc.perform(delete("/api/v1/organizations/org-1/competencies/comp-1").with(csrf()))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.error").value("Conflict"));
    }
}
