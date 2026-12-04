package com.planora.service;

import com.planora.dto.subscription.CreateSubscriptionRequest;
import com.planora.dto.subscription.MySubscriptionsOverviewResponse;
import com.planora.dto.subscription.PlanChangeRequest;
import com.planora.dto.subscription.SubscriptionHistoryResponse;
import com.planora.dto.subscription.SubscriptionResponse;
import com.planora.entity.BillingCycle;
import com.planora.entity.Plan;
import com.planora.entity.Subscription;
import com.planora.entity.SubscriptionAction;
import com.planora.entity.SubscriptionHistory;
import com.planora.entity.SubscriptionStatus;
import com.planora.entity.User;
import com.planora.exception.BadRequestException;
import com.planora.exception.DuplicateResourceException;
import com.planora.exception.ResourceNotFoundException;
import com.planora.repository.SubscriptionHistoryRepository;
import com.planora.repository.SubscriptionRepository;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Optional;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class SubscriptionService {

    private final SubscriptionRepository subscriptionRepository;
    private final SubscriptionHistoryRepository historyRepository;
    private final PlanService planService;
    private final UserService userService;

    public SubscriptionService(
            SubscriptionRepository subscriptionRepository,
            SubscriptionHistoryRepository historyRepository,
            PlanService planService,
            UserService userService) {
        this.subscriptionRepository = subscriptionRepository;
        this.historyRepository = historyRepository;
        this.planService = planService;
        this.userService = userService;
    }

    @Transactional
    public SubscriptionResponse createSubscription(String email, CreateSubscriptionRequest request) {
        User user = userService.getByEmailOrThrow(email);
        Plan plan = planService.getEntityById(request.getPlanId());
        if (!plan.isActive()) {
            throw new BadRequestException("Selected pricing plan is not currently active.");
        }

        Optional<Subscription> existingActive = subscriptionRepository
                .findFirstByUserIdAndStatusOrderByCreatedAtDesc(user.getId(), SubscriptionStatus.ACTIVE);

        if (existingActive.isPresent()) {
            Subscription active = existingActive.get();
            if (active.getPlan().getId().equals(plan.getId())
                    && (active.getBillingCycle() == request.getBillingCycle() || active.getAmountInr() == 0)) {
                throw new DuplicateResourceException(
                        "You already have an active subscription on this plan and billing cycle.");
            }
        }

        int calculatedAmount = planService.calculateAmountInr(plan, request.getBillingCycle().name());
        Subscription sub = new Subscription();
        sub.setUser(user);
        sub.setPlan(plan);
        sub.setBillingCycle(request.getBillingCycle());
        sub.setAmountInr(calculatedAmount);

        if (calculatedAmount == 0) {
            if (existingActive.isPresent() && existingActive.get().getAmountInr() > 0) {
                throw new BadRequestException(
                        "You already have an active paid subscription. Use downgrade or cancel instead.");
            }
            Instant now = Instant.now();
            Instant end = calculateEndDate(now, request.getBillingCycle());
            sub.setStatus(SubscriptionStatus.ACTIVE);
            sub.setStartDate(now);
            sub.setEndDate(end);
            sub.setNextBillingDate(null);
            sub.setAutoRenew(false);

            Subscription saved = subscriptionRepository.save(sub);
            recordHistory(saved, user, null, plan.getCode(), null, SubscriptionStatus.ACTIVE,
                    request.getBillingCycle(), SubscriptionAction.ACTIVATED,
                    "Free Starter plan activated");
            return SubscriptionResponse.from(saved);
        }

        sub.setStatus(SubscriptionStatus.PENDING);
        sub.setAutoRenew(true);
        Subscription saved = subscriptionRepository.save(sub);
        recordHistory(saved, user, null, plan.getCode(), null, SubscriptionStatus.PENDING,
                request.getBillingCycle(), SubscriptionAction.CREATED,
                "Paid subscription order created; awaiting verified payment");
        return SubscriptionResponse.from(saved);
    }

    @Transactional
    public Subscription activateSubscriptionAfterPayment(Subscription pendingSub, String note) {
        User user = pendingSub.getUser();
        List<Subscription> activeSubs = subscriptionRepository
                .findByUserIdAndStatus(user.getId(), SubscriptionStatus.ACTIVE);

        String previousPlanCode = null;
        for (Subscription oldActive : activeSubs) {
            if (!oldActive.getId().equals(pendingSub.getId())) {
                previousPlanCode = oldActive.getPlan().getCode();
                oldActive.setStatus(SubscriptionStatus.CANCELLED);
                oldActive.setCancelledAt(Instant.now());
                oldActive.setAutoRenew(false);
                subscriptionRepository.save(oldActive);
                recordHistory(oldActive, user, oldActive.getPlan().getCode(),
                        pendingSub.getPlan().getCode(), SubscriptionStatus.ACTIVE,
                        SubscriptionStatus.CANCELLED, oldActive.getBillingCycle(),
                        SubscriptionAction.UPGRADED,
                        "Superseded by newly activated " + pendingSub.getPlan().getName() + " subscription");
            }
        }

        Instant now = Instant.now();
        Instant end = calculateEndDate(now, pendingSub.getBillingCycle());
        SubscriptionStatus prevStatus = pendingSub.getStatus();

        pendingSub.setStatus(SubscriptionStatus.ACTIVE);
        pendingSub.setStartDate(now);
        pendingSub.setEndDate(end);
        pendingSub.setNextBillingDate(end);
        pendingSub.setAutoRenew(pendingSub.getAmountInr() > 0);

        Subscription saved = subscriptionRepository.save(pendingSub);
        recordHistory(saved, user, previousPlanCode, saved.getPlan().getCode(), prevStatus,
                SubscriptionStatus.ACTIVE, saved.getBillingCycle(), SubscriptionAction.ACTIVATED, note);
        return saved;
    }

    @Transactional(readOnly = true)
    public MySubscriptionsOverviewResponse getMySubscriptions(String email) {
        User user = userService.getByEmailOrThrow(email);
        List<Subscription> all = subscriptionRepository.findByUserIdOrderByCreatedAtDesc(user.getId());
        SubscriptionResponse active = all.stream()
                .filter(s -> s.getStatus() == SubscriptionStatus.ACTIVE)
                .findFirst()
                .map(SubscriptionResponse::from)
                .orElse(null);

        List<SubscriptionResponse> subDtos = all.stream()
                .map(SubscriptionResponse::from)
                .toList();
        List<SubscriptionHistoryResponse> historyDtos = historyRepository
                .findByUserIdOrderByCreatedAtDesc(user.getId())
                .stream()
                .map(SubscriptionHistoryResponse::from)
                .toList();

        return new MySubscriptionsOverviewResponse(active, subDtos, historyDtos);
    }

    @Transactional(readOnly = true)
    public SubscriptionResponse getSubscriptionById(String email, Long subscriptionId) {
        Subscription sub = getOwnedSubscriptionOrThrow(email, subscriptionId);
        return SubscriptionResponse.from(sub);
    }

    @Transactional
    public SubscriptionResponse upgradeSubscription(
            String email,
            Long subscriptionId,
            PlanChangeRequest request) {
        Subscription current = getOwnedSubscriptionOrThrow(email, subscriptionId);
        if (current.getStatus() != SubscriptionStatus.ACTIVE) {
            throw new BadRequestException("Only an ACTIVE subscription can be upgraded.");
        }

        Plan targetPlan = planService.getEntityById(request.getTargetPlanId());
        if (!targetPlan.isActive()) {
            throw new BadRequestException("Target plan is not active.");
        }

        int currentMonthly = current.getPlan().getMonthlyPriceInr();
        int targetMonthly = targetPlan.getMonthlyPriceInr();
        boolean samePlanAnnualUpgrade = targetPlan.getId().equals(current.getPlan().getId())
                && current.getBillingCycle() == BillingCycle.MONTHLY
                && request.getBillingCycle() == BillingCycle.YEARLY
                && targetMonthly > 0;

        if (targetMonthly <= currentMonthly && !samePlanAnnualUpgrade) {
            throw new BadRequestException("Target plan must be a higher tier or an annual upgrade.");
        }

        int payableAmount = planService.calculateAmountInr(targetPlan, request.getBillingCycle().name());
        Subscription pendingUpgrade = new Subscription();
        pendingUpgrade.setUser(current.getUser());
        pendingUpgrade.setPlan(targetPlan);
        pendingUpgrade.setBillingCycle(request.getBillingCycle());
        pendingUpgrade.setAmountInr(payableAmount);
        pendingUpgrade.setStatus(SubscriptionStatus.PENDING);
        pendingUpgrade.setAutoRenew(true);

        Subscription saved = subscriptionRepository.save(pendingUpgrade);
        recordHistory(saved, current.getUser(), current.getPlan().getCode(), targetPlan.getCode(),
                SubscriptionStatus.ACTIVE, SubscriptionStatus.PENDING, request.getBillingCycle(),
                SubscriptionAction.CREATED,
                "Upgrade order initiated from " + current.getPlan().getName() + "; awaiting verified payment");

        return SubscriptionResponse.from(saved);
    }

    @Transactional
    public SubscriptionResponse downgradeSubscription(
            String email,
            Long subscriptionId,
            PlanChangeRequest request) {
        Subscription current = getOwnedSubscriptionOrThrow(email, subscriptionId);
        if (current.getStatus() != SubscriptionStatus.ACTIVE) {
            throw new BadRequestException("Only an ACTIVE subscription can be downgraded.");
        }

        Plan targetPlan = planService.getEntityById(request.getTargetPlanId());
        if (!targetPlan.isActive()) {
            throw new BadRequestException("Target plan is not active.");
        }

        if (targetPlan.getMonthlyPriceInr() >= current.getPlan().getMonthlyPriceInr()) {
            throw new BadRequestException("Target plan must be a lower-priced tier for downgrade.");
        }

        String fromCode = current.getPlan().getCode();
        int newAmount = planService.calculateAmountInr(targetPlan, request.getBillingCycle().name());
        Instant now = Instant.now();

        current.setPlan(targetPlan);
        current.setBillingCycle(request.getBillingCycle());
        current.setAmountInr(newAmount);
        current.setAutoRenew(newAmount > 0);
        if (newAmount == 0) {
            current.setNextBillingDate(null);
        } else {
            current.setEndDate(calculateEndDate(now, request.getBillingCycle()));
            current.setNextBillingDate(current.getEndDate());
        }

        Subscription saved = subscriptionRepository.save(current);
        recordHistory(saved, current.getUser(), fromCode, targetPlan.getCode(),
                SubscriptionStatus.ACTIVE, SubscriptionStatus.ACTIVE, request.getBillingCycle(),
                SubscriptionAction.DOWNGRADED,
                "Downgraded from " + fromCode + " to " + targetPlan.getCode());

        return SubscriptionResponse.from(saved);
    }

    @Transactional
    public SubscriptionResponse cancelSubscription(String email, Long subscriptionId) {
        Subscription sub = getOwnedSubscriptionOrThrow(email, subscriptionId);
        if (sub.getStatus() == SubscriptionStatus.CANCELLED || sub.getStatus() == SubscriptionStatus.EXPIRED) {
            throw new BadRequestException("Subscription is already closed.");
        }

        SubscriptionStatus previousStatus = sub.getStatus();
        sub.setStatus(SubscriptionStatus.CANCELLED);
        sub.setCancelledAt(Instant.now());
        sub.setAutoRenew(false);
        sub.setNextBillingDate(null);

        Subscription saved = subscriptionRepository.save(sub);
        recordHistory(saved, sub.getUser(), sub.getPlan().getCode(), sub.getPlan().getCode(),
                previousStatus, SubscriptionStatus.CANCELLED, sub.getBillingCycle(),
                SubscriptionAction.CANCELLED, "Subscription cancelled by user");

        return SubscriptionResponse.from(saved);
    }

    @Transactional(readOnly = true)
    public Subscription getOwnedSubscriptionOrThrow(String email, Long subscriptionId) {
        if (subscriptionId == null || subscriptionId <= 0) {
            throw new BadRequestException("Subscription ID must be a positive number.");
        }
        User user = userService.getByEmailOrThrow(email);
        Subscription sub = subscriptionRepository.findById(subscriptionId)
                .orElseThrow(() -> new ResourceNotFoundException("Subscription not found with id: " + subscriptionId));
        if (!sub.getUser().getId().equals(user.getId())) {
            throw new AccessDeniedException("You do not have permission to access this subscription.");
        }
        return sub;
    }

    private Instant calculateEndDate(Instant start, BillingCycle cycle) {
        return cycle == BillingCycle.YEARLY
                ? start.plus(365, ChronoUnit.DAYS)
                : start.plus(30, ChronoUnit.DAYS);
    }

    private void recordHistory(
            Subscription subscription,
            User user,
            String fromPlanCode,
            String toPlanCode,
            SubscriptionStatus fromStatus,
            SubscriptionStatus toStatus,
            BillingCycle cycle,
            SubscriptionAction action,
            String note) {
        SubscriptionHistory entry = new SubscriptionHistory();
        entry.setSubscription(subscription);
        entry.setUser(user);
        entry.setFromPlanCode(fromPlanCode);
        entry.setToPlanCode(toPlanCode);
        entry.setFromStatus(fromStatus);
        entry.setToStatus(toStatus);
        entry.setBillingCycle(cycle);
        entry.setAction(action);
        entry.setNote(note);
        entry.setEffectiveDate(Instant.now());
        historyRepository.save(entry);
    }
}
