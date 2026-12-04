package com.planora.dto.subscription;

import java.util.List;

public class MySubscriptionsOverviewResponse {

    private SubscriptionResponse activeSubscription;
    private List<SubscriptionResponse> subscriptions;
    private List<SubscriptionHistoryResponse> history;

    public MySubscriptionsOverviewResponse() {}

    public MySubscriptionsOverviewResponse(
            SubscriptionResponse activeSubscription,
            List<SubscriptionResponse> subscriptions,
            List<SubscriptionHistoryResponse> history) {
        this.activeSubscription = activeSubscription;
        this.subscriptions = subscriptions;
        this.history = history;
    }

    public SubscriptionResponse getActiveSubscription() {
        return activeSubscription;
    }

    public void setActiveSubscription(SubscriptionResponse activeSubscription) {
        this.activeSubscription = activeSubscription;
    }

    public List<SubscriptionResponse> getSubscriptions() {
        return subscriptions;
    }

    public void setSubscriptions(List<SubscriptionResponse> subscriptions) {
        this.subscriptions = subscriptions;
    }

    public List<SubscriptionHistoryResponse> getHistory() {
        return history;
    }

    public void setHistory(List<SubscriptionHistoryResponse> history) {
        this.history = history;
    }
}
