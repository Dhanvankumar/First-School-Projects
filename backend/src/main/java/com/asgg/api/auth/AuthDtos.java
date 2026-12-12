package com.asgg.api.auth;

import com.asgg.api.user.Role;
import com.asgg.api.user.User;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.util.List;

public final class AuthDtos {

    private AuthDtos() {}

    public record LoginRequest(
            @NotBlank(message = "Enter your email") @Email(message = "Enter a valid email") @Size(max = 254) String email,
            @NotBlank(message = "Enter your password") @Size(max = 200) String password) {}

    public record ForgotPasswordRequest(
            @NotBlank(message = "Enter your email") @Email(message = "Enter a valid email") @Size(max = 254) String email) {}

    public record ResetPasswordRequest(
            @NotBlank(message = "This reset link is invalid") @Size(max = 200) String token,
            @NotBlank(message = "Enter a new password") @Size(min = 8, message = "Password must be at least 8 characters", max = 128) String password) {}

    /** Matches the frontend's AuthUser. */
    public record AuthUser(String id, String fullName, String email, Role role, String schoolId, String schoolName,
            String avatarUrl, List<String> permissions, String schoolTheme) {

        static AuthUser of(User user) {
            var school = user.getSchool();
            return new AuthUser(user.getId().toString(), user.getFullName(), user.getEmail(), user.getRole(),
                    school == null ? null : school.getId().toString(), school == null ? null : school.getName(),
                    user.getAvatarUrl(), user.getRole().permissions(),
                    school == null ? null : school.getTheme());
        }
    }

    /** Matches the frontend's AuthSession. The refresh token travels only in the HttpOnly cookie. */
    public record AuthSession(String accessToken, long expiresIn, AuthUser user) {}
}
