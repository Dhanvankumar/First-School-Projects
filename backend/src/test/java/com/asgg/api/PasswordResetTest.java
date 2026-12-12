package com.asgg.api;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.sql.Timestamp;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.HexFormat;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class PasswordResetTest {

    private static final String API = "/api/v1";
    private static final String EMAIL = "parent@asgg.in";

    @Autowired MockMvc mvc;
    @Autowired JdbcClient jdbc;

    private void login(String password, int expected) throws Exception {
        mvc.perform(post(API + "/auth/login").contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\"%s\",\"password\":\"%s\"}".formatted(EMAIL, password)))
                .andExpect(status().is(expected));
    }

    private void reset(String token, String password, int expected) throws Exception {
        mvc.perform(post(API + "/auth/reset-password").contentType(MediaType.APPLICATION_JSON)
                .content("{\"token\":\"%s\",\"password\":\"%s\"}".formatted(token, password)))
                .andExpect(status().is(expected));
    }

    private void plantToken(String token, Instant expires) throws Exception {
        String hash = HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(token.getBytes(StandardCharsets.UTF_8)));
        jdbc.sql("""
                INSERT INTO password_reset_tokens (id, user_id, token_hash, expires_at, created_at)
                VALUES (:id, (SELECT id FROM users WHERE email = :e), :h, :x, :n)""")
                .param("id", UUID.randomUUID()).param("e", EMAIL).param("h", hash)
                .param("x", Timestamp.from(expires)).param("n", Timestamp.from(Instant.now())).update();
    }

    @Test
    void forgotPasswordNeverRevealsWhetherAnAccountExists() throws Exception {
        for (String email : new String[] {EMAIL, "nobody@nowhere.example"}) {
            mvc.perform(post(API + "/auth/forgot-password").contentType(MediaType.APPLICATION_JSON)
                    .content("{\"email\":\"%s\"}".formatted(email))).andExpect(status().isNoContent());
        }
    }

    @Test
    void resetLinkWorksOnceAndOnlyBeforeItExpires() throws Exception {
        reset("not-a-real-token", "NewPassword@1", 422);

        plantToken("expired-token", Instant.now().minus(1, ChronoUnit.MINUTES));
        reset("expired-token", "NewPassword@1", 422);

        plantToken("good-token", Instant.now().plus(10, ChronoUnit.MINUTES));
        reset("good-token", "short", 422); // too short; link must stay usable
        reset("good-token", "NewPassword@1", 204);
        login("NewPassword@1", 200);
        login("Password@123", 401);
        reset("good-token", "Another@12345", 422); // single use

        plantToken("restore-token", Instant.now().plus(10, ChronoUnit.MINUTES));
        reset("restore-token", "Password@123", 204);
        login("Password@123", 200);
    }
}
