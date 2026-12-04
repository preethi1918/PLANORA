package com.planora.service;

import com.planora.dto.billing.CreatePaymentOrderRequest;
import com.planora.dto.billing.InvoiceResponse;
import com.planora.dto.billing.PaymentFailureRequest;
import com.planora.dto.billing.PaymentOrderResponse;
import com.planora.dto.billing.PaymentResponse;
import com.planora.dto.billing.PaymentVerificationResponse;
import com.planora.dto.billing.VerifyPaymentRequest;
import com.planora.dto.subscription.CreateSubscriptionRequest;
import com.planora.dto.subscription.SubscriptionResponse;
import com.planora.entity.BillingCycle;
import com.planora.entity.Invoice;
import com.planora.entity.Payment;
import com.planora.entity.PaymentStatus;
import com.planora.entity.Plan;
import com.planora.entity.Subscription;
import com.planora.entity.SubscriptionStatus;
import com.planora.entity.User;
import com.planora.exception.BadRequestException;
import com.planora.exception.DuplicateResourceException;
import com.planora.exception.ResourceNotFoundException;
import com.planora.repository.PaymentRepository;
import com.planora.repository.SubscriptionRepository;
import com.planora.service.RazorpayGatewayClient.GatewayOrderResult;
import java.time.Instant;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class PaymentCheckoutService {

    private static final String CURRENCY_INR = "INR";

    private final PaymentRepository paymentRepository;
    private final SubscriptionRepository subscriptionRepository;
    private final SubscriptionService subscriptionService;
    private final PlanService planService;
    private final UserService userService;
    private final InvoiceService invoiceService;
    private final RazorpayGatewayClient gatewayClient;

    public PaymentCheckoutService(
            PaymentRepository paymentRepository,
            SubscriptionRepository subscriptionRepository,
            SubscriptionService subscriptionService,
            PlanService planService,
            UserService userService,
            InvoiceService invoiceService,
            RazorpayGatewayClient gatewayClient) {
        this.paymentRepository = paymentRepository;
        this.subscriptionRepository = subscriptionRepository;
        this.subscriptionService = subscriptionService;
        this.planService = planService;
        this.userService = userService;
        this.invoiceService = invoiceService;
        this.gatewayClient = gatewayClient;
    }

    @Transactional
    public PaymentOrderResponse createPaymentOrder(String email, CreatePaymentOrderRequest request) {
        User user = userService.getByEmailOrThrow(email);
        Subscription subscription = resolveTargetSubscription(email, request);

        Plan plan = subscription.getPlan();
        int serverAmountInr = planService.calculateAmountInr(plan, subscription.getBillingCycle().name());
        if (serverAmountInr <= 0) {
            throw new BadRequestException("Free plans do not require a payment order.");
        }
        if (subscription.getStatus() == SubscriptionStatus.CANCELLED
                || subscription.getStatus() == SubscriptionStatus.EXPIRED) {
            throw new BadRequestException("Cannot create a payment order for a closed subscription.");
        }
        if (subscription.getStatus() == SubscriptionStatus.ACTIVE) {
            throw new DuplicateResourceException("This subscription is already active and paid.");
        }
        if (!Integer.valueOf(serverAmountInr).equals(subscription.getAmountInr())) {
            subscription.setAmountInr(serverAmountInr);
            subscriptionRepository.save(subscription);
        }

        int amountPaise = serverAmountInr * 100;
        String receipt = "planora_sub_" + subscription.getId() + "_" + System.currentTimeMillis();

        GatewayOrderResult gatewayOrder = gatewayClient.createOrder(
                amountPaise,
                CURRENCY_INR,
                receipt,
                plan.getCode());

        Payment payment = new Payment();
        payment.setUser(user);
        payment.setSubscription(subscription);
        payment.setPlan(plan);
        payment.setBillingCycle(subscription.getBillingCycle());
        payment.setGatewayOrderId(gatewayOrder.orderId());
        payment.setAmountInr(serverAmountInr);
        payment.setCurrency(CURRENCY_INR);
        payment.setStatus(PaymentStatus.CREATED);
        payment.setProviderMode(gatewayOrder.providerMode());

        Payment saved = paymentRepository.save(payment);

        PaymentOrderResponse response = new PaymentOrderResponse();
        response.setPaymentId(saved.getId());
        response.setSubscriptionId(subscription.getId());
        response.setGatewayOrderId(saved.getGatewayOrderId());
        response.setAmountInr(serverAmountInr);
        response.setAmountPaise(amountPaise);
        response.setCurrency(CURRENCY_INR);
        response.setKeyId(gatewayOrder.keyId());
        response.setProviderMode(gatewayOrder.providerMode());
        response.setSandboxMode(gatewayOrder.sandboxMode());
        response.setPlanCode(plan.getCode());
        response.setPlanName(plan.getName());
        response.setBillingCycle(subscription.getBillingCycle().name());
        response.setCustomerName(user.getFullName());
        response.setCustomerEmail(user.getEmail());
        response.setSandboxPaymentId(gatewayOrder.sandboxPaymentId());
        response.setSandboxSignature(gatewayOrder.sandboxSignature());
        return response;
    }

    @Transactional(noRollbackFor = BadRequestException.class)
    public PaymentVerificationResponse verifyPayment(String email, VerifyPaymentRequest request) {
        User user = userService.getByEmailOrThrow(email);
        Payment payment = paymentRepository.findByGatewayOrderId(request.getGatewayOrderId().trim())
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Payment order not found: " + request.getGatewayOrderId()));

        if (!payment.getUser().getId().equals(user.getId())) {
            throw new AccessDeniedException("You do not have permission to verify this payment order.");
        }

        if (payment.getStatus() == PaymentStatus.SUCCESS || payment.getStatus() == PaymentStatus.CAPTURED) {
            throw new DuplicateResourceException("This payment order has already been verified and processed.");
        }

        String paymentId = request.getGatewayPaymentId().trim();
        if (paymentRepository.existsByGatewayPaymentId(paymentId)) {
            throw new DuplicateResourceException("Duplicate payment ID detected: " + paymentId);
        }

        if (!CURRENCY_INR.equalsIgnoreCase(payment.getCurrency())) {
            throw new BadRequestException("Unsupported payment currency: " + payment.getCurrency());
        }

        int expectedAmount = planService.calculateAmountInr(
                payment.getPlan(),
                payment.getBillingCycle().name());
        if (!Integer.valueOf(expectedAmount).equals(payment.getAmountInr()) || expectedAmount <= 0) {
            throw new BadRequestException("Order amount mismatch against current plan pricing.");
        }

        boolean validSignature = gatewayClient.verifyPaymentSignature(
                payment.getGatewayOrderId(),
                paymentId,
                request.getGatewaySignature().trim(),
                payment.getProviderMode());

        if (!validSignature) {
            payment.setStatus(PaymentStatus.FAILED);
            payment.setFailureReason("Invalid payment signature verification failed");
            paymentRepository.save(payment);
            throw new BadRequestException("Invalid payment signature. Subscription remains inactive.");
        }

        payment.setGatewayPaymentId(paymentId);
        payment.setGatewaySignature(request.getGatewaySignature().trim());
        payment.setStatus(PaymentStatus.SUCCESS);
        payment.setPaymentMethod(
                request.getPaymentMethod() != null && !request.getPaymentMethod().isBlank()
                        ? request.getPaymentMethod().trim()
                        : payment.getProviderMode());
        payment.setFailureReason(null);
        payment.setPaidAt(Instant.now());

        Payment savedPayment = paymentRepository.save(payment);

        Subscription activatedSub = subscriptionService.activateSubscriptionAfterPayment(
                payment.getSubscription(),
                "Activated after verified payment (" + paymentId + ")");

        Invoice invoice = invoiceService.createInvoiceForVerifiedPayment(savedPayment);

        return new PaymentVerificationResponse(
                PaymentResponse.from(savedPayment),
                SubscriptionResponse.from(activatedSub),
                InvoiceResponse.from(invoice));
    }

    @Transactional
    public PaymentResponse recordPaymentFailure(String email, PaymentFailureRequest request) {
        User user = userService.getByEmailOrThrow(email);
        Payment payment = paymentRepository.findByGatewayOrderId(request.getGatewayOrderId().trim())
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Payment order not found: " + request.getGatewayOrderId()));

        if (!payment.getUser().getId().equals(user.getId())) {
            throw new AccessDeniedException("You do not have permission to update this payment order.");
        }

        if (payment.getStatus() == PaymentStatus.SUCCESS || payment.getStatus() == PaymentStatus.CAPTURED) {
            throw new DuplicateResourceException("Verified successful payments cannot be marked as failed.");
        }

        payment.setStatus(request.isCancelled() ? PaymentStatus.CANCELLED : PaymentStatus.FAILED);
        payment.setFailureReason(
                request.getReason() != null && !request.getReason().isBlank()
                        ? request.getReason().trim()
                        : (request.isCancelled() ? "Checkout cancelled by user" : "Payment failed at gateway"));

        return PaymentResponse.from(paymentRepository.save(payment));
    }

    private Subscription resolveTargetSubscription(String email, CreatePaymentOrderRequest request) {
        if (request.getSubscriptionId() != null) {
            return subscriptionService.getOwnedSubscriptionOrThrow(email, request.getSubscriptionId());
        }
        if (request.getPlanId() == null) {
            throw new BadRequestException("Either subscriptionId or planId is required to create a payment order.");
        }
        BillingCycle cycle = request.getBillingCycle() != null ? request.getBillingCycle() : BillingCycle.MONTHLY;
        Plan plan = planService.getEntityById(request.getPlanId());
        if (planService.calculateAmountInr(plan, cycle.name()) <= 0) {
            throw new BadRequestException("Free plans do not require a payment order.");
        }
        CreateSubscriptionRequest createReq = new CreateSubscriptionRequest();
        createReq.setPlanId(request.getPlanId());
        createReq.setBillingCycle(cycle);

        SubscriptionResponse created = subscriptionService.createSubscription(email, createReq);
        return subscriptionService.getOwnedSubscriptionOrThrow(email, created.getId());
    }
}
