package com.butterflynomics.application.auth;

import java.time.Instant;
import java.util.UUID;

public record RefreshTokenClaims(UUID userId, Instant issuedAt) {

}
