package com.asgg.api.security;

import com.asgg.api.common.ApiException;
import com.asgg.api.user.Role;
import java.util.UUID;
import org.springframework.security.oauth2.jwt.Jwt;

/** The authenticated caller, read from the verified access token. */
public record CurrentUser(UUID id, String fullName, Role role, UUID schoolId) {

    public static final String CLAIM_NAME = "name";
    public static final String CLAIM_ROLE = "role";
    public static final String CLAIM_SCHOOL = "schoolId";
    public static final String CLAIM_PERMISSIONS = "perms";

    public static CurrentUser from(Jwt jwt) {
        String school = jwt.getClaimAsString(CLAIM_SCHOOL);
        return new CurrentUser(UUID.fromString(jwt.getSubject()), jwt.getClaimAsString(CLAIM_NAME),
                Role.valueOf(jwt.getClaimAsString(CLAIM_ROLE)), school == null ? null : UUID.fromString(school));
    }

    public boolean isSuperAdmin() {
        return role == Role.SUPER_ADMIN;
    }

    /** Super Admins see every school; everyone else only their own. */
    public void requireSchoolAccess(UUID requestedSchoolId) {
        if (!isSuperAdmin() && !requestedSchoolId.equals(schoolId)) {
            throw ApiException.forbidden("You can only access your own school.");
        }
    }
}
