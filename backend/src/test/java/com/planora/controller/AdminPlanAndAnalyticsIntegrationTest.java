package com.planora.controller;

import static org.hamcrest.Matchers.hasItem;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class AdminPlanAndAnalyticsIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    void adminPlanCrudAvailabilitySubscriptionsAndAnalytics_workWithRealDatabaseAndValidation()
            throws Exception {
        String memberToken = registerAndGetToken("Plan Tester", "plan.tester@planora.in");

        // Regular user cannot manage plans or view analytics
        mockMvc.perform(get("/api/admin/plans")
                        .header("Authorization", "Bearer " + memberToken))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/admin/analytics")
                        .header("Authorization", "Bearer " + memberToken))
                .andExpect(status().isForbidden());

        String adminToken = loginAdminAndGetToken();

        // Validation guard: reject empty plan body
        mockMvc.perform(post("/api/admin/plans")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isBadRequest());

        // Create a new plan
        Map<String, Object> createPayload = Map.ofEntries(
                Map.entry("code", "ENTERPRISE"),
                Map.entry("name", "Enterprise"),
                Map.entry("description", "Custom governance and SLA for scaling engineering orgs."),
                Map.entry("monthlyPriceInr", 4999),
                Map.entry("yearlyMonthlyEquivalentInr", 3999),
                Map.entry("yearlyTotalInr", 47988),
                Map.entry("maxProjects", "Unlimited"),
                Map.entry("maxMembers", "Unlimited"),
                Map.entry("storageGb", 500),
                Map.entry("supportTier", "24/7 Dedicated SLA"),
                Map.entry("badgeText", "Enterprise SLA"),
                Map.entry("featured", false),
                Map.entry("active", true),
                Map.entry("displayOrder", 4),
                Map.entry("features", List.of("Dedicated account engineer", "Custom SSO", "500 GB storage"))
        );

        MvcResult createdRes = mockMvc.perform(post("/api/admin/plans")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(createPayload)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.code").value("ENTERPRISE"))
                .andExpect(jsonPath("$.data.monthlyPriceInr").value(4999))
                .andReturn();

        long createdPlanId = objectMapper.readTree(createdRes.getResponse().getContentAsString())
                .path("data").path("id").asLong();

        // Edit the created plan
        Map<String, Object> updatePayload = Map.ofEntries(
                Map.entry("code", "ENTERPRISE"),
                Map.entry("name", "Enterprise Plus"),
                Map.entry("description", "Updated enterprise workspace package."),
                Map.entry("monthlyPriceInr", 5499),
                Map.entry("yearlyMonthlyEquivalentInr", 4299),
                Map.entry("yearlyTotalInr", 51588),
                Map.entry("maxProjects", "Unlimited"),
                Map.entry("maxMembers", "Unlimited"),
                Map.entry("storageGb", 1000),
                Map.entry("supportTier", "Dedicated TAM"),
                Map.entry("badgeText", "Custom SLA"),
                Map.entry("featured", false),
                Map.entry("active", true),
                Map.entry("displayOrder", 4),
                Map.entry("features", List.of("1 TB storage", "Custom SSO"))
        );

        mockMvc.perform(put("/api/admin/plans/" + createdPlanId)
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(updatePayload)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.name").value("Enterprise Plus"))
                .andExpect(jsonPath("$.data.monthlyPriceInr").value(5499));

        // Disable created plan so public pricing tests still see the original active plans
        mockMvc.perform(patch("/api/admin/plans/" + createdPlanId + "/availability")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("active", false))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.active").value(false));

        // Re-enable for subscription test then disable cleanly after
        mockMvc.perform(patch("/api/admin/plans/" + createdPlanId + "/availability")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("active", true))))
                .andExpect(status().isOk());

        // Member buys Enterprise Plus via verified payment
        MvcResult orderRes = mockMvc.perform(post("/api/payments/create-order")
                        .header("Authorization", "Bearer " + memberToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "planId", createdPlanId,
                                "billingCycle", "MONTHLY"))))
                .andExpect(status().isCreated())
                .andReturn();
        JsonNode orderData = objectMapper.readTree(orderRes.getResponse().getContentAsString()).path("data");

        mockMvc.perform(post("/api/payments/verify")
                        .header("Authorization", "Bearer " + memberToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "gatewayOrderId", orderData.path("gatewayOrderId").asText(),
                                "gatewayPaymentId", orderData.path("sandboxPaymentId").asText(),
                                "gatewaySignature", orderData.path("sandboxSignature").asText(),
                                "paymentMethod", "SANDBOX_SIMULATOR"))))
                .andExpect(status().isOk());

        // Deactivate custom plan after checkout so public active plan list stays clean for other tests
        mockMvc.perform(patch("/api/admin/plans/" + createdPlanId + "/availability")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("active", false))))
                .andExpect(status().isOk());

        // Admin views filtered subscriptions
        mockMvc.perform(get("/api/admin/subscriptions")
                        .param("search", "plan.tester@planora.in")
                        .param("status", "ACTIVE")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.totalElements").value(1))
                .andExpect(jsonPath("$.data.content[0].plan.code").value("ENTERPRISE"));

        // Admin views real database analytics
        mockMvc.perform(get("/api/admin/analytics")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.totalPlans").isNumber())
                .andExpect(jsonPath("$.data.totalRevenueInr").isNumber())
                .andExpect(jsonPath("$.data.planBreakdown[*].planCode", hasItem("ENTERPRISE")))
                .andExpect(jsonPath("$.data.paymentStatusBreakdown[*].status", hasItem("SUCCESS")));
    }

    private String registerAndGetToken(String fullName, String email) throws Exception {
        MvcResult res = mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "fullName", fullName,
                                "email", email,
                                "password", "Password@123",
                                "confirmPassword", "Password@123"))))
                .andExpect(status().isCreated())
                .andReturn();
        return objectMapper.readTree(res.getResponse().getContentAsString()).path("data").path("token").asText();
    }

    private String loginAdminAndGetToken() throws Exception {
        MvcResult res = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "email", "admin@planora.in",
                                "password", "AdminTest@2026"))))
                .andExpect(status().isOk())
                .andReturn();
        return objectMapper.readTree(res.getResponse().getContentAsString()).path("data").path("token").asText();
    }
}
