package com.butterflynomics.infrastructure.security;

import java.util.UUID;

import javax.crypto.SecretKey;

import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtException;
import org.springframework.security.oauth2.jwt.JwtValidators;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.stereotype.Component;

import com.butterflynomics.application.auth.RefreshTokenClaims;
import com.butterflynomics.application.auth.RefreshTokenVerifier;
import com.butterflynomics.application.auth.exceptions.InvalidRefreshTokenException;

@Component
class JwtRefreshTokenVerifier implements RefreshTokenVerifier {

    private final JwtDecoder refreshDecoder;

    JwtRefreshTokenVerifier(SecretKey jwtSecretKey) {
        NimbusJwtDecoder decoder = NimbusJwtDecoder.withSecretKey(jwtSecretKey)
                .macAlgorithm(MacAlgorithm.HS256)
                .build();
        decoder.setJwtValidator(JwtValidators.createDefaultWithValidators(
                new TokenTypeValidator(TokenTypeValidator.REFRESH)));
        this.refreshDecoder = decoder;
    }

    @Override
    public RefreshTokenClaims verify(String refreshToken) {
        if (refreshToken == null || refreshToken.isBlank()) {
            throw new InvalidRefreshTokenException();
        }
        Jwt jwt;
        try {
            jwt = refreshDecoder.decode(refreshToken);
        } catch (JwtException e) {
            throw new InvalidRefreshTokenException();
        }
        if (jwt.getSubject() == null || jwt.getIssuedAt() == null) {
            throw new InvalidRefreshTokenException();
        }
        try {
            return new RefreshTokenClaims(UUID.fromString(jwt.getSubject()), jwt.getIssuedAt());
        } catch (IllegalArgumentException e) {
            throw new InvalidRefreshTokenException();
        }
    }
}