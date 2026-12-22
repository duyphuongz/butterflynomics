package com.butterflynomics.domain.news;

import java.time.Instant;
import java.util.Objects;

// imageUrl là null khi nguồn tin không có ảnh cho bài này.
public record NewsArticle(String title, String publisher, String url, Instant publishedAt, EventFamily family,
        String imageUrl) {
    public NewsArticle {
        Objects.requireNonNull(title, "title must not be null");
        Objects.requireNonNull(publisher, "publisher must not be null");
        Objects.requireNonNull(url, "url must not be null");
        Objects.requireNonNull(publishedAt, "publishedAt must not be null");
        Objects.requireNonNull(family, "family must not be null");
    }
}
