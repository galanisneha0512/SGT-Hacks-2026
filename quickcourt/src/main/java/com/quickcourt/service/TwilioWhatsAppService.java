package com.quickcourt.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.Base64;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.stream.Collectors;

/**
 * Optional automated WhatsApp confirmation/reminder sender via Twilio Content Templates.
 * Uses Java's built-in HttpClient (no extra SDK dependency) and no-ops cleanly when
 * TWILIO_* environment variables are not configured.
 */
@Service
public class TwilioWhatsAppService {

    private static final Logger log = LoggerFactory.getLogger(TwilioWhatsAppService.class);
    private static final DateTimeFormatter SLOT_FMT = DateTimeFormatter.ofPattern("dd MMM yyyy, hh:mm a");

    private final HttpClient httpClient = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(8))
            .build();

    @Value("${TWILIO_ACCOUNT_SID:}")
    private String accountSid;

    @Value("${TWILIO_AUTH_TOKEN:}")
    private String authToken;

    @Value("${TWILIO_WHATSAPP_FROM:}")
    private String fromNumber;

    @Value("${TWILIO_CONTENT_SID:}")
    private String contentSid;

    public boolean isConfigured() {
        return !accountSid.isBlank() && !authToken.isBlank() && !fromNumber.isBlank();
    }

    public void sendBookingConfirmation(
            String rawPhone,
            String bookingReference,
            String facilityName,
            String courtName,
            LocalDateTime startTime,
            LocalDateTime endTime
    ) {
        if (!isConfigured()) {
            log.debug("Twilio WhatsApp skipped (TWILIO_* env vars not set) for {}", bookingReference);
            return;
        }
        String toNumber = normalizeWhatsAppNumber(rawPhone);
        if (toNumber == null) {
            log.debug("Twilio WhatsApp skipped (invalid/missing phone) for {}", bookingReference);
            return;
        }

        try {
            String from = fromNumber.startsWith("whatsapp:") ? fromNumber : "whatsapp:" + fromNumber;
            String startText = startTime != null ? startTime.format(SLOT_FMT) : "Upcoming slot";
            String timeWindow = endTime != null
                    ? startText + " - " + endTime.format(DateTimeFormatter.ofPattern("hh:mm a"))
                    : startText;

            Map<String, String> form = new LinkedHashMap<>();
            form.put("To", toNumber);
            form.put("From", from);

            if (!contentSid.isBlank()) {
                form.put("ContentSid", contentSid.trim());
                String varsJson = String.format(
                        "{\"1\":\"%s\",\"2\":\"%s\",\"3\":\"%s\",\"4\":\"%s\"}",
                        escapeJson(facilityName),
                        escapeJson(courtName),
                        escapeJson(timeWindow),
                        escapeJson(bookingReference)
                );
                form.put("ContentVariables", varsJson);
            } else {
                String body = "QuickCourt Booking Confirmed!\n"
                        + "Ref: " + bookingReference + "\n"
                        + "Venue: " + facilityName + " (" + courtName + ")\n"
                        + "Slot: " + timeWindow;
                form.put("Body", body);
            }

            String encodedBody = form.entrySet().stream()
                    .map(e -> URLEncoder.encode(e.getKey(), StandardCharsets.UTF_8)
                            + "=" + URLEncoder.encode(e.getValue(), StandardCharsets.UTF_8))
                    .collect(Collectors.joining("&"));

            String basicAuth = Base64.getEncoder().encodeToString(
                    (accountSid.trim() + ":" + authToken.trim()).getBytes(StandardCharsets.UTF_8)
            );

            URI uri = URI.create("https://api.twilio.com/2010-04-01/Accounts/"
                    + accountSid.trim() + "/Messages.json");

            HttpRequest request = HttpRequest.newBuilder(uri)
                    .timeout(Duration.ofSeconds(12))
                    .header("Authorization", "Basic " + basicAuth)
                    .header("Content-Type", "application/x-www-form-urlencoded")
                    .POST(HttpRequest.BodyPublishers.ofString(encodedBody))
                    .build();

            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() >= 200 && response.statusCode() < 300) {
                log.info("Twilio WhatsApp sent for booking {} (status={})", bookingReference, response.statusCode());
            } else {
                log.warn("Twilio WhatsApp failed for booking {} (status={}, body={})",
                        bookingReference, response.statusCode(), response.body());
            }
        } catch (Exception ex) {
            // Never fail a confirmed booking if an external messaging API hiccups
            log.warn("Twilio WhatsApp error for booking {}: {}", bookingReference, ex.getMessage());
        }
    }

    private String normalizeWhatsAppNumber(String rawPhone) {
        if (rawPhone == null || rawPhone.isBlank()) {
            return null;
        }
        String digits = rawPhone.replaceAll("\\D", "");
        if (digits.length() == 10) {
            return "whatsapp:+91" + digits;
        }
        if (digits.length() >= 11 && digits.length() <= 15) {
            return "whatsapp:+" + digits;
        }
        return null;
    }

    private String escapeJson(String value) {
        if (value == null) return "";
        return value.replace("\\", "\\\\").replace("\"", "\\\"");
    }
}
