package com.asgg.api.security;

import com.asgg.api.config.AppProperties;
import com.asgg.api.user.User;
import java.time.Clock;
import java.time.Instant;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.stereotype.Service;

/** Issues short-lived HS256 access tokens. The browser keeps them in memory only. */
@Service
public class AccessTokenService {

    private final JwtEncoder encoder;
    private final AppProperties properties;
    private final Clock clock;

    public AccessTokenService(JwtEncoder encoder, AppProperties properties, Clock clock) {
        this.encoder = encoder;
        this.properties = properties;
        this.clock = clock;
    }

    public String issue(User user) {
        Instant now = clock.instant();
        JwtClaimsSet.Builder claims = JwtClaimsSet.builder()
                .issuer(properties.security().jwtIssuer())
                .subject(user.getId().toString())
                .issuedAt(now)
                .expiresAt(now.plus(properties.security().accessTokenTtl()))
                .claim(CurrentUser.CLAIM_NAME, user.getFullName())
                .claim(CurrentUser.CLAIM_ROLE, user.getRole().name())
                .claim(CurrentUser.CLAIM_PERMISSIONS, user.getRole().permissions());
        if (user.getSchool() != null) claims.claim(CurrentUser.CLAIM_SCHOOL, user.getSchool().getId().toString());
        JwsHeader header = JwsHeader.with(MacAlgorithm.HS256).build();
        return encoder.encode(JwtEncoderParameters.from(header, claims.build())).getTokenValue();
    }

    public long ttlSeconds() {
        return properties.security().accessTokenTtl().toSeconds();
    }
}
