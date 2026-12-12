package com.asgg.api.security;

import com.asgg.api.config.AppProperties;
import com.asgg.api.config.CoreConfig;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.time.Duration;
import java.util.List;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.factory.PasswordEncoderFactories;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationConverter;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.csrf.CookieCsrfTokenRepository;
import org.springframework.security.web.csrf.CsrfFilter;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.security.web.csrf.CsrfTokenRequestAttributeHandler;
import org.springframework.security.web.servlet.util.matcher.PathPatternRequestMatcher;
import org.springframework.security.web.util.matcher.OrRequestMatcher;
import org.springframework.security.web.util.matcher.RequestMatcher;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;
import org.springframework.web.filter.OncePerRequestFilter;

@Configuration(proxyBeanMethods = false)
@EnableMethodSecurity
public class SecurityConfig {

    private static final String AUTH = CoreConfig.API_BASE + "/auth";

    @Bean
    SecurityFilterChain apiSecurity(HttpSecurity http, AppProperties properties, ProblemResponseWriter problems,
            JwtAuthenticationConverter jwtAuthenticationConverter) throws Exception {
        PathPatternRequestMatcher.Builder paths = PathPatternRequestMatcher.withDefaults();

        // Only the cookie-authenticated endpoints need CSRF protection; bearer-token calls are immune.
        RequestMatcher cookieAuthenticated = new OrRequestMatcher(
                paths.matcher(HttpMethod.POST, AUTH + "/refresh"),
                paths.matcher(HttpMethod.POST, AUTH + "/logout"));

        CookieCsrfTokenRepository csrfRepository = CookieCsrfTokenRepository.withHttpOnlyFalse();
        csrfRepository.setCookiePath("/");
        csrfRepository.setCookieCustomizer(cookie -> cookie
                .secure(properties.security().cookieSecure())
                .sameSite("Strict")
                .maxAge(properties.security().refreshTokenTtl()));

        http
                .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .logout(logout -> logout.disable())
                .requestCache(cache -> cache.disable())
                .cors(cors -> cors.configurationSource(corsSource(properties)))
                .csrf(csrf -> csrf
                        .csrfTokenRepository(new KeepTokenRepository(csrfRepository))
                        // The SPA echoes the raw cookie value in X-XSRF-TOKEN, so no BREACH masking.
                        .csrfTokenRequestHandler(new CsrfTokenRequestAttributeHandler())
                        .requireCsrfProtectionMatcher(cookieAuthenticated))
                .addFilterAfter(new CsrfCookieFilter(), CsrfFilter.class)
                .addFilterBefore(new RateLimitFilter(properties, problems), CsrfFilter.class)
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers(HttpMethod.POST, AUTH + "/login", AUTH + "/refresh", AUTH + "/logout",
                                AUTH + "/forgot-password", AUTH + "/reset-password")
                        .permitAll()
                        .requestMatchers(HttpMethod.POST, CoreConfig.API_BASE + "/chat", CoreConfig.API_BASE + "/public/partner-enquiries")
                        .permitAll()
                        .requestMatchers(HttpMethod.GET, CoreConfig.API_BASE + "/public/**").permitAll()
                        .requestMatchers("/actuator/health/**", "/actuator/health", "/error").permitAll()
                        .requestMatchers("/v3/api-docs/**", "/swagger-ui/**", "/swagger-ui.html").permitAll()
                        .anyRequest().authenticated())
                .oauth2ResourceServer(oauth -> oauth
                        .jwt(jwt -> jwt.jwtAuthenticationConverter(jwtAuthenticationConverter))
                        .authenticationEntryPoint(problems.authenticationEntryPoint())
                        .accessDeniedHandler(problems.accessDeniedHandler()))
                .exceptionHandling(ex -> ex
                        .authenticationEntryPoint(problems.authenticationEntryPoint())
                        .accessDeniedHandler(problems.accessDeniedHandler()))
                .headers(headers -> headers
                        .contentSecurityPolicy(csp -> csp.policyDirectives("frame-ancestors 'none'"))
                        .httpStrictTransportSecurity(hsts -> hsts.maxAgeInSeconds(Duration.ofDays(365).toSeconds())));
        return http.build();
    }

    @Bean
    PasswordEncoder passwordEncoder() {
        return PasswordEncoderFactories.createDelegatingPasswordEncoder();
    }

    private static CorsConfigurationSource corsSource(AppProperties properties) {
        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        List<String> origins = properties.security().corsAllowedOrigins();
        if (origins != null && !origins.isEmpty()) {
            CorsConfiguration config = new CorsConfiguration();
            config.setAllowedOrigins(origins);
            config.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE"));
            config.setAllowedHeaders(List.of("Authorization", "Content-Type", "X-XSRF-TOKEN"));
            config.setAllowCredentials(true);
            config.setMaxAge(Duration.ofHours(1));
            source.registerCorsConfiguration(CoreConfig.API_BASE + "/**", config);
        }
        return source;
    }

    /**
     * Spring Security clears the CSRF cookie (saveToken(null)) after every bearer-authenticated call.
     * The cookie is the only copy the SPA has for the next /auth/refresh, so clearing it logged users
     * out on every second page reload. Only create/replace is allowed.
     */
    static final class KeepTokenRepository implements org.springframework.security.web.csrf.CsrfTokenRepository {
        private final org.springframework.security.web.csrf.CsrfTokenRepository delegate;

        KeepTokenRepository(org.springframework.security.web.csrf.CsrfTokenRepository delegate) {
            this.delegate = delegate;
        }

        @Override
        public CsrfToken generateToken(HttpServletRequest request) {
            return delegate.generateToken(request);
        }

        @Override
        public void saveToken(CsrfToken token, HttpServletRequest request, HttpServletResponse response) {
            if (token != null) delegate.saveToken(token, request, response);
        }

        @Override
        public CsrfToken loadToken(HttpServletRequest request) {
            return delegate.loadToken(request);
        }
    }

    /** Spring Security loads CSRF tokens lazily; this makes sure the XSRF-TOKEN cookie is sent. */
    static final class CsrfCookieFilter extends OncePerRequestFilter {
        @Override
        protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
                throws ServletException, IOException {
            if (request.getRequestURI().startsWith(AUTH + "/")) {
                CsrfToken token = (CsrfToken) request.getAttribute(CsrfToken.class.getName());
                if (token != null) token.getToken();
            }
            chain.doFilter(request, response);
        }
    }
}
