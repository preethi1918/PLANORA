package com.planora.dto.admin;

import java.util.List;

public class AdminAnalyticsResponse {

    private long totalRevenueInr;
    private long monthlyRecurringRevenueInr;
    private long averageOrderValueInr;
    private double paymentSuccessRatePercent;
    private long totalPlans;
    private long activePlans;
    private long totalSubscriptions;
    private long activeSubscriptions;
    private List<PlanAnalyticsItem> planBreakdown;
    private List<PaymentStatusAnalyticsItem> paymentStatusBreakdown;

    public static class PlanAnalyticsItem {

        private Long planId;
        private String planCode;
        private String planName;
        private boolean active;
        private long activeSubscriptions;
        private long totalSubscriptions;
        private long estimatedMrrInr;
        private long verifiedRevenueInr;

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

        public boolean isActive() {
            return active;
        }

        public void setActive(boolean active) {
            this.active = active;
        }

        public long getActiveSubscriptions() {
            return activeSubscriptions;
        }

        public void setActiveSubscriptions(long activeSubscriptions) {
            this.activeSubscriptions = activeSubscriptions;
        }

        public long getTotalSubscriptions() {
            return totalSubscriptions;
        }

        public void setTotalSubscriptions(long totalSubscriptions) {
            this.totalSubscriptions = totalSubscriptions;
        }

        public long getEstimatedMrrInr() {
            return estimatedMrrInr;
        }

        public void setEstimatedMrrInr(long estimatedMrrInr) {
            this.estimatedMrrInr = estimatedMrrInr;
        }

        public long getVerifiedRevenueInr() {
            return verifiedRevenueInr;
        }

        public void setVerifiedRevenueInr(long verifiedRevenueInr) {
            this.verifiedRevenueInr = verifiedRevenueInr;
        }
    }

    public static class PaymentStatusAnalyticsItem {

        private String status;
        private long count;
        private long totalAmountInr;

        public PaymentStatusAnalyticsItem() {}

        public PaymentStatusAnalyticsItem(String status, long count, long totalAmountInr) {
            this.status = status;
            this.count = count;
            this.totalAmountInr = totalAmountInr;
        }

        public String getStatus() {
            return status;
        }

        public void setStatus(String status) {
            this.status = status;
        }

        public long getCount() {
            return count;
        }

        public void setCount(long count) {
            this.count = count;
        }

        public long getTotalAmountInr() {
            return totalAmountInr;
        }

        public void setTotalAmountInr(long totalAmountInr) {
            this.totalAmountInr = totalAmountInr;
        }
    }

    public long getTotalRevenueInr() {
        return totalRevenueInr;
    }

    public void setTotalRevenueInr(long totalRevenueInr) {
        this.totalRevenueInr = totalRevenueInr;
    }

    public long getMonthlyRecurringRevenueInr() {
        return monthlyRecurringRevenueInr;
    }

    public void setMonthlyRecurringRevenueInr(long monthlyRecurringRevenueInr) {
        this.monthlyRecurringRevenueInr = monthlyRecurringRevenueInr;
    }

    public long getAverageOrderValueInr() {
        return averageOrderValueInr;
    }

    public void setAverageOrderValueInr(long averageOrderValueInr) {
        this.averageOrderValueInr = averageOrderValueInr;
    }

    public double getPaymentSuccessRatePercent() {
        return paymentSuccessRatePercent;
    }

    public void setPaymentSuccessRatePercent(double paymentSuccessRatePercent) {
        this.paymentSuccessRatePercent = paymentSuccessRatePercent;
    }

    public long getTotalPlans() {
        return totalPlans;
    }

    public void setTotalPlans(long totalPlans) {
        this.totalPlans = totalPlans;
    }

    public long getActivePlans() {
        return activePlans;
    }

    public void setActivePlans(long activePlans) {
        this.activePlans = activePlans;
    }

    public long getTotalSubscriptions() {
        return totalSubscriptions;
    }

    public void setTotalSubscriptions(long totalSubscriptions) {
        this.totalSubscriptions = totalSubscriptions;
    }

    public long getActiveSubscriptions() {
        return activeSubscriptions;
    }

    public void setActiveSubscriptions(long activeSubscriptions) {
        this.activeSubscriptions = activeSubscriptions;
    }

    public List<PlanAnalyticsItem> getPlanBreakdown() {
        return planBreakdown;
    }

    public void setPlanBreakdown(List<PlanAnalyticsItem> planBreakdown) {
        this.planBreakdown = planBreakdown;
    }

    public List<PaymentStatusAnalyticsItem> getPaymentStatusBreakdown() {
        return paymentStatusBreakdown;
    }

    public void setPaymentStatusBreakdown(List<PaymentStatusAnalyticsItem> paymentStatusBreakdown) {
        this.paymentStatusBreakdown = paymentStatusBreakdown;
    }
}
