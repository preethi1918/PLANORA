package com.planora.service;

import com.planora.dto.plan.PlanResponse;
import com.planora.entity.Plan;
import com.planora.exception.ResourceNotFoundException;
import com.planora.repository.PlanRepository;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class PlanService {

    private final PlanRepository planRepository;

    public PlanService(PlanRepository planRepository) {
        this.planRepository = planRepository;
    }

    @Transactional(readOnly = true)
    public List<PlanResponse> getActivePlans() {
        return planRepository.findByActiveTrueOrderByDisplayOrderAsc().stream()
                .map(PlanResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public PlanResponse getPlanById(Long id) {
        Plan plan = getEntityById(id);
        return PlanResponse.from(plan);
    }

    @Transactional(readOnly = true)
    public Plan getEntityById(Long id) {
        return planRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Pricing plan not found with id: " + id));
    }

    public int calculateAmountInr(Plan plan, String billingCycle) {
        if ("YEARLY".equalsIgnoreCase(billingCycle)) {
            return plan.getYearlyTotalInr();
        }
        return plan.getMonthlyPriceInr();
    }
}
