package com.planora.dto.subscription;

import com.planora.entity.SubscriptionHistory;
import java.time.Instant;

public class SubscriptionHistoryResponse {

    private Long id;
    private Long subscriptionId;
    private String fromPlanCode;
    private String toPlanCode;
    private String fromStatus;
    private String toStatus;
    private String billingCycle;
    private String action;
    private String note;
    private Instant effectiveDate;

    public static SubscriptionHistoryResponse from(SubscriptionHistory h) {
        SubscriptionHistoryResponse dto = new SubscriptionHistoryResponse();
        dto.setId(h.getId());
        dto.setSubscriptionId(h.getSubscription().getId());
        dto.setFromPlanCode(h.getFromPlanCode());
        dto.setToPlanCode(h.getToPlanCode());
        dto.setFromStatus(h.getFromStatus() != null ? h.getFromStatus().name() : null);
        dto.setToStatus(h.getToStatus().name());
        dto.setBillingCycle(h.getBillingCycle().name());
        dto.setAction(h.getAction().name());
        dto.setNote(h.getNote());
        dto.setEffectiveDate(h.getEffectiveDate());
        return dto;
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public Long getSubscriptionId() {
        return subscriptionId;
    }

    public void setSubscriptionId(Long subscriptionId) {
        this.subscriptionId = subscriptionId;
    }

    public String getFromPlanCode() {
        return fromPlanCode;
    }

    public void setFromPlanCode(String fromPlanCode) {
        this.fromPlanCode = fromPlanCode;
    }

    public String getToPlanCode() {
        return toPlanCode;
    }

    public void setToPlanCode(String toPlanCode) {
        this.toPlanCode = toPlanCode;
    }

    public String getFromStatus() {
        return fromStatus;
    }

    public void setFromStatus(String fromStatus) {
        this.fromStatus = fromStatus;
    }

    public String getToStatus() {
        return toStatus;
    }

    public void setToStatus(String toStatus) {
        this.toStatus = toStatus;
    }

    public String getBillingCycle() {
        return billingCycle;
    }

    public void setBillingCycle(String billingCycle) {
        this.billingCycle = billingCycle;
    }

    public String getAction() {
        return action;
    }

    public void setAction(String action) {
        this.action = action;
    }

    public String getNote() {
        return note;
    }

    public void setNote(String note) {
        this.note = note;
    }

    public Instant getEffectiveDate() {
        return effectiveDate;
    }

    public void setEffectiveDate(Instant effectiveDate) {
        this.effectiveDate = effectiveDate;
    }
}
