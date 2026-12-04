package com.planora.dto.admin;

import java.util.List;

public class AdminDashboardSummaryResponse {

    private long totalUsers;
    private long activeUsers;
    private long suspendedUsers;
    private long totalSubscriptions;
    private long activeSubscriptions;
    private long pendingSubscriptions;
    private long cancelledSubscriptions;
    private long expiredSubscriptions;
    private long totalPayments;
    private long successfulPayments;
    private long failedPayments;
    private long totalRevenueInr;
    private long monthlyRecurringRevenueInr;
    private List<AdminTransactionSummary> recentTransactions;

    public long getTotalUsers() {
        return totalUsers;
    }

    public void setTotalUsers(long totalUsers) {
        this.totalUsers = totalUsers;
    }

    public long getActiveUsers() {
        return activeUsers;
    }

    public void setActiveUsers(long activeUsers) {
        this.activeUsers = activeUsers;
    }

    public long getSuspendedUsers() {
        return suspendedUsers;
    }

    public void setSuspendedUsers(long suspendedUsers) {
        this.suspendedUsers = suspendedUsers;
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

    public long getPendingSubscriptions() {
        return pendingSubscriptions;
    }

    public void setPendingSubscriptions(long pendingSubscriptions) {
        this.pendingSubscriptions = pendingSubscriptions;
    }

    public long getCancelledSubscriptions() {
        return cancelledSubscriptions;
    }

    public void setCancelledSubscriptions(long cancelledSubscriptions) {
        this.cancelledSubscriptions = cancelledSubscriptions;
    }

    public long getExpiredSubscriptions() {
        return expiredSubscriptions;
    }

    public void setExpiredSubscriptions(long expiredSubscriptions) {
        this.expiredSubscriptions = expiredSubscriptions;
    }

    public long getTotalPayments() {
        return totalPayments;
    }

    public void setTotalPayments(long totalPayments) {
        this.totalPayments = totalPayments;
    }

    public long getSuccessfulPayments() {
        return successfulPayments;
    }

    public void setSuccessfulPayments(long successfulPayments) {
        this.successfulPayments = successfulPayments;
    }

    public long getFailedPayments() {
        return failedPayments;
    }

    public void setFailedPayments(long failedPayments) {
        this.failedPayments = failedPayments;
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

    public List<AdminTransactionSummary> getRecentTransactions() {
        return recentTransactions;
    }

    public void setRecentTransactions(List<AdminTransactionSummary> recentTransactions) {
        this.recentTransactions = recentTransactions;
    }
}
