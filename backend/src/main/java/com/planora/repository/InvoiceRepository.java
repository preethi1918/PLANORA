package com.planora.repository;

import com.planora.entity.Invoice;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface InvoiceRepository extends JpaRepository<Invoice, Long> {

    List<Invoice> findByUserIdOrderByIssuedAtDesc(Long userId);

    Optional<Invoice> findByPaymentId(Long paymentId);
}
