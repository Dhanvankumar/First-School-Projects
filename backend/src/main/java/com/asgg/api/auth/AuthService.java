package com.asgg.api.auth;

import com.asgg.api.activity.ActivityService;
import com.asgg.api.auth.AuthDtos.AuthSession;
import com.asgg.api.auth.AuthDtos.AuthUser;
import com.asgg.api.common.ApiException;
import com.asgg.api.school.SchoolStatus;
import com.asgg.api.security.AccessTokenService;
import com.asgg.api.security.RefreshTokenService;
import com.asgg.api.user.Role;
import com.asgg.api.user.User;
import com.asgg.api.user.UserRepository;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {

    /** A valid hash compared against when the email is unknown, so timing does not reveal accounts. */
    private final String dummyHash;

    private final UserRepository users;
    private final PasswordEncoder passwordEncoder;
    private final AccessTokenService accessTokens;
    private final RefreshTokenService refreshTokens;
    private final ActivityService activity;

    public AuthService(UserRepository users, PasswordEncoder passwordEncoder, AccessTokenService accessTokens,
            RefreshTokenService refreshTokens, ActivityService activity) {
        this.users = users;
        this.passwordEncoder = passwordEncoder;
        this.accessTokens = accessTokens;
        this.refreshTokens = refreshTokens;
        this.activity = activity;
        this.dummyHash = passwordEncoder.encode(UUID.randomUUID().toString());
    }

    public record LoginResult(AuthSession session, RefreshTokenService.Issued refreshToken) {}

    @Transactional
    public LoginResult login(String email, String password) {
        User user = users.findByEmail(email.trim().toLowerCase()).orElse(null);
        String hash = user != null && user.getPasswordHash() != null ? user.getPasswordHash() : dummyHash;
        boolean matches = passwordEncoder.matches(password, hash);
        if (user == null || user.getPasswordHash() == null || !matches) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Bad credentials", "Incorrect email or password.", null);
        }
        ensureCanSignIn(user);
        activity.markActive(user.getId());
        return new LoginResult(session(user), refreshTokens.issueNewFamily(user.getId()));
    }

    @Transactional(noRollbackFor = ApiException.class)
    public LoginResult refresh(String presentedRefreshToken) {
        RefreshTokenService.Issued rotated = refreshTokens.rotate(presentedRefreshToken);
        User user = users.findWithSchoolById(rotated.userId())
                .orElseThrow(() -> ApiException.unauthorized("Your session has ended. Please sign in again."));
        ensureCanSignIn(user);
        activity.markActive(user.getId());
        return new LoginResult(session(user), rotated);
    }

    public void logout(String presentedRefreshToken) {
        refreshTokens.revoke(presentedRefreshToken);
    }

    @Transactional(readOnly = true)
    public AuthUser me(UUID userId) {
        return users.findWithSchoolById(userId).map(AuthUser::of)
                .orElseThrow(() -> ApiException.unauthorized("Your session has ended. Please sign in again."));
    }

    private AuthSession session(User user) {
        return new AuthSession(accessTokens.issue(user), accessTokens.ttlSeconds(), AuthUser.of(user));
    }

    private static void ensureCanSignIn(User user) {
        if (!user.isEnabled()) {
            throw ApiException.forbidden("This account is disabled. Contact your school administrator.");
        }
        if (user.getRole() != Role.SUPER_ADMIN && user.getSchool() != null
                && user.getSchool().getStatus() == SchoolStatus.SUSPENDED) {
            throw ApiException.forbidden("Your school's access is suspended. Contact the Super Admin.");
        }
    }
}
