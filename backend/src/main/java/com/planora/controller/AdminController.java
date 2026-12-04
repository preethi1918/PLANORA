package com.planora.controller;

import com.planora.dto.ApiResponse;
import com.planora.dto.admin.AdminDashboardSummaryResponse;
import com.planora.dto.admin.AdminUserDetailsResponse;
import com.planora.dto.admin.AdminUserSummaryResponse;
import com.planora.dto.admin.PagedResponse;
import com.planora.dto.admin.UpdateUserStatusRequest;
import com.planora.entity.UserStatus;
import com.planora.service.AdminDashboardService;
import com.planora.service.AdminUserService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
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

    public AdminController(
            AdminDashboardService adminDashboardService,
            AdminUserService adminUserService) {
        this.adminDashboardService = adminDashboardService;
        this.adminUserService = adminUserService;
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
}
