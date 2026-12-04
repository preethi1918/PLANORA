package com.planora.dto.subscription;

import com.planora.entity.BillingCycle;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

public class PlanChangeRequest {

    @NotNull(message = "Target plan ID is required")
    @Positive(message = "Target plan ID must be a positive number")
    private Long targetPlanId;

    @NotNull(message = "Billing cycle is required")
    private BillingCycle billingCycle;

    public Long getTargetPlanId() {
        return targetPlanId;
    }

    public void setTargetPlanId(Long targetPlanId) {
        this.targetPlanId = targetPlanId;
    }

    public BillingCycle getBillingCycle() {
        return billingCycle;
    }

    public void setBillingCycle(BillingCycle billingCycle) {
        this.billingCycle = billingCycle;
    }
}
