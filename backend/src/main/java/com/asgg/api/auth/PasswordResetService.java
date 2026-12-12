package com.asgg.api.auth;

import com.asgg.api.activity.ActivityService;
import com.asgg.api.common.ApiException;
import com.asgg.api.security.RefreshTokenService;
import com.asgg.api.user.User;
import com.asgg.api.user.UserRepository;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.HexFormat;
import java.util.List;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Forgot-password flow: emailed one-time link (30 min), single use, revokes every session on success. */
@Service
public class PasswordResetService {

    private static final Logger log = LoggerFactory.getLogger(PasswordResetService.class);
    private static final Duration TTL = Duration.ofMinutes(30);
    private static final SecureRandom RANDOM = new SecureRandom();

    private final JdbcClient jdbc;
    private final UserRepository users;
    private final PasswordEncoder encoder;
    private final RefreshTokenService refreshTokens;
    private final ActivityService activity;
    private final Clock clock;
    private final ObjectProvider<JavaMailSender> mailSender;
    private final String publicUrl;
    private final String from;
    private final boolean logLinks;

    public PasswordResetService(JdbcClient jdbc, UserRepository users, PasswordEncoder encoder,
            RefreshTokenService refreshTokens, ActivityService activity, Clock clock,
            ObjectProvider<JavaMailSender> mailSender,
            @Value("${app.public-url:http://localhost:5173}") String publicUrl,
            @Value("${app.mail.from:no-reply@asgg.in}") String from,
            @Value("${app.mail.log-links:false}") boolean logLinks) {
        this.jdbc = jdbc;
        this.users = users;
        this.encoder = encoder;
        this.refreshTokens = refreshTokens;
        this.activity = activity;
        this.clock = clock;
        this.mailSender = mailSender;
        this.publicUrl = publicUrl.endsWith("/") ? publicUrl.substring(0, publicUrl.length() - 1) : publicUrl;
        this.from = from;
        this.logLinks = logLinks;
    }

    /** Always completes silently so the response never reveals whether an email has an account. */
    @Transactional
    public void request(String email) {
        User user = users.findByEmail(email.trim().toLowerCase()).orElse(null);
        if (user == null || !user.isEnabled() || user.getPasswordHash() == null) return;

        byte[] raw = new byte[32];
        RANDOM.nextBytes(raw);
        String token = Base64.getUrlEncoder().withoutPadding().encodeToString(raw);
        Instant now = clock.instant();
        // Only the newest link works.
        jdbc.sql("UPDATE password_reset_tokens SET used_at = :now WHERE user_id = :u AND used_at IS NULL")
                .param("now", java.sql.Timestamp.from(now)).param("u", user.getId()).update();
        jdbc.sql("""
                INSERT INTO password_reset_tokens (id, user_id, token_hash, expires_at, created_at)
                VALUES (:id, :u, :h, :exp, :now)""")
                .param("id", UUID.randomUUID()).param("u", user.getId()).param("h", hash(token))
                .param("exp", java.sql.Timestamp.from(now.plus(TTL))).param("now", java.sql.Timestamp.from(now))
                .update();
        deliver(user, publicUrl + "/reset-password?token=" + token);
    }

    @Transactional
    public void reset(String token, String newPassword) {
        List<Row> rows = jdbc.sql("""
                SELECT id, user_id, expires_at, used_at FROM password_reset_tokens WHERE token_hash = :h""")
                .param("h", hash(token))
                .query((rs, n) -> new Row(rs.getObject("id", UUID.class), rs.getObject("user_id", UUID.class),
                        rs.getTimestamp("expires_at").toInstant(), rs.getTimestamp("used_at") != null))
                .list();
        Row row = rows.isEmpty() ? null : rows.getFirst();
        if (row == null || row.used() || row.expiresAt().isBefore(clock.instant())) {
            throw ApiException.invalidField("token", "This reset link is invalid or has expired. Request a new one.");
        }
        User user = users.findById(row.userId())
                .filter(User::isEnabled)
                .orElseThrow(() -> ApiException.invalidField("token", "This reset link is invalid or has expired. Request a new one."));
        user.setPasswordHash(encoder.encode(newPassword));
        users.save(user);
        jdbc.sql("UPDATE password_reset_tokens SET used_at = :now WHERE user_id = :u AND used_at IS NULL")
                .param("now", java.sql.Timestamp.from(clock.instant())).param("u", user.getId()).update();
        refreshTokens.revokeAllForUsers(List.of(user.getId()));
        activity.record(user.getId(), user.getFullName(), user.getRole(), "password.reset", user.getEmail(),
                user.getSchool() == null ? null : user.getSchool().getId(), "Password reset via email link", clock.instant());
    }

    private void deliver(User user, String link) {
        JavaMailSender sender = mailSender.getIfAvailable();
        if (sender != null) {
            try {
                SimpleMailMessage msg = new SimpleMailMessage();
                msg.setFrom(from);
                msg.setTo(user.getEmail());
                msg.setSubject("Reset your Arun Sir Ganga Ghaat password");
                msg.setText("Hello " + user.getFullName() + ",\n\nUse this link to set a new password. It works once and expires in 30 minutes:\n\n"
                        + link + "\n\nIf you did not ask for this, ignore this email; your password stays the same.");
                sender.send(msg);
            } catch (RuntimeException ex) {
                log.error("Could not send password reset email", ex);
            }
        } else if (logLinks) {
            log.warn("DEV ONLY - no mail server configured. Password reset link for {}: {}", user.getEmail(), link);
        } else {
            log.error("Password reset requested but no mail server is configured (set spring.mail.host); nothing was sent.");
        }
    }

    private static String hash(String token) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(token.getBytes(StandardCharsets.UTF_8)));
        } catch (java.security.NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }

    private record Row(UUID id, UUID userId, Instant expiresAt, boolean used) {}
}
