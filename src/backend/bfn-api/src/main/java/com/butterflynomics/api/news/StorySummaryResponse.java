package com.butterflynomics.api.news;

import java.time.Instant;
import java.util.List;

import com.butterflynomics.application.news.storysummary.StorySummary;

public record StorySummaryResponse(String text, List<Article> articles, Instant createdAt) {

    public record Article(String title, String publisher, String url) {
    }

    public static StorySummaryResponse from(StorySummary summary) {
        List<Article> articles = summary.articles().stream()
                .map(article -> new Article(article.title(), article.publisher(), article.url()))
                .toList();
        return new StorySummaryResponse(summary.text(), articles, summary.createdAt());
    }
}