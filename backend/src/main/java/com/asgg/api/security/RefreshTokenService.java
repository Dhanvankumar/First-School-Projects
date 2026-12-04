package com.asgg.api.security;

import com.asgg.api.common.ApiException;
import com.asgg.api.config.AppProperties;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.Collection;
import java.util.HexFormat;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Opaque, rotating refresh tokens. Only a SHA-256 hash is stored. Presenting a token that was
 * already rotated (outside a short grace window for parallel tabs) is treated as theft and
 * revokes the whole token family.
 */
@Service
public class RefreshTokenService {

    private static final Logger log = LoggerFactory.getLogger(RefreshTokenService.class);
    private static final SecureRandom RANDOM = new SecureRandom();

    private final RefreshTokenRepository repository;
    private final AppProperties properties;
    private final Clock clock;

    public RefreshTokenService(RefreshTokenRepository repository, AppProperties properties, Clock clock) {
        this.repository = repository;
        this.properties = properties;
        this.clock = clock;
    }

    /** A freshly issued token: the raw value goes into the cookie and is never stored. */
    public record Issued(String value, UUID userId, Duration ttl) {}

    @Transactional
    public Issued issueNewFamily(UUID userId) {
        return issue(userId, UUID.randomUUID());
    }

    /** Validates and rotates a presented token. Throws 401 when it cannot be used. */
    @Transactional(noRollbackFor = ApiException.class)
    public Issued rotate(String presented) {
        Instant now = clock.instant();
        RefreshToken token = repository.findByTokenHash(hash(presented))
                .orElseThrow(() -> ApiException.unauthorized("Your session has ended. Please sign in again."));

        if (token.getRevokedAt() != null || !token.getExpiresAt().isAfter(now)) {
            throw ApiException.unauthorized("Your session has ended. Please sign in again.");
        }
        if (token.getRotatedAt() != null) {
            boolean withinGrace = now.isBefore(token.getRotatedAt().plus(properties.security().refreshReuseGrace()));
            if (!withinGrace) {
                log.warn("Refresh token reuse detected for user {}; revoking the session family", token.getUserId());
                repository.revokeFamily(token.getFamilyId(), now);
                throw ApiException.unauthorized("Your session has ended. Please sign in again.");
            }
        } else {
            token.markRotated(now);
        }
        return issue(token.getUserId(), token.getFamilyId());
    }

    /** Logout: revokes the presented token's whole family. Unknown tokens are ignored. */
    @Transactional
    public void revoke(String presented) {
        repository.findByTokenHash(hash(presented))
                .ifPresent(token -> repository.revokeFamily(token.getFamilyId(), clock.instant()));
    }

    @Transactional
    public void revokeAllForUsers(Collection<UUID> userIds) {
        if (!userIds.isEmpty()) repository.revokeAllForUsers(userIds, clock.instant());
    }

    @Scheduled(cron = "0 17 3 * * *")
    @Transactional
    public void purgeExpired() {
        int removed = repository.deleteExpiredBefore(clock.instant().minus(Duration.ofDays(1)));
        if (removed > 0) log.info("Purged {} expired refresh tokens", removed);
    }

    private Issued issue(UUID userId, UUID familyId) {
        byte[] bytes = new byte[32];
        RANDOM.nextBytes(bytes);
        String value = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
        Instant now = clock.instant();
        Duration ttl = properties.security().refreshTokenTtl();
        repository.save(new RefreshToken(userId, hash(value), familyId, now, now.plus(ttl)));
        return new Issued(value, userId, ttl);
    }

    static String hash(String value) {
        try {
            byte[] digest = MessageDigest.getInstance("SHA-256").digest(value.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }

}
