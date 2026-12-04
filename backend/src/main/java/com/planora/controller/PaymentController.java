package com.planora.controller;

import com.planora.dto.ApiResponse;
import com.planora.dto.billing.CreatePaymentOrderRequest;
import com.planora.dto.billing.PaymentFailureRequest;
import com.planora.dto.billing.PaymentOrderResponse;
import com.planora.dto.billing.PaymentResponse;
import com.planora.dto.billing.PaymentVerificationResponse;
import com.planora.dto.billing.VerifyPaymentRequest;
import com.planora.entity.PaymentStatus;
import com.planora.exception.UnauthorizedException;
import com.planora.service.PaymentCheckoutService;
import com.planora.service.PaymentHistoryService;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/payments")
public class PaymentController {

    private final PaymentHistoryService paymentHistoryService;
    private final PaymentCheckoutService paymentCheckoutService;

    public PaymentController(
            PaymentHistoryService paymentHistoryService,
            PaymentCheckoutService paymentCheckoutService) {
        this.paymentHistoryService = paymentHistoryService;
        this.paymentCheckoutService = paymentCheckoutService;
    }

    @PostMapping("/create-order")
    public ResponseEntity<ApiResponse<PaymentOrderResponse>> createOrder(
            Authentication authentication,
            @Valid @RequestBody CreatePaymentOrderRequest request) {
        String email = requireAuthenticatedEmail(authentication);
        PaymentOrderResponse order = paymentCheckoutService.createPaymentOrder(email, request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Payment order created successfully", order));
    }

    @PostMapping("/verify")
    public ResponseEntity<ApiResponse<PaymentVerificationResponse>> verifyPayment(
            Authentication authentication,
            @Valid @RequestBody VerifyPaymentRequest request) {
        String email = requireAuthenticatedEmail(authentication);
        PaymentVerificationResponse verified = paymentCheckoutService.verifyPayment(email, request);
        return ResponseEntity.ok(ApiResponse.ok(
                "Payment verified and subscription activated",
                verified));
    }

    @PostMapping("/fail")
    public ResponseEntity<ApiResponse<PaymentResponse>> recordFailure(
            Authentication authentication,
            @Valid @RequestBody PaymentFailureRequest request) {
        String email = requireAuthenticatedEmail(authentication);
        PaymentResponse updated = paymentCheckoutService.recordPaymentFailure(email, request);
        return ResponseEntity.ok(ApiResponse.ok("Payment status updated", updated));
    }

    @GetMapping("/my")
    public ResponseEntity<ApiResponse<List<PaymentResponse>>> getMyPayments(
            Authentication authentication,
            @RequestParam(required = false) PaymentStatus status,
            @RequestParam(required = false) String from,
            @RequestParam(required = false) String to) {
        String email = requireAuthenticatedEmail(authentication);
        List<PaymentResponse> payments = paymentHistoryService.getMyPayments(email, status, from, to);
        return ResponseEntity.ok(ApiResponse.ok(payments));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<PaymentResponse>> getMyPaymentById(
            Authentication authentication,
            @PathVariable Long id) {
        String email = requireAuthenticatedEmail(authentication);
        return ResponseEntity.ok(ApiResponse.ok(paymentHistoryService.getMyPaymentById(email, id)));
    }

    private String requireAuthenticatedEmail(Authentication authentication) {
        if (authentication == null || !authentication.isAuthenticated() || authentication.getName() == null) {
            throw new UnauthorizedException("Authentication is required.");
        }
        return authentication.getName();
    }
}
