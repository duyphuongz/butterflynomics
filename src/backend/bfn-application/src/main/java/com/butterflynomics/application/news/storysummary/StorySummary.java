package com.butterflynomics.application.news.storysummary;

import java.time.Instant;

public record StorySummary(String text, int articleCount, Instant createdAt) {

}
