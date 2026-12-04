package com.planora.dto.billing;

import com.planora.entity.Payment;
import java.time.Instant;

public class PaymentResponse {

    private Long id;
    private String transactionId;
    private String gatewayOrderId;
    private String gatewayPaymentId;
    private Long subscriptionId;
    private Long planId;
    private String planCode;
    private String planName;
    private String billingCycle;
    private Integer amountInr;
    private String currency;
    private String status;
    private String paymentMethod;
    private String providerMode;
    private String failureReason;
    private Instant paidAt;
    private Instant createdAt;

    public static PaymentResponse from(Payment p) {
        PaymentResponse dto = new PaymentResponse();
        dto.setId(p.getId());
        dto.setGatewayOrderId(p.getGatewayOrderId());
        dto.setGatewayPaymentId(p.getGatewayPaymentId());
        dto.setTransactionId(
                p.getGatewayPaymentId() != null && !p.getGatewayPaymentId().isBlank()
                        ? p.getGatewayPaymentId()
                        : p.getGatewayOrderId());
        dto.setSubscriptionId(p.getSubscription().getId());
        dto.setPlanId(p.getPlan().getId());
        dto.setPlanCode(p.getPlan().getCode());
        dto.setPlanName(p.getPlan().getName());
        dto.setBillingCycle(p.getBillingCycle().name());
        dto.setAmountInr(p.getAmountInr());
        dto.setCurrency(p.getCurrency());
        dto.setStatus(p.getStatus().name());
        dto.setPaymentMethod(p.getPaymentMethod());
        dto.setProviderMode(p.getProviderMode());
        dto.setFailureReason(p.getFailureReason());
        dto.setPaidAt(p.getPaidAt());
        dto.setCreatedAt(p.getCreatedAt());
        return dto;
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getTransactionId() {
        return transactionId;
    }

    public void setTransactionId(String transactionId) {
        this.transactionId = transactionId;
    }

    public String getGatewayOrderId() {
        return gatewayOrderId;
    }

    public void setGatewayOrderId(String gatewayOrderId) {
        this.gatewayOrderId = gatewayOrderId;
    }

    public String getGatewayPaymentId() {
        return gatewayPaymentId;
    }

    public void setGatewayPaymentId(String gatewayPaymentId) {
        this.gatewayPaymentId = gatewayPaymentId;
    }

    public Long getSubscriptionId() {
        return subscriptionId;
    }

    public void setSubscriptionId(Long subscriptionId) {
        this.subscriptionId = subscriptionId;
    }

    public Long getPlanId() {
        return planId;
    }

    public void setPlanId(Long planId) {
        this.planId = planId;
    }

    public String getPlanCode() {
        return planCode;
    }

    public void setPlanCode(String planCode) {
        this.planCode = planCode;
    }

    public String getPlanName() {
        return planName;
    }

    public void setPlanName(String planName) {
        this.planName = planName;
    }

    public String getBillingCycle() {
        return billingCycle;
    }

    public void setBillingCycle(String billingCycle) {
        this.billingCycle = billingCycle;
    }

    public Integer getAmountInr() {
        return amountInr;
    }

    public void setAmountInr(Integer amountInr) {
        this.amountInr = amountInr;
    }

    public String getCurrency() {
        return currency;
    }

    public void setCurrency(String currency) {
        this.currency = currency;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public String getPaymentMethod() {
        return paymentMethod;
    }

    public void setPaymentMethod(String paymentMethod) {
        this.paymentMethod = paymentMethod;
    }

    public String getProviderMode() {
        return providerMode;
    }

    public void setProviderMode(String providerMode) {
        this.providerMode = providerMode;
    }

    public String getFailureReason() {
        return failureReason;
    }

    public void setFailureReason(String failureReason) {
        this.failureReason = failureReason;
    }

    public Instant getPaidAt() {
        return paidAt;
    }

    public void setPaidAt(Instant paidAt) {
        this.paidAt = paidAt;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(Instant createdAt) {
        this.createdAt = createdAt;
    }
}
