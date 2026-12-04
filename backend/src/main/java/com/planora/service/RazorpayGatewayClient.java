package com.planora.service;

public interface RazorpayGatewayClient {

    record GatewayOrderResult(
            String orderId,
            String keyId,
            String providerMode,
            boolean sandboxMode,
            String sandboxPaymentId,
            String sandboxSignature) {}

    GatewayOrderResult createOrder(int amountPaise, String currency, String receipt, String planCode);

    boolean verifyPaymentSignature(
            String orderId,
            String paymentId,
            String signature,
            String providerMode);
}

