package com.asgg.api.auth;

import com.asgg.api.auth.AuthDtos.AuthSession;
import com.asgg.api.auth.AuthDtos.AuthUser;
import com.asgg.api.auth.AuthDtos.LoginRequest;
import com.asgg.api.common.ApiException;
import com.asgg.api.config.AppProperties;
import com.asgg.api.config.CoreConfig;
import com.asgg.api.security.CurrentUser;
import com.asgg.api.security.RefreshTokenService;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import java.time.Duration;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseCookie;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.CookieValue;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/auth")
public class AuthController {

    static final String REFRESH_COOKIE = "refresh_token";
    private static final String REFRESH_COOKIE_PATH = CoreConfig.API_BASE + "/auth";

    private final AuthService auth;
    private final AppProperties properties;
    private final PasswordResetService passwordReset;

    public AuthController(AuthService auth, AppProperties properties, PasswordResetService passwordReset) {
        this.passwordReset = passwordReset;
        this.auth = auth;
        this.properties = properties;
    }

    @PostMapping("/login")
    ResponseEntity<AuthSession> login(@Valid @RequestBody LoginRequest request, HttpServletResponse response) {
        return withRefreshCookie(auth.login(request.email(), request.password()), response);
    }

    @PostMapping("/forgot-password")
    ResponseEntity<Void> forgotPassword(@Valid @RequestBody AuthDtos.ForgotPasswordRequest request) {
        passwordReset.request(request.email());
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/reset-password")
    ResponseEntity<Void> resetPassword(@Valid @RequestBody AuthDtos.ResetPasswordRequest request) {
        passwordReset.reset(request.token(), request.password());
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/refresh")
    ResponseEntity<AuthSession> refresh(@CookieValue(name = REFRESH_COOKIE, required = false) String refreshToken,
            HttpServletResponse response) {
        if (refreshToken == null || refreshToken.isBlank()) {
            throw ApiException.unauthorized("Your session has ended. Please sign in again.");
        }
        try {
            return withRefreshCookie(auth.refresh(refreshToken), response);
        } catch (ApiException ex) {
            // Drop a dead cookie so the browser stops presenting it.
            if (ex.status().is4xxClientError()) {
                throw new ClearCookieException(ex, clearCookie());
            }
            throw ex;
        }
    }

    @PostMapping("/logout")
    ResponseEntity<Void> logout(@CookieValue(name = REFRESH_COOKIE, required = false) String refreshToken,
            HttpServletResponse response) {
        if (refreshToken != null && !refreshToken.isBlank()) auth.logout(refreshToken);
        response.addHeader(HttpHeaders.SET_COOKIE, clearCookie().toString());
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/me")
    AuthUser me(@AuthenticationPrincipal Jwt jwt) {
        return auth.me(CurrentUser.from(jwt).id());
    }

    // Added straight to the servlet response: ResponseEntity headers would replace the XSRF-TOKEN cookie.
    private ResponseEntity<AuthSession> withRefreshCookie(AuthService.LoginResult result, HttpServletResponse response) {
        RefreshTokenService.Issued token = result.refreshToken();
        response.addHeader(HttpHeaders.SET_COOKIE, cookie(token.value(), token.ttl()).toString());
        return ResponseEntity.ok()
                .header(HttpHeaders.CACHE_CONTROL, "no-store")
                .body(result.session());
    }

    private ResponseCookie clearCookie() {
        return cookie("", Duration.ZERO);
    }

    private ResponseCookie cookie(String value, Duration maxAge) {
        return ResponseCookie.from(REFRESH_COOKIE, value)
                .httpOnly(true)
                .secure(properties.security().cookieSecure())
                .sameSite("Strict")
                .path(REFRESH_COOKIE_PATH)
                .maxAge(maxAge)
                .build();
    }
}
