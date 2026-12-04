package com.planora.dto.admin;

import com.planora.dto.billing.PaymentResponse;
import com.planora.dto.subscription.SubscriptionResponse;
import java.util.List;

public class AdminUserDetailsResponse {

    private AdminUserSummaryResponse user;
    private List<SubscriptionResponse> subscriptions;
    private List<PaymentResponse> payments;

    public AdminUserDetailsResponse(
            AdminUserSummaryResponse user,
            List<SubscriptionResponse> subscriptions,
            List<PaymentResponse> payments) {
        this.user = user;
        this.subscriptions = subscriptions;
        this.payments = payments;
    }

    public AdminUserSummaryResponse getUser() {
        return user;
    }

    public void setUser(AdminUserSummaryResponse user) {
        this.user = user;
    }

    public List<SubscriptionResponse> getSubscriptions() {
        return subscriptions;
    }

    public void setSubscriptions(List<SubscriptionResponse> subscriptions) {
        this.subscriptions = subscriptions;
    }

    public List<PaymentResponse> getPayments() {
        return payments;
    }

    public void setPayments(List<PaymentResponse> payments) {
        this.payments = payments;
    }
}
