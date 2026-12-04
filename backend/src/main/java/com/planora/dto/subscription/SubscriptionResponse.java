package com.planora.dto.subscription;

import com.planora.dto.plan.PlanResponse;
import com.planora.entity.Subscription;
import java.time.Instant;

public class SubscriptionResponse {

    private Long id;
    private Long userId;
    private String userEmail;
    private String userName;
    private PlanResponse plan;
    private String billingCycle;
    private String status;
    private Integer amountInr;
    private Instant startDate;
    private Instant endDate;
    private Instant nextBillingDate;
    private Instant cancelledAt;
    private boolean autoRenew;
    private Instant createdAt;

    public static SubscriptionResponse from(Subscription s) {
        SubscriptionResponse dto = new SubscriptionResponse();
        dto.setId(s.getId());
        dto.setUserId(s.getUser().getId());
        dto.setUserEmail(s.getUser().getEmail());
        dto.setUserName(s.getUser().getFullName());
        dto.setPlan(PlanResponse.from(s.getPlan()));
        dto.setBillingCycle(s.getBillingCycle().name());
        dto.setStatus(s.getStatus().name());
        dto.setAmountInr(s.getAmountInr());
        dto.setStartDate(s.getStartDate());
        dto.setEndDate(s.getEndDate());
        dto.setNextBillingDate(s.getNextBillingDate());
        dto.setCancelledAt(s.getCancelledAt());
        dto.setAutoRenew(s.isAutoRenew());
        dto.setCreatedAt(s.getCreatedAt());
        return dto;
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public Long getUserId() {
        return userId;
    }

    public void setUserId(Long userId) {
        this.userId = userId;
    }

    public String getUserEmail() {
        return userEmail;
    }

    public void setUserEmail(String userEmail) {
        this.userEmail = userEmail;
    }

    public String getUserName() {
        return userName;
    }

    public void setUserName(String userName) {
        this.userName = userName;
    }

    public PlanResponse getPlan() {
        return plan;
    }

    public void setPlan(PlanResponse plan) {
        this.plan = plan;
    }

    public String getBillingCycle() {
        return billingCycle;
    }

    public void setBillingCycle(String billingCycle) {
        this.billingCycle = billingCycle;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public Integer getAmountInr() {
        return amountInr;
    }

    public void setAmountInr(Integer amountInr) {
        this.amountInr = amountInr;
    }

    public Instant getStartDate() {
        return startDate;
    }

    public void setStartDate(Instant startDate) {
        this.startDate = startDate;
    }

    public Instant getEndDate() {
        return endDate;
    }

    public void setEndDate(Instant endDate) {
        this.endDate = endDate;
    }

    public Instant getNextBillingDate() {
        return nextBillingDate;
    }

    public void setNextBillingDate(Instant nextBillingDate) {
        this.nextBillingDate = nextBillingDate;
    }

    public Instant getCancelledAt() {
        return cancelledAt;
    }

    public void setCancelledAt(Instant cancelledAt) {
        this.cancelledAt = cancelledAt;
    }

    public boolean isAutoRenew() {
        return autoRenew;
    }

    public void setAutoRenew(boolean autoRenew) {
        this.autoRenew = autoRenew;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(Instant createdAt) {
        this.createdAt = createdAt;
    }
}
