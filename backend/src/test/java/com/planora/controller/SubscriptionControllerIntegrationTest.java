package com.planora.controller;

import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.planora.entity.Plan;
import com.planora.entity.Subscription;
import com.planora.repository.PlanRepository;
import com.planora.repository.SubscriptionRepository;
import com.planora.service.SubscriptionService;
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
class SubscriptionControllerIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private PlanRepository planRepository;

    @Autowired
    private SubscriptionRepository subscriptionRepository;

    @Autowired
    private SubscriptionService subscriptionService;

    @Test
    void unauthenticatedRequests_returnUnauthorized() throws Exception {
        mockMvc.perform(get("/api/subscriptions/my"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.success").value(false));

        mockMvc.perform(post("/api/subscriptions")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"planId\":1,\"billingCycle\":\"MONTHLY\"}"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void starterAndPaidSubscriptionLifecycle_endToEnd() throws Exception {
        String token = registerAndGetToken("Alice Tester", "alice.sub@planora.in");
        String otherToken = registerAndGetToken("Bob Intruder", "bob.sub@planora.in");

        Plan starter = planRepository.findByCodeIgnoreCase("STARTER").orElseThrow();
        Plan pro = planRepository.findByCodeIgnoreCase("PROFESSIONAL").orElseThrow();
        Plan business = planRepository.findByCodeIgnoreCase("BUSINESS").orElseThrow();

        // 1. Create Starter subscription -> ACTIVE immediately
        MvcResult starterRes = mockMvc.perform(post("/api/subscriptions")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "planId", starter.getId(),
                                "billingCycle", "MONTHLY"))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.status").value("ACTIVE"))
                .andExpect(jsonPath("$.data.amountInr").value(0))
                .andReturn();

        Long starterSubId = extractId(starterRes);

        // 2. Prevent duplicate active Starter subscription
        mockMvc.perform(post("/api/subscriptions")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "planId", starter.getId(),
                                "billingCycle", "MONTHLY"))))
                .andExpect(status().isConflict());

        // 3. Retrieve current user's subscriptions
        mockMvc.perform(get("/api/subscriptions/my")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.activeSubscription.id").value(starterSubId))
                .andExpect(jsonPath("$.data.subscriptions", hasSize(1)))
                .andExpect(jsonPath("$.data.history", hasSize(1)));

        // 4. Owner can retrieve individual subscription; another user gets 403 Forbidden
        mockMvc.perform(get("/api/subscriptions/" + starterSubId)
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.plan.code").value("STARTER"));

        mockMvc.perform(get("/api/subscriptions/" + starterSubId)
                        .header("Authorization", "Bearer " + otherToken))
                .andExpect(status().isForbidden());

        // 5. Upgrade Starter -> Business YEARLY creates PENDING subscription (not active without payment!)
        MvcResult upgradeRes = mockMvc.perform(put("/api/subscriptions/" + starterSubId + "/upgrade")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "targetPlanId", business.getId(),
                                "billingCycle", "YEARLY"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("PENDING"))
                .andExpect(jsonPath("$.data.amountInr").value(13488))
                .andExpect(jsonPath("$.data.plan.code").value("BUSINESS"))
                .andReturn();

        Long pendingBusinessId = extractId(upgradeRes);

        // 6. Simulate verified activation via service, then downgrade to Professional MONTHLY
        Subscription pendingEntity = subscriptionRepository.findById(pendingBusinessId).orElseThrow();
        subscriptionService.activateSubscriptionAfterPayment(pendingEntity, "Test activation");

        mockMvc.perform(put("/api/subscriptions/" + pendingBusinessId + "/downgrade")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "targetPlanId", pro.getId(),
                                "billingCycle", "MONTHLY"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.plan.code").value("PROFESSIONAL"))
                .andExpect(jsonPath("$.data.amountInr").value(799));

        // 7. Cancel subscription
        mockMvc.perform(put("/api/subscriptions/" + pendingBusinessId + "/cancel")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("CANCELLED"))
                .andExpect(jsonPath("$.data.autoRenew").value(false));

        // 8. Invalid subscription ID & non-existent plan ID
        mockMvc.perform(get("/api/subscriptions/999999")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isNotFound());

        mockMvc.perform(get("/api/subscriptions/not-a-number")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isBadRequest());

        mockMvc.perform(post("/api/subscriptions")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"planId\":999999,\"billingCycle\":\"MONTHLY\"}"))
                .andExpect(status().isNotFound());
    }

    @Test
    void invalidPayload_returnsBadRequest() throws Exception {
        String token = registerAndGetToken("Val User", "val.sub@planora.in");

        mockMvc.perform(post("/api/subscriptions")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"planId\":null,\"billingCycle\":\"MONTHLY\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.planId").exists());

        mockMvc.perform(post("/api/subscriptions")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"planId\":1,\"billingCycle\":\"WEEKLY\"}"))
                .andExpect(status().isBadRequest());
    }

    private String registerAndGetToken(String fullName, String email) throws Exception {
        MvcResult result = mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "fullName", fullName,
                                "email", email,
                                "password", "Password@123",
                                "confirmPassword", "Password@123"))))
                .andExpect(status().isCreated())
                .andReturn();
        JsonNode root = objectMapper.readTree(result.getResponse().getContentAsString());
        return root.path("data").path("token").asText();
    }

    private Long extractId(MvcResult result) throws Exception {
        JsonNode root = objectMapper.readTree(result.getResponse().getContentAsString());
        return root.path("data").path("id").asLong();
    }
}
