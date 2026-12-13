package com.butterflynomics.infrastructure.security;

import org.springframework.security.oauth2.core.OAuth2Error;
import org.springframework.security.oauth2.core.OAuth2ErrorCodes;
import org.springframework.security.oauth2.core.OAuth2TokenValidator;
import org.springframework.security.oauth2.core.OAuth2TokenValidatorResult;
import org.springframework.security.oauth2.jwt.Jwt;

public final class TokenTypeValidator implements OAuth2TokenValidator<Jwt> {
    static final String CLAIM = "token_type";
    static final String ACCESS = "access";
    static final String REFRESH = "refresh";

    private final String expected;

    TokenTypeValidator(String expected) {
        this.expected = expected;
    }

    @Override
    public OAuth2TokenValidatorResult validate(Jwt jwt) {
        String rawClaim = jwt.getClaimAsString(CLAIM);
        if (expected.equals(rawClaim)) {
            return OAuth2TokenValidatorResult.success();
        }

        OAuth2Error error = new OAuth2Error(
                OAuth2ErrorCodes.INVALID_TOKEN,
                "Token type must be '" + expected + "' but was '" + rawClaim + "'", null);

        return OAuth2TokenValidatorResult.failure(error);
    }
}
