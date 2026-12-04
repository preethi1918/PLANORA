package com.planora.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.planora.dto.subscription.CreateSubscriptionRequest;
import com.planora.dto.subscription.PlanChangeRequest;
import com.planora.dto.subscription.SubscriptionResponse;
import com.planora.entity.BillingCycle;
import com.planora.entity.Plan;
import com.planora.entity.Subscription;
import com.planora.entity.SubscriptionHistory;
import com.planora.entity.SubscriptionStatus;
import com.planora.entity.User;
import com.planora.exception.BadRequestException;
import com.planora.exception.DuplicateResourceException;
import com.planora.exception.ResourceNotFoundException;
import com.planora.repository.SubscriptionHistoryRepository;
import com.planora.repository.SubscriptionRepository;
import java.time.Instant;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.access.AccessDeniedException;

@ExtendWith(MockitoExtension.class)
class SubscriptionServiceTest {

    @Mock
    private SubscriptionRepository subscriptionRepository;

    @Mock
    private SubscriptionHistoryRepository historyRepository;

    @Mock
    private PlanService planService;

    @Mock
    private UserService userService;

    @InjectMocks
    private SubscriptionService subscriptionService;

    private User owner;
    private User otherUser;
    private Plan starterPlan;
    private Plan proPlan;
    private Plan businessPlan;

    @BeforeEach
    void setUp() {
        owner = new User();
        owner.setId(1L);
        owner.setEmail("owner@planora.in");
        owner.setFullName("Owner User");

        otherUser = new User();
        otherUser.setId(2L);
        otherUser.setEmail("other@planora.in");
        otherUser.setFullName("Other User");

        starterPlan = buildPlan(1L, "STARTER", "Starter", 0, 0, 0);
        proPlan = buildPlan(2L, "PROFESSIONAL", "Professional", 799, 599, 7188);
        businessPlan = buildPlan(3L, "BUSINESS", "Business", 1499, 1124, 13488);
    }

    @Test
    void createStarterSubscription_activatesImmediately() {
        CreateSubscriptionRequest request = new CreateSubscriptionRequest();
        request.setPlanId(1L);
        request.setBillingCycle(BillingCycle.MONTHLY);

        when(userService.getByEmailOrThrow("owner@planora.in")).thenReturn(owner);
        when(planService.getEntityById(1L)).thenReturn(starterPlan);
        when(subscriptionRepository.findFirstByUserIdAndStatusOrderByCreatedAtDesc(1L, SubscriptionStatus.ACTIVE))
                .thenReturn(Optional.empty());
        when(planService.calculateAmountInr(starterPlan, "MONTHLY")).thenReturn(0);
        when(subscriptionRepository.save(any(Subscription.class))).thenAnswer(inv -> {
            Subscription saved = inv.getArgument(0);
            saved.setId(10L);
            return saved;
        });

        SubscriptionResponse response = subscriptionService.createSubscription("owner@planora.in", request);

        assertThat(response.getStatus()).isEqualTo("ACTIVE");
        assertThat(response.getAmountInr()).isZero();
        assertThat(response.getStartDate()).isNotNull();
        assertThat(response.getEndDate()).isNotNull();
        verify(historyRepository).save(any(SubscriptionHistory.class));
    }

    @Test
    void createPaidSubscription_staysPendingUntilPaymentVerification() {
        CreateSubscriptionRequest request = new CreateSubscriptionRequest();
        request.setPlanId(2L);
        request.setBillingCycle(BillingCycle.YEARLY);

        when(userService.getByEmailOrThrow("owner@planora.in")).thenReturn(owner);
        when(planService.getEntityById(2L)).thenReturn(proPlan);
        when(subscriptionRepository.findFirstByUserIdAndStatusOrderByCreatedAtDesc(1L, SubscriptionStatus.ACTIVE))
                .thenReturn(Optional.empty());
        when(planService.calculateAmountInr(proPlan, "YEARLY")).thenReturn(7188);
        when(subscriptionRepository.save(any(Subscription.class))).thenAnswer(inv -> {
            Subscription saved = inv.getArgument(0);
            saved.setId(11L);
            return saved;
        });

        SubscriptionResponse response = subscriptionService.createSubscription("owner@planora.in", request);

        assertThat(response.getStatus()).isEqualTo("PENDING");
        assertThat(response.getAmountInr()).isEqualTo(7188);
        assertThat(response.getStartDate()).isNull();
        verify(historyRepository).save(any(SubscriptionHistory.class));
    }

    @Test
    void createDuplicateActiveSubscription_throwsConflict() {
        Subscription active = new Subscription();
        active.setId(5L);
        active.setUser(owner);
        active.setPlan(proPlan);
        active.setBillingCycle(BillingCycle.MONTHLY);
        active.setStatus(SubscriptionStatus.ACTIVE);
        active.setAmountInr(799);

        CreateSubscriptionRequest request = new CreateSubscriptionRequest();
        request.setPlanId(2L);
        request.setBillingCycle(BillingCycle.MONTHLY);

        when(userService.getByEmailOrThrow("owner@planora.in")).thenReturn(owner);
        when(planService.getEntityById(2L)).thenReturn(proPlan);
        when(subscriptionRepository.findFirstByUserIdAndStatusOrderByCreatedAtDesc(1L, SubscriptionStatus.ACTIVE))
                .thenReturn(Optional.of(active));

        assertThatThrownBy(() -> subscriptionService.createSubscription("owner@planora.in", request))
                .isInstanceOf(DuplicateResourceException.class);
    }

