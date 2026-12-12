package com.asgg.api.publicsite;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.time.LocalDate;

public final class PublicSiteDtos {

    private PublicSiteDtos() {}

    private static final String INDIAN_MOBILE = "^(\\+91[-\\s]?)?[6-9]\\d{9}$";
    private static final String MOBILE_MESSAGE = "Enter a valid 10-digit Indian mobile number";

    /** Only what a visitor may see: no administrator names or emails. */
    public record PublicSchool(String id, String name, String city, String district, String state, String board,
            String phone, String email, String theme, String tagline, String about) {}

    public record PartnerEnquiryRequest(
            @NotBlank(message = "School name is required") @Size(min = 3, max = 120, message = "School name is required")
            String schoolName,
            @NotBlank(message = "Principal name is required") @Size(min = 2, max = 80, message = "Principal name is required")
            String principalName,
            @NotBlank(message = MOBILE_MESSAGE) @Pattern(regexp = INDIAN_MOBILE, message = MOBILE_MESSAGE) String phone,
            @NotBlank(message = "Email is required") @Email(message = "Enter a valid email address")
            @Size(max = 254, message = "Email is too long") String email,
            @NotBlank(message = "City is required") @Size(min = 2, max = 60, message = "City is required") String city,
            @NotBlank(message = "District is required") @Size(min = 2, max = 60, message = "District is required")
            String district,
            @NotBlank(message = "State is required") @Size(min = 2, max = 60, message = "State is required") String state,
            @NotNull(message = "Enter the number of students") @Min(value = 1, message = "Enter the number of students")
            @Max(value = 100000, message = "Enter a realistic number") Integer studentCount,
            @Size(max = 500, message = "Keep this under 500 characters") String infrastructure,
            @Size(max = 1000, message = "Keep this under 1000 characters") String message) {}

    public record PartnerEnquiry(String id, String schoolName, String principalName, String phone, String email,
            String city, String district, String state, int studentCount, String infrastructure, String message,
            String status, String reviewNote, String reviewedBy, Instant reviewedAt, Instant createdAt) {}

    public record ReviewRequest(
            @NotBlank(message = "Choose a decision") @Pattern(regexp = "APPROVED|REJECTED", message = "Choose a decision")
            String status,
            @Size(max = 500, message = "Keep this under 500 characters") String note) {}

    public record Notice(String id, String title, String body, String category, String schoolName,
            Instant publishedAt) {}

    public record NoticeRequest(
            @NotBlank(message = "Title is required") @Size(max = 160, message = "Keep the title under 160 characters")
            String title,
            @NotBlank(message = "Write the notice") @Size(max = 4000, message = "Keep this under 4000 characters")
            String body,
            @NotBlank(message = "Choose a category")
            @Pattern(regexp = "ANNOUNCEMENT|ACADEMIC|EXAMINATION|GENERAL", message = "Choose a category")
            String category,
            String schoolId) {}

    public record Event(String id, String title, String description, String location, LocalDate startsOn,
            LocalDate endsOn, String schoolName) {}

    public record EventRequest(
            @NotBlank(message = "Title is required") @Size(max = 160, message = "Keep the title under 160 characters")
            String title,
            @NotBlank(message = "Describe the event") @Size(max = 2000, message = "Keep this under 2000 characters")
            String description,
            @Size(max = 160, message = "Keep this under 160 characters") String location,
            @NotNull(message = "Choose a start date") LocalDate startsOn,
            LocalDate endsOn,
            String schoolId) {}
}
