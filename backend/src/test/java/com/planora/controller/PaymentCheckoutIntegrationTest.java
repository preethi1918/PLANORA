package com.planora.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.planora.entity.Payment;
import com.planora.entity.PaymentStatus;
import com.planora.entity.Plan;
import com.planora.entity.Subscription;
import com.planora.entity.SubscriptionStatus;
import com.planora.exception.BadRequestException;
import com.planora.repository.InvoiceRepository;
import com.planora.repository.PaymentRepository;
import com.planora.repository.PlanRepository;
import com.planora.repository.SubscriptionRepository;
import com.planora.service.DefaultRazorpayGatewayClient;
import com.razorpay.Utils;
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
class PaymentCheckoutIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private PlanRepository planRepository;

    @Autowired
    private PaymentRepository paymentRepository;

    @Autowired
    private SubscriptionRepository subscriptionRepository;

    @Autowired
    private InvoiceRepository invoiceRepository;

    @Test
    void razorpayClient_blocksLiveKeysAndVerifiesOfficialTestSignature() throws Exception {
        DefaultRazorpayGatewayClient liveBlocked =
                new DefaultRazorpayGatewayClient("rzp_live_123", "secret", "sim");
        assertThatThrownBy(() -> liveBlocked.createOrder(79900, "INR", "rcpt_1", "PROFESSIONAL"))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("Live Razorpay keys are blocked");

        String testSecret = "rzp_test_secret_abc";
        DefaultRazorpayGatewayClient testClient =
                new DefaultRazorpayGatewayClient("rzp_test_key123", testSecret, "sim");
        String orderId = "order_test_001";
        String paymentId = "pay_test_001";
        String validSig = Utils.getHash(orderId + "|" + paymentId, testSecret);

        assertThat(testClient.verifyPaymentSignature(orderId, paymentId, validSig, "RAZORPAY_TEST"))
                .isTrue();
        assertThat(testClient.verifyPaymentSignature(orderId, paymentId, "tampered_sig", "RAZORPAY_TEST"))
                .isFalse();
    }

    @Test
    void paymentWorkflow_orderCreationSignatureVerificationDuplicateAndFailureGuards() throws Exception {
        String aliceToken = registerAndGetToken("Alice Pay", "alice.pay@planora.in");
        String bobToken = registerAndGetToken("Bob Pay", "bob.pay@planora.in");

        Plan starter = planRepository.findByCodeIgnoreCase("STARTER").orElseThrow();
        Plan pro = planRepository.findByCodeIgnoreCase("PROFESSIONAL").orElseThrow();

        // Free plan order creation is rejected
        mockMvc.perform(post("/api/payments/create-order")
                        .header("Authorization", "Bearer " + aliceToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "planId", starter.getId(),
                                "billingCycle", "MONTHLY"))))
                .andExpect(status().isBadRequest());

        // 1. Create payment order for Professional YEARLY (₹7,188 = 718800 paise)
        MvcResult orderResult = mockMvc.perform(post("/api/payments/create-order")
                        .header("Authorization", "Bearer " + aliceToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "planId", pro.getId(),
                                "billingCycle", "YEARLY"))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.amountInr").value(7188))
                .andExpect(jsonPath("$.data.amountPaise").value(718800))
                .andExpect(jsonPath("$.data.currency").value("INR"))
                .andExpect(jsonPath("$.data.sandboxMode").value(true))
                .andReturn();

        JsonNode orderData = objectMapper.readTree(orderResult.getResponse().getContentAsString()).path("data");
        String gatewayOrderId = orderData.path("gatewayOrderId").asText();
        String simPaymentId = orderData.path("sandboxPaymentId").asText();
        String simSignature = orderData.path("sandboxSignature").asText();
        Long subscriptionId = orderData.path("subscriptionId").asLong();

        // Subscription must remain PENDING before signature verification
        Subscription pendingSub = subscriptionRepository.findById(subscriptionId).orElseThrow();
        assertThat(pendingSub.getStatus()).isEqualTo(SubscriptionStatus.PENDING);

        // 2. Another user cannot verify Alice's order (403 Forbidden)
        mockMvc.perform(post("/api/payments/verify")
                        .header("Authorization", "Bearer " + bobToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "gatewayOrderId", gatewayOrderId,
                                "gatewayPaymentId", simPaymentId,
                                "gatewaySignature", simSignature))))
                .andExpect(status().isForbidden());

        // 3. Invalid signature fails verification and leaves subscription PENDING with NO invoice
        mockMvc.perform(post("/api/payments/verify")
                        .header("Authorization", "Bearer " + aliceToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "gatewayOrderId", gatewayOrderId,
                                "gatewayPaymentId", simPaymentId,
                                "gatewaySignature", "invalid_signature_forged"))))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.success").value(false));

        Payment failedPayment = paymentRepository.findByGatewayOrderId(gatewayOrderId).orElseThrow();
        assertThat(failedPayment.getStatus()).isEqualTo(PaymentStatus.FAILED);
        assertThat(subscriptionRepository.findById(subscriptionId).orElseThrow().getStatus())
                .isEqualTo(SubscriptionStatus.PENDING);
        assertThat(invoiceRepository.findByPaymentId(failedPayment.getId())).isEmpty();

        // 4. Valid signature verifies payment, activates subscription, and creates PAID invoice
        mockMvc.perform(post("/api/payments/verify")
                        .header("Authorization", "Bearer " + aliceToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "gatewayOrderId", gatewayOrderId,
                                "gatewayPaymentId", simPaymentId,
                                "gatewaySignature", simSignature,
                                "paymentMethod", "SANDBOX_SIMULATOR"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.payment.status").value("SUCCESS"))
                .andExpect(jsonPath("$.data.subscription.status").value("ACTIVE"))
                .andExpect(jsonPath("$.data.invoice.status").value("PAID"))
                .andExpect(jsonPath("$.data.invoice.totalInr").value(7188));

        // 5. Duplicate verification request is rejected (409 Conflict)
        mockMvc.perform(post("/api/payments/verify")
                        .header("Authorization", "Bearer " + aliceToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "gatewayOrderId", gatewayOrderId,
                                "gatewayPaymentId", simPaymentId,
                                "gatewaySignature", simSignature))))
                .andExpect(status().isConflict());
    }

    @Test
    void paymentFailureEndpoint_recordsCancelledStatusWithoutActivatingSubscription() throws Exception {
        String token = registerAndGetToken("Carol Pay", "carol.pay@planora.in");
        Plan pro = planRepository.findByCodeIgnoreCase("PROFESSIONAL").orElseThrow();

        MvcResult orderResult = mockMvc.perform(post("/api/payments/create-order")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "planId", pro.getId(),
                                "billingCycle", "MONTHLY"))))
                .andExpect(status().isCreated())
                .andReturn();

        JsonNode orderData = objectMapper.readTree(orderResult.getResponse().getContentAsString()).path("data");
        String gatewayOrderId = orderData.path("gatewayOrderId").asText();
        Long subscriptionId = orderData.path("subscriptionId").asLong();

        mockMvc.perform(post("/api/payments/fail")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "gatewayOrderId", gatewayOrderId,
                                "reason", "User closed checkout",
                                "cancelled", true))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("CANCELLED"));

        assertThat(subscriptionRepository.findById(subscriptionId).orElseThrow().getStatus())
                .isEqualTo(SubscriptionStatus.PENDING);

        // Cancelled order must never verify successfully later
        mockMvc.perform(post("/api/payments/verify")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "gatewayOrderId", gatewayOrderId,
                                "gatewayPaymentId", "pay_after_cancel_1",
                                "gatewaySignature", orderData.path("sandboxSignature").asText()))))
                .andExpect(status().isBadRequest());
    }

    @Test
    void paymentReliability_supersedesStaleOrdersPreventsReplayAndValidatesAmountAndGatewayConfig() throws Exception {
        DefaultRazorpayGatewayClient missingSecret = new DefaultRazorpayGatewayClient("rzp_test_only", "", "sim");
        assertThatThrownBy(() -> missingSecret.createOrder(79900, "INR", "rcpt_2", "PROFESSIONAL"))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("RAZORPAY_KEY_SECRET");

        DefaultRazorpayGatewayClient badCurrency = new DefaultRazorpayGatewayClient("", "", "sim");
        assertThatThrownBy(() -> badCurrency.createOrder(79900, "USD", "rcpt_3", "PROFESSIONAL"))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("Only INR currency");

        String token = registerAndGetToken("Dev Reliability", "dev.reliability@planora.in");
        Plan pro = planRepository.findByCodeIgnoreCase("PROFESSIONAL").orElseThrow();

        // First checkout order creates a PENDING subscription
        MvcResult firstOrderRes = mockMvc.perform(post("/api/payments/create-order")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "planId", pro.getId(),
                                "billingCycle", "MONTHLY"))))
                .andExpect(status().isCreated())
                .andReturn();
        JsonNode firstData = objectMapper.readTree(firstOrderRes.getResponse().getContentAsString()).path("data");
        String firstOrderId = firstData.path("gatewayOrderId").asText();
        long subscriptionId = firstData.path("subscriptionId").asLong();

        // Retry checkout on the same PENDING subscription supersedes the first open order
        MvcResult secondOrderRes = mockMvc.perform(post("/api/payments/create-order")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "subscriptionId", subscriptionId))))
                .andExpect(status().isCreated())
                .andReturn();
        JsonNode secondData = objectMapper.readTree(secondOrderRes.getResponse().getContentAsString()).path("data");
        String secondOrderId = secondData.path("gatewayOrderId").asText();

        assertThat(paymentRepository.findByGatewayOrderId(firstOrderId).orElseThrow().getStatus())
                .isEqualTo(PaymentStatus.CANCELLED);

        // Stale first order cannot be verified
        mockMvc.perform(post("/api/payments/verify")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "gatewayOrderId", firstOrderId,
                                "gatewayPaymentId", firstData.path("sandboxPaymentId").asText(),
                                "gatewaySignature", firstData.path("sandboxSignature").asText()))))
                .andExpect(status().isBadRequest());

        // Corrupting stored order amount blocks verification without activating subscription
        Payment secondPayment = paymentRepository.findByGatewayOrderId(secondOrderId).orElseThrow();
        secondPayment.setAmountInr(1);
        paymentRepository.save(secondPayment);

        mockMvc.perform(post("/api/payments/verify")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "gatewayOrderId", secondOrderId,
                                "gatewayPaymentId", secondData.path("sandboxPaymentId").asText(),
                                "gatewaySignature", secondData.path("sandboxSignature").asText()))))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Order amount mismatch against current plan pricing."));

        // Restore authoritative amount and verify cleanly
        secondPayment.setAmountInr(799);
        paymentRepository.save(secondPayment);

        mockMvc.perform(post("/api/payments/verify")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "gatewayOrderId", secondOrderId,
                                "gatewayPaymentId", secondData.path("sandboxPaymentId").asText(),
                                "gatewaySignature", secondData.path("sandboxSignature").asText()))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.subscription.status").value("ACTIVE"));

        // Replaying same gatewayPaymentId on another user's order fails with 409 Conflict
        String otherToken = registerAndGetToken("Eve Replay", "eve.replay@planora.in");
        MvcResult otherOrderRes = mockMvc.perform(post("/api/payments/create-order")
                        .header("Authorization", "Bearer " + otherToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "planId", pro.getId(),
                                "billingCycle", "MONTHLY"))))
                .andExpect(status().isCreated())
                .andReturn();
        String otherOrderId = objectMapper.readTree(otherOrderRes.getResponse().getContentAsString())
                .path("data").path("gatewayOrderId").asText();

        mockMvc.perform(post("/api/payments/verify")
                        .header("Authorization", "Bearer " + otherToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "gatewayOrderId", otherOrderId,
                                "gatewayPaymentId", secondData.path("sandboxPaymentId").asText(),
                                "gatewaySignature", "any_sig"))))
                .andExpect(status().isConflict());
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
}

