
package com.butterflynomics.infrastructure.security;

import java.time.Instant;
import java.util.UUID;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.stereotype.Component;

import com.butterflynomics.application.auth.AccessToken;
import com.butterflynomics.application.auth.AuthTokens;
import com.butterflynomics.application.auth.RefreshToken;
import com.butterflynomics.application.auth.TokenIssuer;
import com.butterflynomics.domain.user.User;

@Component
class JwtTokenIssuer implements TokenIssuer {
    private static final String ISSUER = "butterflynomics";

    private final JwtEncoder jwtEncoder;
    private final long accessExpiresInSeconds;
    private final long refreshExpiresInSeconds;

    JwtTokenIssuer(JwtEncoder jwtEncoder,
            @Value("${bfn.security.jwt.access-expires-in-seconds}") long accessExpiresInSeconds,
            @Value("${bfn.security.jwt.refresh-expires-in-seconds}") long refreshExpiresInSeconds) {
        this.jwtEncoder = jwtEncoder;
        this.accessExpiresInSeconds = accessExpiresInSeconds;
        this.refreshExpiresInSeconds = refreshExpiresInSeconds;
    }

    @Override
    public AuthTokens issue(User user) {
        Instant now = Instant.now();
        String subject = user.getId().toString();

        JwtClaimsSet accessClaims = JwtClaimsSet.builder()
                .issuer(ISSUER)
                .id(UUID.randomUUID().toString()) // jti: mã riêng của từng token
                .subject(subject)
                .claim("email", user.getEmail().value())
                .claim(TokenTypeValidator.CLAIM, TokenTypeValidator.ACCESS)
                .issuedAt(now)
                .expiresAt(now.plusSeconds(accessExpiresInSeconds))
                .build();

        // Refresh token mang ít thông tin nhất có thể: không cần email
        JwtClaimsSet refreshClaims = JwtClaimsSet.builder()
                .issuer(ISSUER)
                .id(UUID.randomUUID().toString())
                .subject(subject)
                .claim(TokenTypeValidator.CLAIM, TokenTypeValidator.REFRESH)
                .issuedAt(now)
                .expiresAt(now.plusSeconds(refreshExpiresInSeconds))
                .build();

        return new AuthTokens(
                new AccessToken(encode(accessClaims), accessExpiresInSeconds),
                new RefreshToken(encode(refreshClaims), refreshExpiresInSeconds));
    }

    private String encode(JwtClaimsSet claims) {
        JwsHeader header = JwsHeader.with(MacAlgorithm.HS256).build();
        return jwtEncoder.encode(JwtEncoderParameters.from(header, claims)).getTokenValue();
    }
}
