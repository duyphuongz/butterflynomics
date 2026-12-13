package com.butterflynomics.application.auth;

public interface RefreshTokenVerifier {
    RefreshTokenClaims verify(String refreshToken);
}
