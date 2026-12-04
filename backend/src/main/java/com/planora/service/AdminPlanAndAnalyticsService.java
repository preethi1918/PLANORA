package com.planora.service;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.planora.dto.admin.AdminAnalyticsResponse;
import com.planora.dto.admin.AdminAnalyticsResponse.PaymentStatusAnalyticsItem;
import com.planora.dto.admin.AdminAnalyticsResponse.PlanAnalyticsItem;
import com.planora.dto.admin.PagedResponse;
import com.planora.dto.plan.PlanRequest;
import com.planora.dto.plan.PlanResponse;
import com.planora.dto.subscription.SubscriptionResponse;
import com.planora.entity.BillingCycle;
import com.planora.entity.Payment;
import com.planora.entity.PaymentStatus;
import com.planora.entity.Plan;
import com.planora.entity.Subscription;
import com.planora.entity.SubscriptionStatus;
import com.planora.exception.BadRequestException;
import com.planora.exception.DuplicateResourceException;
import com.planora.repository.PaymentRepository;
import com.planora.repository.PlanRepository;
import com.planora.repository.SubscriptionRepository;
import java.util.ArrayList;
import java.util.EnumMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AdminPlanAndAnalyticsService {

    private static final Logger log = LoggerFactory.getLogger(AdminPlanAndAnalyticsService.class);

    private final PlanRepository planRepository;
    private final SubscriptionRepository subscriptionRepository;
    private final PaymentRepository paymentRepository;
    private final PlanService planService;
    private final ObjectMapper objectMapper;

    public AdminPlanAndAnalyticsService(
            PlanRepository planRepository,
            SubscriptionRepository subscriptionRepository,
            PaymentRepository paymentRepository,
            PlanService planService,
            ObjectMapper objectMapper) {
        this.planRepository = planRepository;
        this.subscriptionRepository = subscriptionRepository;
        this.paymentRepository = paymentRepository;
        this.planService = planService;
        this.objectMapper = objectMapper;
    }

    @Transactional(readOnly = true)
    public List<PlanResponse> listAllPlans() {
        return planRepository.findAllByOrderByDisplayOrderAsc()
                .stream()
                .map(PlanResponse::from)
                .toList();
    }

    @Transactional
    public PlanResponse createPlan(PlanRequest request) {
        String normalizedCode = normalizePlanCode(request.getCode());
        if (planRepository.existsByCodeIgnoreCase(normalizedCode)) {
            throw new DuplicateResourceException("A pricing plan already exists with code: " + normalizedCode);
        }
        validatePricingNumbers(request);

        Plan plan = new Plan();
        applyPlanRequest(plan, normalizedCode, request);
        Plan saved = planRepository.save(plan);
        log.info("Created pricing plan {} (id={})", saved.getCode(), saved.getId());
        return PlanResponse.from(saved);
    }

    @Transactional
    public PlanResponse updatePlan(Long planId, PlanRequest request) {
        Plan existing = planService.getEntityById(planId);
        String normalizedCode = normalizePlanCode(request.getCode());
        if (!existing.getCode().equalsIgnoreCase(normalizedCode)
                && planRepository.existsByCodeIgnoreCase(normalizedCode)) {
            throw new DuplicateResourceException("A pricing plan already exists with code: " + normalizedCode);
        }
        validatePricingNumbers(request);

        if (existing.isActive() && !request.isActive()) {
            long activeCount = planRepository.findByActiveTrueOrderByDisplayOrderAsc().size();
            if (activeCount <= 1) {
                throw new BadRequestException("At least one pricing plan must remain active.");
            }
        }

        applyPlanRequest(existing, normalizedCode, request);
        Plan saved = planRepository.save(existing);
        log.info("Updated pricing plan {} (id={})", saved.getCode(), saved.getId());
        return PlanResponse.from(saved);
    }

    @Transactional
    public PlanResponse updatePlanAvailability(Long planId, boolean active) {
        Plan existing = planService.getEntityById(planId);
        if (!active && existing.isActive()) {
            long activeCount = planRepository.findByActiveTrueOrderByDisplayOrderAsc().size();
            if (activeCount <= 1) {
                throw new BadRequestException("At least one pricing plan must remain active.");
            }
        }
        existing.setActive(active);
        Plan saved = planRepository.save(existing);
        log.info("Updated availability of plan {} (id={}) to active={}", saved.getCode(), saved.getId(), active);
        return PlanResponse.from(saved);
    }

    @Transactional(readOnly = true)
    public PagedResponse<SubscriptionResponse> listSubscriptions(
            String search,
            SubscriptionStatus status,
            int page,
            int size) {
        int safePage = Math.max(0, page);
        int safeSize = Math.min(Math.max(1, size), 100);
        String normalizedSearch = (search == null || search.isBlank()) ? null : search.trim();

        Page<Subscription> subPage = subscriptionRepository.searchSubscriptions(
                normalizedSearch,
                status,
                PageRequest.of(safePage, safeSize, Sort.by(Sort.Direction.DESC, "createdAt")));

        return PagedResponse.from(subPage.map(SubscriptionResponse::from));
    }

    @Transactional(readOnly = true)
    public AdminAnalyticsResponse getAnalytics() {
        List<Plan> plans = planRepository.findAllByOrderByDisplayOrderAsc();
        List<Subscription> subscriptions = subscriptionRepository.findAll();
        List<Payment> payments = paymentRepository.findAll();

        long totalRevenue = 0L;
        long successCount = 0L;
        Map<PaymentStatus, List<Payment>> byStatus = new EnumMap<>(PaymentStatus.class);
        for (Payment p : payments) {
            byStatus.computeIfAbsent(p.getStatus(), k -> new ArrayList<>()).add(p);
            if (p.getStatus() == PaymentStatus.SUCCESS || p.getStatus() == PaymentStatus.CAPTURED) {
                successCount += 1;
                totalRevenue += p.getAmountInr() != null ? p.getAmountInr() : 0L;
            }
        }

        long totalMrr = 0L;
        long activeSubscriptionsCount = 0L;
        List<PlanAnalyticsItem> planBreakdown = new ArrayList<>();

        for (Plan plan : plans) {
            long planActiveSubs = 0L;
            long planTotalSubs = 0L;
            long planMrr = 0L;

            for (Subscription s : subscriptions) {
                if (!s.getPlan().getId().equals(plan.getId())) {
                    continue;
                }
                planTotalSubs += 1;
                if (s.getStatus() == SubscriptionStatus.ACTIVE) {
                    planActiveSubs += 1;
                    activeSubscriptionsCount += 1;
                    if (s.getAmountInr() != null && s.getAmountInr() > 0) {
                        long mrrContribution = s.getBillingCycle() == BillingCycle.YEARLY
                                ? plan.getYearlyMonthlyEquivalentInr()
                                : s.getAmountInr();
                        planMrr += mrrContribution;
                        totalMrr += mrrContribution;
                    }
                }
            }

            long planVerifiedRevenue = payments.stream()
                    .filter(p -> p.getPlan().getId().equals(plan.getId())
                            && (p.getStatus() == PaymentStatus.SUCCESS || p.getStatus() == PaymentStatus.CAPTURED))
                    .mapToLong(p -> p.getAmountInr() != null ? p.getAmountInr() : 0L)
                    .sum();

            PlanAnalyticsItem item = new PlanAnalyticsItem();
            item.setPlanId(plan.getId());
            item.setPlanCode(plan.getCode());
            item.setPlanName(plan.getName());
            item.setActive(plan.isActive());
            item.setActiveSubscriptions(planActiveSubs);
            item.setTotalSubscriptions(planTotalSubs);
            item.setEstimatedMrrInr(planMrr);
            item.setVerifiedRevenueInr(planVerifiedRevenue);
            planBreakdown.add(item);
        }

        List<PaymentStatusAnalyticsItem> statusBreakdown = new ArrayList<>();
        for (PaymentStatus st : PaymentStatus.values()) {
            List<Payment> group = byStatus.get(st);
            if (group != null && !group.isEmpty()) {
                long sum = group.stream()
                        .mapToLong(p -> p.getAmountInr() != null ? p.getAmountInr() : 0L)
                        .sum();
                statusBreakdown.add(new PaymentStatusAnalyticsItem(st.name(), group.size(), sum));
            }
        }

        AdminAnalyticsResponse analytics = new AdminAnalyticsResponse();
        analytics.setTotalRevenueInr(totalRevenue);
        analytics.setMonthlyRecurringRevenueInr(totalMrr);
        analytics.setAverageOrderValueInr(successCount > 0 ? Math.round((double) totalRevenue / successCount) : 0L);
        double successRate = payments.isEmpty()
                ? 0.0
                : Math.round(((double) successCount * 1000.0) / payments.size()) / 10.0;
        analytics.setPaymentSuccessRatePercent(successRate);
        analytics.setTotalPlans(plans.size());
        analytics.setActivePlans(plans.stream().filter(Plan::isActive).count());
        analytics.setTotalSubscriptions(subscriptions.size());
        analytics.setActiveSubscriptions(activeSubscriptionsCount);
        analytics.setPlanBreakdown(planBreakdown);
        analytics.setPaymentStatusBreakdown(statusBreakdown);
        return analytics;
    }

    private String normalizePlanCode(String rawCode) {
        if (rawCode == null || rawCode.isBlank()) {
            throw new BadRequestException("Plan code is required.");
        }
        String normalized = rawCode.trim().toUpperCase(Locale.ROOT).replace(' ', '_');
        if (!normalized.matches("^[A-Z0-9_-]{2,40}$")) {
            throw new BadRequestException("Plan code must use uppercase letters, digits, '_' or '-'.");
        }
        return normalized;
    }

    private void validatePricingNumbers(PlanRequest request) {
        if (request.getMonthlyPriceInr() == 0
                && (request.getYearlyTotalInr() > 0 || request.getYearlyMonthlyEquivalentInr() > 0)) {
            throw new BadRequestException("Free plans must have zero yearly pricing.");
        }
        if (request.getMonthlyPriceInr() > 0 && request.getYearlyTotalInr() > request.getMonthlyPriceInr() * 12) {
            throw new BadRequestException("Yearly total cannot exceed 12 months of standard monthly pricing.");
        }
    }

    private void applyPlanRequest(Plan plan, String normalizedCode, PlanRequest request) {
        List<String> cleanFeatures = request.getFeatures().stream()
                .filter(f -> f != null && !f.isBlank())
                .map(String::trim)
                .toList();
        if (cleanFeatures.isEmpty()) {
            throw new BadRequestException("At least one non-empty plan feature is required.");
        }

        plan.setCode(normalizedCode);
        plan.setName(request.getName().trim());
        plan.setDescription(request.getDescription().trim());
        plan.setMonthlyPriceInr(request.getMonthlyPriceInr());
        plan.setYearlyMonthlyEquivalentInr(request.getYearlyMonthlyEquivalentInr());
        plan.setYearlyTotalInr(request.getYearlyTotalInr());
        plan.setMaxProjects(request.getMaxProjects().trim());
        plan.setMaxMembers(request.getMaxMembers().trim());
        plan.setStorageGb(request.getStorageGb());
        plan.setSupportTier(request.getSupportTier().trim());
        plan.setBadgeText(request.getBadgeText() != null && !request.getBadgeText().isBlank()
                ? request.getBadgeText().trim()
                : null);
        plan.setFeatured(request.isFeatured());
        plan.setActive(request.isActive());
        plan.setDisplayOrder(request.getDisplayOrder() != null ? request.getDisplayOrder() : 0);
        try {
            plan.setFeaturesJson(objectMapper.writeValueAsString(cleanFeatures));
        } catch (JsonProcessingException ex) {
            throw new BadRequestException("Unable to serialize plan features.");
        }
    }
}
