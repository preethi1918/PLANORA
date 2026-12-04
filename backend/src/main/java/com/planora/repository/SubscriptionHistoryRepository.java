package com.planora.repository;

import com.planora.entity.SubscriptionHistory;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface SubscriptionHistoryRepository extends JpaRepository<SubscriptionHistory, Long> {
    List<SubscriptionHistory> findByUserIdOrderByCreatedAtDesc(Long userId);

    List<SubscriptionHistory> findBySubscriptionIdOrderByCreatedAtDesc(Long subscriptionId);
}
