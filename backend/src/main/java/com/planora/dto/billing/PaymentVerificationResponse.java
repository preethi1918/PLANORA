package com.planora.dto.billing;

import com.planora.dto.subscription.SubscriptionResponse;

public class PaymentVerificationResponse {

    private PaymentResponse payment;
    private SubscriptionResponse subscription;
    private InvoiceResponse invoice;

    public PaymentVerificationResponse() {}

    public PaymentVerificationResponse(
            PaymentResponse payment,
            SubscriptionResponse subscription,
            InvoiceResponse invoice) {
        this.payment = payment;
        this.subscription = subscription;
        this.invoice = invoice;
    }

    public PaymentResponse getPayment() {
        return payment;
    }

    public void setPayment(PaymentResponse payment) {
        this.payment = payment;
    }

    public SubscriptionResponse getSubscription() {
        return subscription;
    }

    public void setSubscription(SubscriptionResponse subscription) {
        this.subscription = subscription;
    }

    public InvoiceResponse getInvoice() {
        return invoice;
    }

    public void setInvoice(InvoiceResponse invoice) {
        this.invoice = invoice;
    }
}