    @Test
    void upgradeSubscription_createsPendingUpgradeOrder() {
        Subscription current = new Subscription();
        current.setId(20L);
        current.setUser(owner);
        current.setPlan(proPlan);
        current.setBillingCycle(BillingCycle.MONTHLY);
        current.setStatus(SubscriptionStatus.ACTIVE);
        current.setAmountInr(799);
        current.setStartDate(Instant.now());

        PlanChangeRequest request = new PlanChangeRequest();
        request.setTargetPlanId(3L);
        request.setBillingCycle(BillingCycle.YEARLY);

        when(userService.getByEmailOrThrow("owner@planora.in")).thenReturn(owner);
        when(subscriptionRepository.findById(20L)).thenReturn(Optional.of(current));
        when(planService.getEntityById(3L)).thenReturn(businessPlan);
        when(planService.calculateAmountInr(businessPlan, "YEARLY")).thenReturn(13488);
        when(subscriptionRepository.save(any(Subscription.class))).thenAnswer(inv -> {
            Subscription saved = inv.getArgument(0);
            saved.setId(21L);
            return saved;
        });

        SubscriptionResponse response = subscriptionService.upgradeSubscription("owner@planora.in", 20L, request);

        assertThat(response.getStatus()).isEqualTo("PENDING");
        assertThat(response.getPlan().getCode()).isEqualTo("BUSINESS");
        assertThat(response.getAmountInr()).isEqualTo(13488);
    }

    @Test
    void downgradeSubscription_updatesPlanAndLogsHistory() {
        Subscription current = new Subscription();
        current.setId(30L);
        current.setUser(owner);
        current.setPlan(businessPlan);
        current.setBillingCycle(BillingCycle.MONTHLY);
        current.setStatus(SubscriptionStatus.ACTIVE);
        current.setAmountInr(1499);
        current.setStartDate(Instant.now());

        PlanChangeRequest request = new PlanChangeRequest();
        request.setTargetPlanId(2L);
        request.setBillingCycle(BillingCycle.MONTHLY);

        when(userService.getByEmailOrThrow("owner@planora.in")).thenReturn(owner);
        when(subscriptionRepository.findById(30L)).thenReturn(Optional.of(current));
        when(planService.getEntityById(2L)).thenReturn(proPlan);
        when(planService.calculateAmountInr(proPlan, "MONTHLY")).thenReturn(799);
        when(subscriptionRepository.save(any(Subscription.class))).thenAnswer(inv -> inv.getArgument(0));

        SubscriptionResponse response = subscriptionService.downgradeSubscription("owner@planora.in", 30L, request);

        assertThat(response.getPlan().getCode()).isEqualTo("PROFESSIONAL");
        assertThat(response.getAmountInr()).isEqualTo(799);
        verify(historyRepository).save(any(SubscriptionHistory.class));
    }

    @Test
    void cancelSubscription_marksCancelled() {
        Subscription current = new Subscription();
        current.setId(40L);
        current.setUser(owner);
        current.setPlan(proPlan);
        current.setBillingCycle(BillingCycle.MONTHLY);
        current.setStatus(SubscriptionStatus.ACTIVE);
        current.setAmountInr(799);
        current.setAutoRenew(true);

        when(userService.getByEmailOrThrow("owner@planora.in")).thenReturn(owner);
        when(subscriptionRepository.findById(40L)).thenReturn(Optional.of(current));
        when(subscriptionRepository.save(any(Subscription.class))).thenAnswer(inv -> inv.getArgument(0));

        SubscriptionResponse response = subscriptionService.cancelSubscription("owner@planora.in", 40L);

        assertThat(response.getStatus()).isEqualTo("CANCELLED");
        assertThat(response.isAutoRenew()).isFalse();
        assertThat(response.getCancelledAt()).isNotNull();
    }

    @Test
    void accessAnotherUsersSubscription_throwsAccessDenied() {
        Subscription ownersSub = new Subscription();
        ownersSub.setId(50L);
        ownersSub.setUser(owner);
        ownersSub.setPlan(proPlan);
        ownersSub.setStatus(SubscriptionStatus.ACTIVE);

        when(userService.getByEmailOrThrow("other@planora.in")).thenReturn(otherUser);
        when(subscriptionRepository.findById(50L)).thenReturn(Optional.of(ownersSub));

        assertThatThrownBy(() -> subscriptionService.getSubscriptionById("other@planora.in", 50L))
                .isInstanceOf(AccessDeniedException.class);
    }

    @Test
    void missingSubscription_throwsNotFound() {
        when(userService.getByEmailOrThrow("owner@planora.in")).thenReturn(owner);
        when(subscriptionRepository.findById(999L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> subscriptionService.getSubscriptionById("owner@planora.in", 999L))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    @Test
    void invalidNonPositiveId_throwsBadRequest() {
        assertThatThrownBy(() -> subscriptionService.getSubscriptionById("owner@planora.in", 0L))
                .isInstanceOf(BadRequestException.class);
    }

    private Plan buildPlan(Long id, String code, String name, int monthly, int yearlyEq, int yearlyTotal) {
        Plan plan = new Plan();
        plan.setId(id);
        plan.setCode(code);
        plan.setName(name);
        plan.setDescription(name + " plan");
        plan.setMonthlyPriceInr(monthly);
        plan.setYearlyMonthlyEquivalentInr(yearlyEq);
        plan.setYearlyTotalInr(yearlyTotal);
        plan.setMaxProjects("Unlimited");
        plan.setMaxMembers("10");
        plan.setStorageGb(50);
        plan.setSupportTier("Priority");
        plan.setActive(true);
        plan.setFeaturesJson("[]");
        return plan;
    }
}
