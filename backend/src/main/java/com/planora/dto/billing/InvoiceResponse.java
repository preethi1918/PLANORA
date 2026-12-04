package com.planora.dto.billing;

import com.planora.entity.Invoice;
import java.time.Instant;

public class InvoiceResponse {

    private Long id;
    private String invoiceNumber;
    private Long subscriptionId;
    private Long paymentId;
    private String transactionId;
    private String planName;
    private String billingCycle;
    private Integer amountInr;
    private Integer taxInr;
    private Integer totalInr;
    private String status;
    private Instant issuedAt;

    public static InvoiceResponse from(Invoice inv) {
        InvoiceResponse dto = new InvoiceResponse();
        dto.setId(inv.getId());
        dto.setInvoiceNumber(inv.getInvoiceNumber());
        dto.setSubscriptionId(inv.getSubscription().getId());
        dto.setPaymentId(inv.getPayment().getId());
        dto.setTransactionId(
                inv.getPayment().getGatewayPaymentId() != null
                        ? inv.getPayment().getGatewayPaymentId()
                        : inv.getPayment().getGatewayOrderId());
        dto.setPlanName(inv.getPlanName());
        dto.setBillingCycle(inv.getBillingCycle().name());
        dto.setAmountInr(inv.getAmountInr());
        dto.setTaxInr(inv.getTaxInr());
        dto.setTotalInr(inv.getTotalInr());
        dto.setStatus(inv.getStatus().name());
        dto.setIssuedAt(inv.getIssuedAt());
        return dto;
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getInvoiceNumber() {
        return invoiceNumber;
    }

    public void setInvoiceNumber(String invoiceNumber) {
        this.invoiceNumber = invoiceNumber;
    }

    public Long getSubscriptionId() {
        return subscriptionId;
    }

    public void setSubscriptionId(Long subscriptionId) {
        this.subscriptionId = subscriptionId;
    }

    public Long getPaymentId() {
        return paymentId;
    }

    public void setPaymentId(Long paymentId) {
        this.paymentId = paymentId;
    }

    public String getTransactionId() {
        return transactionId;
    }

    public void setTransactionId(String transactionId) {
        this.transactionId = transactionId;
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

    public Integer getTaxInr() {
        return taxInr;
    }

    public void setTaxInr(Integer taxInr) {
        this.taxInr = taxInr;
    }

    public Integer getTotalInr() {
        return totalInr;
    }

    public void setTotalInr(Integer totalInr) {
        this.totalInr = totalInr;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public Instant getIssuedAt() {
        return issuedAt;
    }

    public void setIssuedAt(Instant issuedAt) {
        this.issuedAt = issuedAt;
    }
}
