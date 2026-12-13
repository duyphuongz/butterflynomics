package com.butterflynomics.application.auth.login;

import com.butterflynomics.application.auth.AccessToken;
import com.butterflynomics.application.auth.AuthTokens;

// Login nhận vào một Command 
// Trả về một access token
// Use case ta viêt bằng ngôn ngữ thuần với bỏ framework
public interface LoginUseCase {
    AuthTokens login(LoginCommand command);
}
