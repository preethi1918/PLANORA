package com.planora.dto.subscription;

import com.planora.entity.BillingCycle;
import jakarta.validation.constraints.NotNull;

public class PlanChangeRequest {

    @NotNull(message = "Target plan ID is required")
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
