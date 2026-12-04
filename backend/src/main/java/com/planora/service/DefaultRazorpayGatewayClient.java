package com.planora.service;

import com.planora.exception.BadRequestException;
import com.razorpay.Order;
import com.razorpay.RazorpayClient;
import com.razorpay.RazorpayException;
import com.razorpay.Utils;
import java.util.UUID;
import org.json.JSONObject;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

@Service
public class DefaultRazorpayGatewayClient implements RazorpayGatewayClient {

    private static final String MODE_RAZORPAY_TEST = "RAZORPAY_TEST";
    private static final String MODE_SANDBOX_SIMULATOR = "SANDBOX_SIMULATOR";

    private final String keyId;
    private final String keySecret;
    private final String simulatorSecret;

    public DefaultRazorpayGatewayClient(
            @Value("${planora.payment.razorpay.key-id:}") String keyId,
            @Value("${planora.payment.razorpay.key-secret:}") String keySecret,
            @Value("${planora.payment.simulator.secret:planora-sandbox-simulator-hmac-secret-dev}") String simulatorSecret) {
        this.keyId = keyId != null ? keyId.trim() : "";
        this.keySecret = keySecret != null ? keySecret.trim() : "";
        this.simulatorSecret = simulatorSecret != null ? simulatorSecret.trim() : "";
    }

    @Override
    public GatewayOrderResult createOrder(
            int amountPaise,
            String currency,
            String receipt,
            String planCode) {
        boolean hasKeyId = !keyId.isEmpty();
        boolean hasKeySecret = !keySecret.isEmpty();

        if (hasKeyId && keyId.startsWith("rzp_live_")) {
            throw new BadRequestException(
                    "Live Razorpay keys are blocked in this environment. Configure rzp_test_* test keys only.");
        }

        if (hasKeyId && hasKeySecret) {
            try {
                RazorpayClient client = new RazorpayClient(keyId, keySecret);
                JSONObject request = new JSONObject();
                request.put("amount", amountPaise);
                request.put("currency", currency);
                request.put("receipt", receipt);
                JSONObject notes = new JSONObject();
                notes.put("planCode", planCode);
                notes.put("environment", "test");
                request.put("notes", notes);

                Order order = client.orders.create(request);
                String orderId = order.get("id");
                return new GatewayOrderResult(
                        orderId,
                        keyId,
                        MODE_RAZORPAY_TEST,
                        false,
                        null,
                        null);
            } catch (RazorpayException ex) {
                throw new BadRequestException("Failed to create Razorpay test order: " + ex.getMessage());
            }
        }

        String simOrderId = "order_sim_" + UUID.randomUUID().toString().replace("-", "").substring(0, 14);
        String simPaymentId = "pay_sim_" + UUID.randomUUID().toString().replace("-", "").substring(0, 14);
        String simSignature = computeHmac(simOrderId + "|" + simPaymentId, simulatorSecret);

        return new GatewayOrderResult(
                simOrderId,
                null,
                MODE_SANDBOX_SIMULATOR,
                true,
                simPaymentId,
                simSignature);
    }

    @Override
    public boolean verifyPaymentSignature(
            String orderId,
            String paymentId,
            String signature,
            String providerMode) {
        if (orderId == null || paymentId == null || signature == null) {
            return false;
        }
        String activeSecret = MODE_RAZORPAY_TEST.equals(providerMode) ? keySecret : simulatorSecret;
        if (activeSecret == null || activeSecret.isBlank()) {
            return false;
        }
        try {
            JSONObject options = new JSONObject();
            options.put("razorpay_order_id", orderId);
            options.put("razorpay_payment_id", paymentId);
            options.put("razorpay_signature", signature);
            return Utils.verifyPaymentSignature(options, activeSecret);
        } catch (RazorpayException ex) {
            return false;
        }
    }

    private String computeHmac(String payload, String secret) {
        try {
            return Utils.getHash(payload, secret);
        } catch (Exception ex) {
            throw new IllegalStateException("Unable to compute sandbox signature", ex);
        }
    }
}
