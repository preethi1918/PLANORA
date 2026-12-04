package com.planora.controller;

import com.planora.dto.ApiResponse;
import com.planora.dto.admin.AdminAnalyticsResponse;
import com.planora.dto.admin.AdminDashboardSummaryResponse;
import com.planora.dto.admin.AdminUserDetailsResponse;
import com.planora.dto.admin.AdminUserSummaryResponse;
import com.planora.dto.admin.PagedResponse;
import com.planora.dto.admin.PlanAvailabilityRequest;
import com.planora.dto.admin.UpdateUserStatusRequest;
import com.planora.dto.plan.PlanRequest;
import com.planora.dto.plan.PlanResponse;
import com.planora.dto.subscription.SubscriptionResponse;
import com.planora.entity.SubscriptionStatus;
import com.planora.entity.UserStatus;
import com.planora.service.AdminDashboardService;
import com.planora.service.AdminPlanAndAnalyticsService;
import com.planora.service.AdminUserService;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin")
@PreAuthorize("hasRole('ADMIN')")
public class AdminController {

    private final AdminDashboardService adminDashboardService;
    private final AdminUserService adminUserService;
    private final AdminPlanAndAnalyticsService adminPlanAndAnalyticsService;

    public AdminController(
            AdminDashboardService adminDashboardService,
            AdminUserService adminUserService,
            AdminPlanAndAnalyticsService adminPlanAndAnalyticsService) {
        this.adminDashboardService = adminDashboardService;
        this.adminUserService = adminUserService;
        this.adminPlanAndAnalyticsService = adminPlanAndAnalyticsService;
    }

    @GetMapping("/dashboard")
    public ResponseEntity<ApiResponse<AdminDashboardSummaryResponse>> getDashboard() {
        return ResponseEntity.ok(ApiResponse.ok(adminDashboardService.getDashboardSummary()));
    }

    @GetMapping("/users")
    public ResponseEntity<ApiResponse<PagedResponse<AdminUserSummaryResponse>>> listUsers(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) UserStatus status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ResponseEntity.ok(ApiResponse.ok(adminUserService.listUsers(search, status, page, size)));
    }

    @GetMapping("/users/{id}")
    public ResponseEntity<ApiResponse<AdminUserDetailsResponse>> getUserDetails(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok(adminUserService.getUserDetails(id)));
    }

    @PutMapping("/users/{id}/status")
    public ResponseEntity<ApiResponse<AdminUserSummaryResponse>> updateUserStatus(
            Authentication authentication,
            @PathVariable Long id,
            @Valid @RequestBody UpdateUserStatusRequest request) {
        return ResponseEntity.ok(ApiResponse.ok(
                "User status updated",
                adminUserService.updateUserStatus(authentication.getName(), id, request)));
    }

    @GetMapping("/plans")
    public ResponseEntity<ApiResponse<List<PlanResponse>>> listAllPlans() {
        return ResponseEntity.ok(ApiResponse.ok(adminPlanAndAnalyticsService.listAllPlans()));
    }

    @PostMapping("/plans")
    public ResponseEntity<ApiResponse<PlanResponse>> createPlan(@Valid @RequestBody PlanRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Pricing plan created", adminPlanAndAnalyticsService.createPlan(request)));
    }

    @PutMapping("/plans/{id}")
    public ResponseEntity<ApiResponse<PlanResponse>> updatePlan(
            @PathVariable Long id,
            @Valid @RequestBody PlanRequest request) {
        return ResponseEntity.ok(ApiResponse.ok(
                "Pricing plan updated",
                adminPlanAndAnalyticsService.updatePlan(id, request)));
    }

    @PatchMapping("/plans/{id}/availability")
    public ResponseEntity<ApiResponse<PlanResponse>> updatePlanAvailability(
            @PathVariable Long id,
            @Valid @RequestBody PlanAvailabilityRequest request) {
        return ResponseEntity.ok(ApiResponse.ok(
                "Plan availability updated",
                adminPlanAndAnalyticsService.updatePlanAvailability(id, request.getActive())));
    }

    @GetMapping("/subscriptions")
    public ResponseEntity<ApiResponse<PagedResponse<SubscriptionResponse>>> listSubscriptions(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) SubscriptionStatus status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ResponseEntity.ok(ApiResponse.ok(
                adminPlanAndAnalyticsService.listSubscriptions(search, status, page, size)));
    }

    @GetMapping("/analytics")
    public ResponseEntity<ApiResponse<AdminAnalyticsResponse>> getAnalytics() {
        return ResponseEntity.ok(ApiResponse.ok(adminPlanAndAnalyticsService.getAnalytics()));
    }
}
