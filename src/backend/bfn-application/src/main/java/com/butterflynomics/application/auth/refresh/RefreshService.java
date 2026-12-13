package com.butterflynomics.application.auth.refresh;

import com.butterflynomics.application.auth.AuthTokens;
import com.butterflynomics.application.auth.RefreshTokenClaims;
import com.butterflynomics.application.auth.RefreshTokenVerifier;
import com.butterflynomics.application.auth.TokenIssuer;
import com.butterflynomics.application.auth.exceptions.InvalidRefreshTokenException;
import com.butterflynomics.application.user.UserRepository;
import com.butterflynomics.domain.user.User;

public class RefreshService implements RefreshUseCase {
    private final RefreshTokenVerifier verifier;
    private final UserRepository users;
    private final TokenIssuer tokenIssuer;

    public RefreshService(RefreshTokenVerifier verifier, UserRepository users, TokenIssuer tokenIssuer) {
        this.verifier = verifier;
        this.users = users;
        this.tokenIssuer = tokenIssuer;
    }

    @Override
    public AuthTokens refresh(RefreshCommand command) {
        RefreshTokenClaims claims = verifier.verify(command.refreshToken());

        User user = users.findById(claims.userId()).orElseThrow(InvalidRefreshTokenException::new);
        if (!user.canLogin()) {
            throw new InvalidRefreshTokenException();
        }

        return tokenIssuer.issue((user));
    }
}
