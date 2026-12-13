package com.butterflynomics.application.auth.refresh;

import com.butterflynomics.application.auth.AuthTokens;

public interface RefreshUseCase {
    AuthTokens refresh(RefreshCommand command);
}
