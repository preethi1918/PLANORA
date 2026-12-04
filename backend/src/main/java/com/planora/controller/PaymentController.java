package com.planora.controller;

import com.planora.dto.ApiResponse;
import com.planora.dto.billing.PaymentResponse;
import com.planora.entity.PaymentStatus;
import com.planora.exception.UnauthorizedException;
import com.planora.service.PaymentHistoryService;
import java.util.List;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/payments")
public class PaymentController {

    private final PaymentHistoryService paymentHistoryService;

    public PaymentController(PaymentHistoryService paymentHistoryService) {
        this.paymentHistoryService = paymentHistoryService;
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
