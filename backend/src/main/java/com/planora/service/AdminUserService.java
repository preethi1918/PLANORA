package com.planora.service;

import com.planora.dto.admin.AdminUserDetailsResponse;
import com.planora.dto.admin.AdminUserSummaryResponse;
import com.planora.dto.admin.PagedResponse;
import com.planora.dto.admin.UpdateUserStatusRequest;
import com.planora.dto.billing.PaymentResponse;
import com.planora.dto.subscription.SubscriptionResponse;
import com.planora.entity.Payment;
import com.planora.entity.PaymentStatus;
import com.planora.entity.RoleName;
import com.planora.entity.Subscription;
import com.planora.entity.SubscriptionStatus;
import com.planora.entity.User;
import com.planora.entity.UserStatus;
import com.planora.exception.BadRequestException;
import com.planora.exception.ResourceNotFoundException;
import com.planora.repository.PaymentRepository;
import com.planora.repository.SubscriptionRepository;
import com.planora.repository.UserRepository;
import java.util.List;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AdminUserService {

    private static final Logger log = LoggerFactory.getLogger(AdminUserService.class);

    private final UserRepository userRepository;
    private final SubscriptionRepository subscriptionRepository;
    private final PaymentRepository paymentRepository;
    private final UserService userService;

    public AdminUserService(
            UserRepository userRepository,
            SubscriptionRepository subscriptionRepository,
            PaymentRepository paymentRepository,
            UserService userService) {
        this.userRepository = userRepository;
        this.subscriptionRepository = subscriptionRepository;
        this.paymentRepository = paymentRepository;
        this.userService = userService;
    }

    @Transactional(readOnly = true)
    public PagedResponse<AdminUserSummaryResponse> listUsers(
            String search,
            UserStatus status,
            int page,
            int size) {
        int safePage = Math.max(0, page);
        int safeSize = Math.min(Math.max(1, size), 100);
        String normalizedSearch = (search == null || search.isBlank()) ? null : search.trim();

        Page<User> usersPage = userRepository.searchUsers(
                normalizedSearch,
                status,
                PageRequest.of(safePage, safeSize, Sort.by(Sort.Direction.DESC, "createdAt")));

        Page<AdminUserSummaryResponse> mapped = usersPage.map(this::toSummary);
        return PagedResponse.from(mapped);
    }

    @Transactional(readOnly = true)
    public AdminUserDetailsResponse getUserDetails(Long userId) {
        User user = getUserByIdOrThrow(userId);
        List<SubscriptionResponse> subscriptions = subscriptionRepository.findByUserIdOrderByCreatedAtDesc(user.getId())
                .stream()
                .map(SubscriptionResponse::from)
                .toList();
        List<PaymentResponse> payments = paymentRepository.findByUserIdOrderByCreatedAtDesc(user.getId())
                .stream()
                .map(PaymentResponse::from)
                .toList();
        return new AdminUserDetailsResponse(toSummary(user), subscriptions, payments);
    }

    @Transactional
    public AdminUserSummaryResponse updateUserStatus(
            String actorEmail,
            Long userId,
            UpdateUserStatusRequest request) {
        User actor = userService.getByEmailOrThrow(actorEmail);
        User target = getUserByIdOrThrow(userId);
        UserStatus nextStatus = request.getStatus();

        if (actor.getId().equals(target.getId()) && nextStatus == UserStatus.SUSPENDED) {
            throw new BadRequestException("You cannot suspend your own administrator account.");
        }

        boolean targetIsAdmin = target.getRoles().stream()
                .anyMatch(r -> r.getName() == RoleName.ROLE_ADMIN);
        if (targetIsAdmin && nextStatus == UserStatus.SUSPENDED && target.getStatus() == UserStatus.ACTIVE) {
            long activeAdmins = userRepository.countByRoles_NameAndStatus(RoleName.ROLE_ADMIN, UserStatus.ACTIVE);
            if (activeAdmins <= 1) {
                throw new BadRequestException("Cannot suspend the sole remaining active administrator account.");
            }
        }

        target.setStatus(nextStatus);
        User saved = userRepository.save(target);
        log.info("Admin {} updated status of user {} ({}) to {}",
                actor.getEmail(), saved.getId(), saved.getEmail(), nextStatus);
        return toSummary(saved);
    }

    private User getUserByIdOrThrow(Long userId) {
        if (userId == null || userId <= 0) {
            throw new BadRequestException("User ID must be a positive number.");
        }
        return userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with id: " + userId));
    }

    private AdminUserSummaryResponse toSummary(User user) {
        List<Subscription> subs = subscriptionRepository.findByUserIdOrderByCreatedAtDesc(user.getId());
        String activePlanName = subs.stream()
                .filter(s -> s.getStatus() == SubscriptionStatus.ACTIVE)
                .findFirst()
                .map(s -> s.getPlan().getName())
                .orElse(null);
        List<Payment> payments = paymentRepository.findByUserIdOrderByCreatedAtDesc(user.getId());
        long totalSpent = payments.stream()
                .filter(p -> p.getStatus() == PaymentStatus.SUCCESS || p.getStatus() == PaymentStatus.CAPTURED)
                .mapToLong(p -> p.getAmountInr() != null ? p.getAmountInr() : 0L)
                .sum();
        return AdminUserSummaryResponse.from(user, activePlanName, subs.size(), totalSpent);
    }
}
