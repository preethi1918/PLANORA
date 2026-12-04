package com.planora.dto.admin;

import com.planora.entity.RoleName;
import com.planora.entity.User;
import java.time.Instant;
import java.util.List;

public class AdminUserSummaryResponse {

    private Long id;
    private String fullName;
    private String email;
    private String company;
    private String jobTitle;
    private String status;
    private String role;
    private List<String> roles;
    private String activePlanName;
    private long subscriptionCount;
    private long totalSpentInr;
    private Instant createdAt;

    public static AdminUserSummaryResponse from(
            User user,
            String activePlanName,
            long subscriptionCount,
            long totalSpentInr) {
        AdminUserSummaryResponse dto = new AdminUserSummaryResponse();
        dto.setId(user.getId());
        dto.setFullName(user.getFullName());
        dto.setEmail(user.getEmail());
        dto.setCompany(user.getCompany());
        dto.setJobTitle(user.getJobTitle());
        dto.setStatus(user.getStatus().name());
        List<String> roleNames = user.getRoles().stream()
                .map(r -> r.getName().name())
                .sorted()
                .toList();
        dto.setRoles(roleNames);
        boolean isAdmin = user.getRoles().stream().anyMatch(r -> r.getName() == RoleName.ROLE_ADMIN);
        dto.setRole(isAdmin ? "ADMIN" : "USER");
        dto.setActivePlanName(activePlanName);
        dto.setSubscriptionCount(subscriptionCount);
        dto.setTotalSpentInr(totalSpentInr);
        dto.setCreatedAt(user.getCreatedAt());
        return dto;
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getFullName() {
        return fullName;
    }

    public void setFullName(String fullName) {
        this.fullName = fullName;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public String getCompany() {
        return company;
    }

    public void setCompany(String company) {
        this.company = company;
    }

    public String getJobTitle() {
        return jobTitle;
    }

    public void setJobTitle(String jobTitle) {
        this.jobTitle = jobTitle;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public String getRole() {
        return role;
    }

    public void setRole(String role) {
        this.role = role;
    }

    public List<String> getRoles() {
        return roles;
    }

    public void setRoles(List<String> roles) {
        this.roles = roles;
    }

    public String getActivePlanName() {
        return activePlanName;
    }

    public void setActivePlanName(String activePlanName) {
        this.activePlanName = activePlanName;
    }

    public long getSubscriptionCount() {
        return subscriptionCount;
    }

    public void setSubscriptionCount(long subscriptionCount) {
        this.subscriptionCount = subscriptionCount;
    }

    public long getTotalSpentInr() {
        return totalSpentInr;
    }

    public void setTotalSpentInr(long totalSpentInr) {
        this.totalSpentInr = totalSpentInr;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(Instant createdAt) {
        this.createdAt = createdAt;
    }
}
