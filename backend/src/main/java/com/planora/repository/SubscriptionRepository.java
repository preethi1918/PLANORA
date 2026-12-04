package com.planora.repository;

import com.planora.entity.Subscription;
import com.planora.entity.SubscriptionStatus;
import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface SubscriptionRepository extends JpaRepository<Subscription, Long> {

    List<Subscription> findByUserIdOrderByCreatedAtDesc(Long userId);

    Optional<Subscription> findFirstByUserIdAndStatusOrderByCreatedAtDesc(
            Long userId,
            SubscriptionStatus status);

    List<Subscription> findByUserIdAndStatus(Long userId, SubscriptionStatus status);

    long countByStatus(SubscriptionStatus status);

    List<Subscription> findByStatus(SubscriptionStatus status);

    List<Subscription> findTop5ByOrderByCreatedAtDesc();

    @Query("""
            SELECT s FROM Subscription s
            WHERE (:status IS NULL OR s.status = :status)
              AND (:search IS NULL OR LOWER(s.user.email) LIKE LOWER(CONCAT('%', :search, '%'))
                   OR LOWER(s.user.fullName) LIKE LOWER(CONCAT('%', :search, '%'))
                   OR LOWER(s.plan.name) LIKE LOWER(CONCAT('%', :search, '%')))
            """)
    Page<Subscription> searchSubscriptions(
            @Param("search") String search,
            @Param("status") SubscriptionStatus status,
            Pageable pageable);
}
