package com.butterflynomics.domain.news;

public enum HeatLevel {
    RISING, HOT, VERY_HOT;

    private static final int HOT_FROM = 4;
    private static final int VERY_HOT_FROM = 8;

    public static HeatLevel fromSourceCount(int sourceCount) {
        if (sourceCount >= VERY_HOT_FROM) {
            return VERY_HOT;
        }
        if (sourceCount >= HOT_FROM) {
            return HOT;
        }
        return RISING;
    }
}
