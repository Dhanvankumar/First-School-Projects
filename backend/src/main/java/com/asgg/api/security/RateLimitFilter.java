package com.asgg.api.security;

import com.asgg.api.config.AppProperties;
import com.asgg.api.config.CoreConfig;
import com.github.benmanes.caffeine.cache.Cache;
import com.github.benmanes.caffeine.cache.Caffeine;
import io.github.bucket4j.Bandwidth;
import io.github.bucket4j.Bucket;
import io.github.bucket4j.ConsumptionProbe;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.time.Duration;
import java.util.Map;
import java.util.concurrent.TimeUnit;
import org.springframework.http.HttpStatus;
import org.springframework.web.filter.OncePerRequestFilter;

/**
 * Per-client-IP rate limits on the public, abusable endpoints: login (password guessing),
 * refresh, and the assistant (paid model calls). In-memory: run one instance, or move the
 * buckets to Redis (bucket4j-redis) when scaling out.
 */
public class RateLimitFilter extends OncePerRequestFilter {

    private final Map<String, Integer> limitsPerMinute;
    private final ProblemResponseWriter problems;
    private final Cache<String, Bucket> buckets = Caffeine.newBuilder()
            .maximumSize(100_000)
            .expireAfterAccess(10, TimeUnit.MINUTES)
            .build();

    public RateLimitFilter(AppProperties properties, ProblemResponseWriter problems) {
        AppProperties.RateLimit limits = properties.rateLimit();
        this.limitsPerMinute = Map.of(
                CoreConfig.API_BASE + "/auth/login", limits.loginPerMinute(),
                CoreConfig.API_BASE + "/auth/refresh", limits.refreshPerMinute(),
                CoreConfig.API_BASE + "/auth/forgot-password", limits.enquiryPerMinute(),
                CoreConfig.API_BASE + "/auth/reset-password", limits.enquiryPerMinute(),
                CoreConfig.API_BASE + "/chat", limits.chatPerMinute(),
                CoreConfig.API_BASE + "/public/partner-enquiries", limits.enquiryPerMinute());
        this.problems = problems;
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        return !"POST".equals(request.getMethod()) || !limitsPerMinute.containsKey(request.getRequestURI());
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        String path = request.getRequestURI();
        int perMinute = limitsPerMinute.get(path);
        Bucket bucket = buckets.get(path + '|' + request.getRemoteAddr(), key -> Bucket.builder()
                .addLimit(Bandwidth.builder().capacity(perMinute).refillGreedy(perMinute, Duration.ofMinutes(1)).build())
                .build());

        ConsumptionProbe probe = bucket.tryConsumeAndReturnRemaining(1);
        if (probe.isConsumed()) {
            chain.doFilter(request, response);
            return;
        }
        long retryAfter = Math.max(1, TimeUnit.NANOSECONDS.toSeconds(probe.getNanosToWaitForRefill()));
        response.setHeader("Retry-After", Long.toString(retryAfter));
        problems.write(response, HttpStatus.TOO_MANY_REQUESTS, "Too many requests",
                "Too many attempts. Please wait a minute and try again.");
    }
}
