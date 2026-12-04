package com.planora.service;

import com.planora.exception.BadRequestException;
import com.razorpay.Order;
import com.razorpay.RazorpayClient;
import com.razorpay.RazorpayException;
import com.razorpay.Utils;
import java.util.UUID;
import org.json.JSONObject;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

@Service
public class DefaultRazorpayGatewayClient implements RazorpayGatewayClient {

    private static final Logger log = LoggerFactory.getLogger(DefaultRazorpayGatewayClient.class);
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
        if (amountPaise <= 0) {
            throw new BadRequestException("Payment amount must be greater than zero.");
        }
        if (currency == null || !"INR".equalsIgnoreCase(currency.trim())) {
            throw new BadRequestException("Only INR currency is supported for Planora test payments.");
        }
        boolean hasKeyId = !keyId.isEmpty();
        boolean hasKeySecret = !keySecret.isEmpty();

        if (hasKeyId && keyId.startsWith("rzp_live_")) {
            log.warn("Blocked Razorpay live key usage attempt during test-mode order creation");
            throw new BadRequestException(
                    "Live Razorpay keys are blocked in this environment. Configure rzp_test_* test keys only.");
        }

        if (hasKeyId && !hasKeyIdValidPrefix(keyId)) {
            throw new BadRequestException(
                    "Invalid Razorpay key ID format. Expected rzp_test_* test credentials.");
        }

        if (hasKeyId && !hasKeySecret) {
            throw new BadRequestException(
                    "RAZORPAY_KEY_SECRET must be configured alongside RAZORPAY_KEY_ID.");
        }

        if (hasKeyId && hasKeySecret) {
            try {
                RazorpayClient client = new RazorpayClient(keyId, keySecret);
                JSONObject request = new JSONObject();
                request.put("amount", amountPaise);
                request.put("currency", currency.trim().toUpperCase());
                request.put("receipt", receipt);
                JSONObject notes = new JSONObject();
                notes.put("planCode", planCode);
                notes.put("environment", "test");
                request.put("notes", notes);

                Order order = client.orders.create(request);
                String orderId = order.get("id");
                log.info("Created Razorpay test order {} for plan {}", orderId, planCode);
                return new GatewayOrderResult(
                        orderId,
                        keyId,
                        MODE_RAZORPAY_TEST,
                        false,
                        null,
                        null);
            } catch (RazorpayException ex) {
                log.error("Razorpay test order creation failed for plan {}: {}", planCode, ex.getMessage());
                throw new BadRequestException("Failed to create Razorpay test order: " + ex.getMessage());
            }
        }

        String simOrderId = "order_sim_" + UUID.randomUUID().toString().replace("-", "").substring(0, 14);
        String simPaymentId = "pay_sim_" + UUID.randomUUID().toString().replace("-", "").substring(0, 14);
        String simSignature = computeHmac(simOrderId + "|" + simPaymentId, simulatorSecret);
        log.info("Created sandbox simulator order {} for plan {}", simOrderId, planCode);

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
        if (orderId == null || orderId.isBlank() || paymentId == null || paymentId.isBlank()
                || signature == null || signature.isBlank()) {
            return false;
        }
        String activeSecret = MODE_RAZORPAY_TEST.equals(providerMode) ? keySecret : simulatorSecret;
        if (activeSecret == null || activeSecret.isBlank()) {
            log.warn("Signature verification aborted for order {} because active secret is missing", orderId);
            return false;
        }
        try {
            JSONObject options = new JSONObject();
            options.put("razorpay_order_id", orderId.trim());
            options.put("razorpay_payment_id", paymentId.trim());
            options.put("razorpay_signature", signature.trim());
            return Utils.verifyPaymentSignature(options, activeSecret);
        } catch (RazorpayException ex) {
            log.warn("Razorpay signature verification failed for order {}: {}", orderId, ex.getMessage());
            return false;
        }
    }

    private boolean hasKeyIdValidPrefix(String candidateKeyId) {
        return candidateKeyId.startsWith("rzp_test_");
    }

    private String computeHmac(String payload, String secret) {
        try {
            return Utils.getHash(payload, secret);
        } catch (Exception ex) {
            throw new IllegalStateException("Unable to compute sandbox signature", ex);
        }
    }
}

