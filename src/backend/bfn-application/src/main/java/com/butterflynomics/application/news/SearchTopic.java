package com.butterflynomics.application.news;

import com.butterflynomics.domain.news.EventFamily;

public enum SearchTopic {
    US_TARIFF(EventFamily.TRADE, "US tariff"),
    US_EXPORT_CONTROL(EventFamily.EXPORT_CONTROL, "US export controls sanctions"),
    FED_RATE(EventFamily.INTEREST_RATE, "Federal Reserve interest rate");

    private final EventFamily family;
    private final String query;

    SearchTopic(EventFamily family, String query) {
        this.family = family;
        this.query = query;
    }

    public EventFamily family() {
        return family;
    }

    public String query() {
        return query;
    }
}
