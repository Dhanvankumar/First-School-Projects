package com.asgg.api.auth;

import com.asgg.api.common.ApiExceptionHandler;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

@RestControllerAdvice(assignableTypes = AuthController.class)
@Order(Ordered.HIGHEST_PRECEDENCE)
class AuthExceptionHandler {

    @ExceptionHandler(ClearCookieException.class)
    ResponseEntity<ProblemDetail> handle(ClearCookieException ex, HttpServletResponse response) {
        response.addHeader(HttpHeaders.SET_COOKIE, ex.clearCookie().toString());
        return ResponseEntity.status(ex.status())
                .body(ApiExceptionHandler.problem(ex.status(), ex.title(), ex.getMessage()));
    }
}
