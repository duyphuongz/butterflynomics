package com.butterflynomics.application.auth;

import java.util.Objects;

public record AuthTokens(AccessToken accessToken, RefreshToken refreshToken) {
    public AuthTokens {
        Objects.requireNonNull(accessToken, "accessToken must not be null");
        Objects.requireNonNull(refreshToken, "refreshToken must not be null");
    }
}
