package com.asgg.api.school;

import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.List;
import java.util.Set;
import java.util.UUID;

public final class SchoolDtos {

    private SchoolDtos() {}

    static final Set<String> BOARDS = Set.of("CBSE", "ICSE", "BSEB", "State Board", "Other");
    private static final String INDIAN_MOBILE = "^(\\+91[-\\s]?)?[6-9]\\d{9}$";
    private static final String MOBILE_MESSAGE = "Enter a valid 10-digit Indian mobile number";

    /** Matches the frontend's School type. */
    public record SchoolResponse(String id, String code, String name, String city, String district, String state,
            String board, String adminName, String adminEmail, String phone, long studentCount, long teacherCount,
            SchoolStatus status, Instant createdAt, String theme, String tagline, String about) {

        static SchoolResponse of(School s) {
            return new SchoolResponse(s.getId().toString(), s.getCode(), s.getName(), s.getCity(), s.getDistrict(),
                    s.getState(), s.getBoard(), s.getAdminName(), s.getAdminEmail(), s.getPhone(),
                    s.getStudentCount(), s.getTeacherCount(), s.getStatus(), s.getCreatedAt(), s.getTheme(), s.getTagline(), s.getAbout());
        }
    }

    public record SchoolOption(String id, String name, String theme) {}

    /** The colour themes a school can choose; the frontend defines the actual palettes. */
    public static final Set<String> THEMES = Set.of("ocean", "emerald", "sunset", "royal", "rose", "teal", "amber", "violet");

    public record ProfileRequest(
            @Size(max = 160, message = "Keep the tagline under 160 characters") String tagline,
            @Size(max = 4000, message = "Keep the description under 4000 characters") String about) {}

    public record ThemeRequest(@NotBlank(message = "Choose a theme") String theme) {}

    /** Mirrors createSchoolSchema in the frontend. Values are trimmed before validation. */
    public record CreateSchoolRequest(
            @NotBlank(message = "School name is required") @Size(min = 3, max = 120, message = "School name is required")
            String name,
            @NotBlank(message = "Use 3–12 letters, numbers or dashes")
            @Pattern(regexp = "^[A-Z0-9-]{3,12}$", message = "Use 3–12 letters, numbers or dashes")
            String code,
            @NotBlank(message = "Select a board") String board,
            @NotBlank(message = "City is required") @Size(min = 2, max = 60, message = "City is required") String city,
            @NotBlank(message = "District is required") @Size(min = 2, max = 60, message = "District is required")
            String district,
            @NotBlank(message = "State is required") @Size(min = 2, max = 60, message = "State is required")
            String state,
            @NotBlank(message = MOBILE_MESSAGE) @Pattern(regexp = INDIAN_MOBILE, message = MOBILE_MESSAGE) String phone,
            @NotBlank(message = "Enter a valid email") @Email(message = "Enter a valid email") @Size(max = 254)
            String email,
            @NotBlank(message = "Admin name is required") @Size(min = 3, max = 80, message = "Admin name is required")
            String adminName,
            @NotBlank(message = "Enter a valid email") @Email(message = "Enter a valid email") @Size(max = 254)
            String adminEmail,
            @NotBlank(message = MOBILE_MESSAGE) @Pattern(regexp = INDIAN_MOBILE, message = MOBILE_MESSAGE)
            String adminPhone) {

        public CreateSchoolRequest {
            name = trim(name);
            code = code == null ? null : code.trim().toUpperCase();
            board = trim(board);
            city = trim(city);
            district = trim(district);
            state = trim(state);
            phone = trim(phone);
            email = email == null ? null : email.trim().toLowerCase();
            adminName = trim(adminName);
            adminEmail = adminEmail == null ? null : adminEmail.trim().toLowerCase();
            adminPhone = trim(adminPhone);
        }

        @AssertTrue(message = "Select a board")
        boolean isBoard() {
            return board == null || BOARDS.contains(board);
        }
    }

    public record UpdateStatusRequest(
            @NotEmpty(message = "Select at least one school") @Size(max = 200) List<@NotNull UUID> ids,
            @NotNull(message = "Choose a status") SchoolStatus status,
            @Size(max = 500) String reason) {

        public UpdateStatusRequest {
            reason = trim(reason);
        }

        @AssertTrue(message = "Choose Active or Suspended")
        boolean isStatusAllowed() {
            return status != SchoolStatus.PENDING;
        }

        @AssertTrue(message = "Give a reason of at least 10 characters")
        boolean isReason() {
            return status != SchoolStatus.SUSPENDED || (reason != null && reason.length() >= 10);
        }
    }

    private static String trim(String value) {
        return value == null ? null : value.trim();
    }
}
