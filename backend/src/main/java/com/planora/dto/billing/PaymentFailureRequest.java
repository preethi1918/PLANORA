package com.planora.dto.billing;

import jakarta.validation.constraints.NotBlank;

public class PaymentFailureRequest {

    @NotBlank(message = "Gateway order ID is required")
    private String gatewayOrderId;

    private String reason;

    private boolean cancelled;

    public String getGatewayOrderId() {
        return gatewayOrderId;
    }

    public void setGatewayOrderId(String gatewayOrderId) {
        this.gatewayOrderId = gatewayOrderId;
    }

    public String getReason() {
        return reason;
    }

    public void setReason(String reason) {
        this.reason = reason;
    }

    public boolean isCancelled() {
        return cancelled;
    }

    public void setCancelled(boolean cancelled) {
        this.cancelled = cancelled;
    }
}

