package com.butterflynomics.api.auth;

import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.butterflynomics.api.common.ApiResponse;
import com.butterflynomics.application.auth.AuthTokens;
import com.butterflynomics.application.auth.changepassword.ChangePasswordCommand;
import com.butterflynomics.application.auth.changepassword.ChangePasswordUseCase;
import com.butterflynomics.application.auth.login.LoginCommand;
import com.butterflynomics.application.auth.login.LoginUseCase;
import com.butterflynomics.application.auth.refresh.RefreshCommand;
import com.butterflynomics.application.auth.refresh.RefreshUseCase;
import com.butterflynomics.application.auth.register.RegisterCommand;
import com.butterflynomics.application.auth.register.RegisterUseCase;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/auth")
public class AuthController {
    private final LoginUseCase loginUseCase;
    private final RegisterUseCase registerUseCase;
    private final ChangePasswordUseCase changePasswordUseCase;
    private final RefreshUseCase refreshUseCase;

    public AuthController(LoginUseCase loginUseCase, RegisterUseCase registerUseCase,
            ChangePasswordUseCase changePasswordUseCase, RefreshUseCase refreshUseCase) {
        this.loginUseCase = loginUseCase;
        this.registerUseCase = registerUseCase;
        this.changePasswordUseCase = changePasswordUseCase;
        this.refreshUseCase = refreshUseCase;
    }

    @PostMapping("/login")
    public ResponseEntity<ApiResponse<TokenResponse>> login(@Valid @RequestBody LoginRequest request) {
        AuthTokens tokens = loginUseCase.login(new LoginCommand(request.email(), request.password()));
        return ApiResponse.ok(TokenResponse.from(tokens));
    }

    @PostMapping("/register")
    public ResponseEntity<ApiResponse<TokenResponse>> register(@Valid @RequestBody RegisterRequest request) {
        AuthTokens tokens = registerUseCase
                .register(new RegisterCommand(request.email(), request.password(), request.confirmPassword()));
        return ApiResponse.of(HttpStatus.CREATED, TokenResponse.from(tokens));
    }

    // Refresh token nằm trong body, KHÔNG nằm trong header Authorization
    @PostMapping("/refresh")
    public ResponseEntity<ApiResponse<TokenResponse>> refresh(@Valid @RequestBody RefreshRequest request) {
        AuthTokens tokens = refreshUseCase.refresh(new RefreshCommand(request.refreshToken()));
        return ApiResponse.ok(TokenResponse.from(tokens));
    }

    @PostMapping("/change-password")
    public ResponseEntity<ApiResponse<Void>> changePassword(@AuthenticationPrincipal Jwt jwt,
            @Valid @RequestBody ChangePasswordRequest request) {
        UUID userId = UUID.fromString(jwt.getSubject());
        changePasswordUseCase.changePassword(new ChangePasswordCommand(request.newPassword(),
                request.confirmNewPassword(), request.oldPassword(), userId));
        return ApiResponse.ok(null);
    }
}