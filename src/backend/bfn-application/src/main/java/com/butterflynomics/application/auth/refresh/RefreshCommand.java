package com.butterflynomics.application.auth.refresh;

public record RefreshCommand(String refreshToken) {
    @Override
    public String toString() {
        return "RefreshCommand[refreshToken=****]";
    }
}
