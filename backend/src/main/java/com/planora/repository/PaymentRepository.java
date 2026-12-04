package com.planora.repository;

import com.planora.entity.Payment;
import com.planora.entity.PaymentStatus;
import jakarta.persistence.LockModeType;
import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface PaymentRepository extends JpaRepository<Payment, Long> {

    List<Payment> findByUserIdOrderByCreatedAtDesc(Long userId);

    Optional<Payment> findByGatewayOrderId(String gatewayOrderId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT p FROM Payment p WHERE p.gatewayOrderId = :gatewayOrderId")
    Optional<Payment> findLockedByGatewayOrderId(@Param("gatewayOrderId") String gatewayOrderId);

    List<Payment> findBySubscriptionIdAndStatusIn(Long subscriptionId, Collection<PaymentStatus> statuses);

    boolean existsByGatewayPaymentId(String gatewayPaymentId);

    long countByStatus(PaymentStatus status);

    long countByStatusIn(Collection<PaymentStatus> statuses);

    @Query("""
            SELECT COALESCE(SUM(p.amountInr), 0)
            FROM Payment p
            WHERE p.status IN (com.planora.entity.PaymentStatus.SUCCESS, com.planora.entity.PaymentStatus.CAPTURED)
            """)
    long sumSuccessfulRevenueInr();

    List<Payment> findTop10ByOrderByCreatedAtDesc();

    @Query("""
            SELECT p FROM Payment p
            WHERE p.user.id = :userId
              AND (:status IS NULL OR p.status = :status)
              AND (:fromDate IS NULL OR p.createdAt >= :fromDate)
              AND (:toDate IS NULL OR p.createdAt <= :toDate)
            ORDER BY p.createdAt DESC
            """)
    List<Payment> findUserPaymentsFiltered(
            @Param("userId") Long userId,
            @Param("status") PaymentStatus status,
            @Param("fromDate") Instant fromDate,
            @Param("toDate") Instant toDate);
}
