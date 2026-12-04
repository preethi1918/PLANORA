package com.planora.service;

import com.planora.dto.admin.AdminDashboardSummaryResponse;
import com.planora.dto.admin.AdminTransactionSummary;
import com.planora.entity.BillingCycle;
import com.planora.entity.PaymentStatus;
import com.planora.entity.Subscription;
import com.planora.entity.SubscriptionStatus;
import com.planora.entity.UserStatus;
import com.planora.repository.PaymentRepository;
import com.planora.repository.SubscriptionRepository;
import com.planora.repository.UserRepository;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AdminDashboardService {

    private static final List<PaymentStatus> SUCCESS_PAYMENT_STATUSES =
            List.of(PaymentStatus.SUCCESS, PaymentStatus.CAPTURED);
    private static final List<PaymentStatus> FAILED_PAYMENT_STATUSES =
            List.of(PaymentStatus.FAILED, PaymentStatus.CANCELLED);

    private final UserRepository userRepository;
    private final SubscriptionRepository subscriptionRepository;
    private final PaymentRepository paymentRepository;

    public AdminDashboardService(
            UserRepository userRepository,
            SubscriptionRepository subscriptionRepository,
            PaymentRepository paymentRepository) {
        this.userRepository = userRepository;
        this.subscriptionRepository = subscriptionRepository;
        this.paymentRepository = paymentRepository;
    }

    @Transactional(readOnly = true)
    public AdminDashboardSummaryResponse getDashboardSummary() {
        AdminDashboardSummaryResponse summary = new AdminDashboardSummaryResponse();

        summary.setTotalUsers(userRepository.count());
        summary.setActiveUsers(userRepository.countByStatus(UserStatus.ACTIVE));
        summary.setSuspendedUsers(userRepository.countByStatus(UserStatus.SUSPENDED));

        summary.setTotalSubscriptions(subscriptionRepository.count());
        List<Subscription> activeSubs = subscriptionRepository.findByStatus(SubscriptionStatus.ACTIVE);
        summary.setActiveSubscriptions(activeSubs.size());
        summary.setPendingSubscriptions(subscriptionRepository.countByStatus(SubscriptionStatus.PENDING));
        summary.setCancelledSubscriptions(subscriptionRepository.countByStatus(SubscriptionStatus.CANCELLED));
        summary.setExpiredSubscriptions(subscriptionRepository.countByStatus(SubscriptionStatus.EXPIRED));

        long mrr = 0L;
        for (Subscription sub : activeSubs) {
            if (sub.getAmountInr() == null || sub.getAmountInr() <= 0) {
                continue;
            }
            if (sub.getBillingCycle() == BillingCycle.YEARLY) {
                mrr += sub.getPlan().getYearlyMonthlyEquivalentInr();
            } else {
                mrr += sub.getAmountInr();
            }
        }
        summary.setMonthlyRecurringRevenueInr(mrr);

        summary.setTotalPayments(paymentRepository.count());
        summary.setSuccessfulPayments(paymentRepository.countByStatusIn(SUCCESS_PAYMENT_STATUSES));
        summary.setFailedPayments(paymentRepository.countByStatusIn(FAILED_PAYMENT_STATUSES));
        summary.setTotalRevenueInr(paymentRepository.sumSuccessfulRevenueInr());

        List<AdminTransactionSummary> recent = paymentRepository.findTop10ByOrderByCreatedAtDesc()
                .stream()
                .map(AdminTransactionSummary::from)
                .toList();
        summary.setRecentTransactions(recent);

        return summary;
    }
}
