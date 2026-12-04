package com.planora.service;

import com.planora.dto.billing.PaymentResponse;
import com.planora.entity.Payment;
import com.planora.entity.PaymentStatus;
import com.planora.entity.User;
import com.planora.exception.BadRequestException;
import com.planora.exception.ResourceNotFoundException;
import com.planora.repository.PaymentRepository;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.time.format.DateTimeParseException;
import java.util.List;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class PaymentHistoryService {

    private final PaymentRepository paymentRepository;
    private final UserService userService;

    public PaymentHistoryService(PaymentRepository paymentRepository, UserService userService) {
        this.paymentRepository = paymentRepository;
        this.userService = userService;
    }

    @Transactional(readOnly = true)
    public List<PaymentResponse> getMyPayments(
            String email,
            PaymentStatus status,
            String fromDateStr,
            String toDateStr) {
        User user = userService.getByEmailOrThrow(email);
        Instant fromDate = parseDateStart(fromDateStr, "from");
        Instant toDate = parseDateEnd(toDateStr, "to");
        if (fromDate != null && toDate != null && fromDate.isAfter(toDate)) {
            throw new BadRequestException("'from' date cannot be after 'to' date.");
        }

        return paymentRepository
                .findUserPaymentsFiltered(user.getId(), status, fromDate, toDate)
                .stream()
                .map(PaymentResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public PaymentResponse getMyPaymentById(String email, Long paymentId) {
        if (paymentId == null || paymentId <= 0) {
            throw new BadRequestException("Payment ID must be a positive number.");
        }
        User user = userService.getByEmailOrThrow(email);
        Payment payment = paymentRepository.findById(paymentId)
                .orElseThrow(() -> new ResourceNotFoundException("Payment record not found with id: " + paymentId));

        if (!payment.getUser().getId().equals(user.getId())) {
            throw new AccessDeniedException("You do not have permission to access this payment record.");
        }
        return PaymentResponse.from(payment);
    }

    private Instant parseDateStart(String value, String paramName) {
        if (value == null || value.isBlank()) {
            return null;
        }
        try {
            return LocalDate.parse(value.trim()).atStartOfDay(ZoneOffset.UTC).toInstant();
        } catch (DateTimeParseException ex) {
            try {
                return Instant.parse(value.trim());
            } catch (DateTimeParseException ignored) {
                throw new BadRequestException("Invalid '" + paramName + "' date format. Use YYYY-MM-DD.");
            }
        }
    }

    private Instant parseDateEnd(String value, String paramName) {
        if (value == null || value.isBlank()) {
            return null;
        }
        try {
            return LocalDate.parse(value.trim())
                    .plusDays(1)
                    .atStartOfDay(ZoneOffset.UTC)
                    .minusNanos(1)
                    .toInstant();
        } catch (DateTimeParseException ex) {
            try {
                return Instant.parse(value.trim());
            } catch (DateTimeParseException ignored) {
                throw new BadRequestException("Invalid '" + paramName + "' date format. Use YYYY-MM-DD.");
            }
        }
    }
}
