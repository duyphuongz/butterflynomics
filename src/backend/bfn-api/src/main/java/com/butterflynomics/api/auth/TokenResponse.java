package com.butterflynomics.api.auth;

import com.butterflynomics.application.auth.AuthTokens;

public record TokenResponse(String accessToken, String tokenType, long expiresIn, String refreshToken,
        long refreshExpiresIn) {

    public static TokenResponse from(AuthTokens tokens) {
        return new TokenResponse(
                tokens.accessToken().value(), "Bearer", tokens.accessToken().expiresInSeconds(),
                tokens.refreshToken().value(), tokens.refreshToken().expiresInSeconds());
    }

    @Override
    public String toString() {
        return "TokenResponse[expiresIn=" + expiresIn + ", refreshExpiresIn=" + refreshExpiresIn + "]";
    }
}
