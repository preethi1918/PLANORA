package com.planora.dto.admin;

import com.planora.entity.Payment;
import java.time.Instant;

public class AdminTransactionSummary {

    private Long id;
    private String transactionId;
    private String customerName;
    private String customerEmail;
    private String planName;
    private String billingCycle;
    private Integer amountInr;
    private String status;
    private String paymentMethod;
    private Instant paidAt;
    private Instant createdAt;

    public static AdminTransactionSummary from(Payment payment) {
        AdminTransactionSummary dto = new AdminTransactionSummary();
        dto.setId(payment.getId());
        dto.setTransactionId(
                payment.getGatewayPaymentId() != null && !payment.getGatewayPaymentId().isBlank()
                        ? payment.getGatewayPaymentId()
                        : payment.getGatewayOrderId());
        dto.setCustomerName(payment.getUser().getFullName());
        dto.setCustomerEmail(payment.getUser().getEmail());
        dto.setPlanName(payment.getPlan().getName());
        dto.setBillingCycle(payment.getBillingCycle().name());
        dto.setAmountInr(payment.getAmountInr());
        dto.setStatus(payment.getStatus().name());
        dto.setPaymentMethod(payment.getPaymentMethod());
        dto.setPaidAt(payment.getPaidAt());
        dto.setCreatedAt(payment.getCreatedAt());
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

    public String getCustomerName() {
        return customerName;
    }

    public void setCustomerName(String customerName) {
        this.customerName = customerName;
    }

    public String getCustomerEmail() {
        return customerEmail;
    }

    public void setCustomerEmail(String customerEmail) {
        this.customerEmail = customerEmail;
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
