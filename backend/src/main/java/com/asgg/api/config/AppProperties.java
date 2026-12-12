package com.asgg.api.config;

import java.time.Duration;
import java.time.ZoneId;
import java.util.List;
import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties("app")
public record AppProperties(
        ZoneId zone,
        boolean seedDemoData,
        Security security,
        Bootstrap bootstrap,
        Chat chat,
        RateLimit rateLimit) {

    public record Security(
            String jwtSecret,
            String jwtIssuer,
            Duration accessTokenTtl,
            Duration refreshTokenTtl,
            Duration refreshReuseGrace,
            boolean cookieSecure,
            List<String> corsAllowedOrigins) {}

    public record Bootstrap(String adminEmail, String adminPassword, String adminName) {}

    public record Chat(String apiKey, String model, int maxHistory, int maxMessageChars) {}

    public record RateLimit(int loginPerMinute, int refreshPerMinute, int chatPerMinute, int enquiryPerMinute) {}
}
