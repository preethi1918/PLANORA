package com.planora.controller;

import com.planora.dto.ApiResponse;
import com.planora.dto.subscription.CreateSubscriptionRequest;
import com.planora.dto.subscription.MySubscriptionsOverviewResponse;
import com.planora.dto.subscription.PlanChangeRequest;
import com.planora.dto.subscription.SubscriptionResponse;
import com.planora.exception.UnauthorizedException;
import com.planora.service.SubscriptionService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/subscriptions")
public class SubscriptionController {

    private final SubscriptionService subscriptionService;

    public SubscriptionController(SubscriptionService subscriptionService) {
        this.subscriptionService = subscriptionService;
    }

    @PostMapping
    public ResponseEntity<ApiResponse<SubscriptionResponse>> createSubscription(
            Authentication authentication,
            @Valid @RequestBody CreateSubscriptionRequest request) {
        String email = requireAuthenticatedEmail(authentication);
        SubscriptionResponse created = subscriptionService.createSubscription(email, request);
        String message = "ACTIVE".equals(created.getStatus())
                ? "Subscription activated successfully"
                : "Subscription order created; awaiting verified payment";
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok(message, created));
    }

    @GetMapping("/my")
    public ResponseEntity<ApiResponse<MySubscriptionsOverviewResponse>> getMySubscriptions(
            Authentication authentication) {
        String email = requireAuthenticatedEmail(authentication);
        return ResponseEntity.ok(ApiResponse.ok(subscriptionService.getMySubscriptions(email)));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<SubscriptionResponse>> getSubscriptionById(
            Authentication authentication,
            @PathVariable Long id) {
        String email = requireAuthenticatedEmail(authentication);
        return ResponseEntity.ok(ApiResponse.ok(subscriptionService.getSubscriptionById(email, id)));
    }

    @PutMapping("/{id}/upgrade")
    public ResponseEntity<ApiResponse<SubscriptionResponse>> upgradeSubscription(
            Authentication authentication,
            @PathVariable Long id,
            @Valid @RequestBody PlanChangeRequest request) {
        String email = requireAuthenticatedEmail(authentication);
        SubscriptionResponse upgraded = subscriptionService.upgradeSubscription(email, id, request);
        return ResponseEntity.ok(ApiResponse.ok(
                "Upgrade order initiated; awaiting verified payment",
                upgraded));
    }

    @PutMapping("/{id}/downgrade")
    public ResponseEntity<ApiResponse<SubscriptionResponse>> downgradeSubscription(
            Authentication authentication,
            @PathVariable Long id,
            @Valid @RequestBody PlanChangeRequest request) {
        String email = requireAuthenticatedEmail(authentication);
        SubscriptionResponse downgraded = subscriptionService.downgradeSubscription(email, id, request);
        return ResponseEntity.ok(ApiResponse.ok("Subscription downgraded successfully", downgraded));
    }

    @PutMapping("/{id}/cancel")
    public ResponseEntity<ApiResponse<SubscriptionResponse>> cancelSubscription(
            Authentication authentication,
            @PathVariable Long id) {
        String email = requireAuthenticatedEmail(authentication);
        SubscriptionResponse cancelled = subscriptionService.cancelSubscription(email, id);
        return ResponseEntity.ok(ApiResponse.ok("Subscription cancelled successfully", cancelled));
    }

    private String requireAuthenticatedEmail(Authentication authentication) {
        if (authentication == null || !authentication.isAuthenticated() || authentication.getName() == null) {
            throw new UnauthorizedException("Authentication is required.");
        }
        return authentication.getName();
    }
}
