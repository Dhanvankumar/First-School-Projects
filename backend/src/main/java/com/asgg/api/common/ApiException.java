package com.asgg.api.common;

import java.util.List;
import java.util.Map;
import org.springframework.http.HttpStatus;

/** A failure that maps straight onto an RFC 9457 problem response. */
public class ApiException extends RuntimeException {

    private final HttpStatus status;
    private final String title;
    private final Map<String, List<String>> fieldErrors;

    public ApiException(HttpStatus status, String title, String detail, Map<String, List<String>> fieldErrors) {
        super(detail != null ? detail : title);
        this.status = status;
        this.title = title;
        this.fieldErrors = fieldErrors == null ? Map.of() : Map.copyOf(fieldErrors);
    }

    public static ApiException notFound(String detail) {
        return new ApiException(HttpStatus.NOT_FOUND, "Not found", detail, null);
    }

    public static ApiException forbidden(String detail) {
        return new ApiException(HttpStatus.FORBIDDEN, "Forbidden", detail, null);
    }

    public static ApiException unauthorized(String detail) {
        return new ApiException(HttpStatus.UNAUTHORIZED, "Unauthorized", detail, null);
    }

    public static ApiException conflict(String detail) {
        return new ApiException(HttpStatus.CONFLICT, "Conflict", detail, null);
    }

    public static ApiException unavailable(String detail) {
        return new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "Service unavailable", detail, null);
    }

    public static ApiException unavailableUpstream() {
        return new ApiException(HttpStatus.BAD_GATEWAY, "Assistant unavailable",
                "The assistant is unavailable right now. Please try again shortly.", null);
    }

    /** 422 with one field error, mapped by the frontend straight onto the form field. */
    public static ApiException invalidField(String field, String message) {
        return new ApiException(HttpStatus.UNPROCESSABLE_CONTENT, "Validation failed", message,
                Map.of(field, List.of(message)));
    }

    public static ApiException invalid(String detail) {
        return new ApiException(HttpStatus.UNPROCESSABLE_CONTENT, "Validation failed", detail, null);
    }

    public HttpStatus status() {
        return status;
    }

    public String title() {
        return title;
    }

    public Map<String, List<String>> fieldErrors() {
        return fieldErrors;
    }
}
