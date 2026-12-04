package com.planora.dto.admin;

import jakarta.validation.constraints.NotNull;

public class PlanAvailabilityRequest {

    @NotNull(message = "Availability flag is required")
    private Boolean active;

    public Boolean getActive() {
        return active;
    }

    public void setActive(Boolean active) {
        this.active = active;
    }
}
