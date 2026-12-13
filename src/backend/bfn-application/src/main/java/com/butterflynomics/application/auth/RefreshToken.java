package com.butterflynomics.application.auth;

public record RefreshToken(String value, long expiresInSeconds) {
    @Override
    public String toString() {
        return "RefreshToken[expiresInSeconds=" + expiresInSeconds + "]";
    }
}
