package com.asgg.api.auth;

import com.asgg.api.common.ApiException;
import org.springframework.http.ResponseCookie;

/** An auth failure whose response must also delete the refresh cookie. */
class ClearCookieException extends ApiException {

    private final ResponseCookie clearCookie;

    ClearCookieException(ApiException cause, ResponseCookie clearCookie) {
        super(cause.status(), cause.title(), cause.getMessage(), cause.fieldErrors());
        this.clearCookie = clearCookie;
    }

    ResponseCookie clearCookie() {
        return clearCookie;
    }
}
