package com.planora.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.planora.entity.BillingCycle;
import com.planora.entity.Invoice;
import com.planora.entity.Payment;
import com.planora.entity.PaymentStatus;
import com.planora.entity.Plan;
import com.planora.entity.Subscription;
import com.planora.entity.SubscriptionStatus;
import com.planora.entity.User;
import com.planora.exception.BadRequestException;
import com.planora.repository.PaymentRepository;
import com.planora.repository.PlanRepository;
import com.planora.repository.SubscriptionRepository;
import com.planora.repository.UserRepository;
import com.planora.service.InvoiceService;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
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
class BillingAndInvoiceControllerIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PlanRepository planRepository;

    @Autowired
    private SubscriptionRepository subscriptionRepository;

    @Autowired
    private PaymentRepository paymentRepository;

    @Autowired
    private InvoiceService invoiceService;

    @Test
    void unauthenticatedBillingRequests_returnUnauthorized() throws Exception {
        mockMvc.perform(get("/api/payments/my"))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(get("/api/invoices/my"))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(get("/api/invoices/1/download"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void billingHistoryAndInvoices_enforceOwnershipFilterAndPdfDownload() throws Exception {
        String aliceToken = registerAndGetToken("Alice Billing", "alice.bill@planora.in");
        String bobToken = registerAndGetToken("Bob Billing", "bob.bill@planora.in");

        // Empty billing history initially
        mockMvc.perform(get("/api/payments/my")
                        .header("Authorization", "Bearer " + aliceToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data", hasSize(0)));

        mockMvc.perform(get("/api/invoices/my")
                        .header("Authorization", "Bearer " + aliceToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data", hasSize(0)));

        User alice = userRepository.findByEmailIgnoreCase("alice.bill@planora.in").orElseThrow();
        User bob = userRepository.findByEmailIgnoreCase("bob.bill@planora.in").orElseThrow();
        Plan pro = planRepository.findByCodeIgnoreCase("PROFESSIONAL").orElseThrow();

        Subscription aliceSub = createSubscription(alice, pro, BillingCycle.MONTHLY, 799);
        Subscription bobSub = createSubscription(bob, pro, BillingCycle.YEARLY, 7188);

        Payment aliceSuccess = createPayment(
                alice, aliceSub, pro, BillingCycle.MONTHLY, 799,
                "order_alice_1", "pay_alice_1", PaymentStatus.SUCCESS, "UPI", null);
        Payment aliceFailed = createPayment(
                alice, aliceSub, pro, BillingCycle.MONTHLY, 799,
                "order_alice_2", null, PaymentStatus.FAILED, "CARD", "Bank declined");
        Payment bobSuccess = createPayment(
                bob, bobSub, pro, BillingCycle.YEARLY, 7188,
                "order_bob_1", "pay_bob_1", PaymentStatus.SUCCESS, "NETBANKING", null);

        // Invoice cannot be generated for failed payment
        assertThatThrownBy(() -> invoiceService.createInvoiceForVerifiedPayment(aliceFailed))
                .isInstanceOf(BadRequestException.class);

        Invoice aliceInvoice = invoiceService.createInvoiceForVerifiedPayment(aliceSuccess);
        invoiceService.createInvoiceForVerifiedPayment(bobSuccess);

        // Alice sees only her 2 payments; status filter works
        mockMvc.perform(get("/api/payments/my")
                        .header("Authorization", "Bearer " + aliceToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data", hasSize(2)));

        mockMvc.perform(get("/api/payments/my")
                        .param("status", "SUCCESS")
                        .header("Authorization", "Bearer " + aliceToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data", hasSize(1)))
                .andExpect(jsonPath("$.data[0].transactionId").value("pay_alice_1"))
                .andExpect(jsonPath("$.data[0].paymentMethod").value("UPI"));

        // Alice cannot view Bob's payment
        mockMvc.perform(get("/api/payments/" + bobSuccess.getId())
                        .header("Authorization", "Bearer " + aliceToken))
                .andExpect(status().isForbidden());

        // Alice sees only her invoice
        mockMvc.perform(get("/api/invoices/my")
                        .header("Authorization", "Bearer " + aliceToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data", hasSize(1)))
                .andExpect(jsonPath("$.data[0].invoiceNumber").value(aliceInvoice.getInvoiceNumber()))
                .andExpect(jsonPath("$.data[0].totalInr").value(799));

        // Alice downloads PDF invoice cleanly; Bob is forbidden
        MvcResult pdfResult = mockMvc.perform(get("/api/invoices/" + aliceInvoice.getId() + "/download")
                        .header("Authorization", "Bearer " + aliceToken))
                .andExpect(status().isOk())
                .andExpect(content().contentType(MediaType.APPLICATION_PDF))
                .andExpect(header().string("Content-Disposition",
                        org.hamcrest.Matchers.containsString(aliceInvoice.getInvoiceNumber() + ".pdf")))
                .andReturn();

        byte[] pdfBytes = pdfResult.getResponse().getContentAsByteArray();
        assertThat(pdfBytes.length).isGreaterThan(500);
        assertThat(new String(pdfBytes, 0, 5, StandardCharsets.US_ASCII)).isEqualTo("%PDF-");

        mockMvc.perform(get("/api/invoices/" + aliceInvoice.getId() + "/download")
                        .header("Authorization", "Bearer " + bobToken))
                .andExpect(status().isForbidden());
    }

    private Subscription createSubscription(User user, Plan plan, BillingCycle cycle, int amount) {
        Subscription s = new Subscription();
        s.setUser(user);
        s.setPlan(plan);
        s.setBillingCycle(cycle);
        s.setStatus(SubscriptionStatus.ACTIVE);
        s.setAmountInr(amount);
        s.setStartDate(Instant.now());
        return subscriptionRepository.save(s);
    }

    private Payment createPayment(
            User user,
            Subscription sub,
            Plan plan,
            BillingCycle cycle,
            int amount,
            String orderId,
            String paymentId,
            PaymentStatus status,
            String method,
            String failureReason) {
        Payment p = new Payment();
        p.setUser(user);
        p.setSubscription(sub);
        p.setPlan(plan);
        p.setBillingCycle(cycle);
        p.setGatewayOrderId(orderId);
        p.setGatewayPaymentId(paymentId);
        p.setAmountInr(amount);
        p.setCurrency("INR");
        p.setStatus(status);
        p.setPaymentMethod(method);
        p.setProviderMode("SANDBOX_SIMULATOR");
        p.setFailureReason(failureReason);
        if (status == PaymentStatus.SUCCESS || status == PaymentStatus.CAPTURED) {
            p.setPaidAt(Instant.now());
        }
        return paymentRepository.save(p);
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
