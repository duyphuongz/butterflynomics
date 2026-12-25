package com.butterflynomics.application.news.storysummary;

import java.time.Instant;
import java.util.List;

import com.butterflynomics.domain.news.NewsArticle;

// articles: những bài mà AI đã đọc mô tả để viết đoạn này.
public record StorySummary(String text, List<NewsArticle> articles, Instant createdAt) {

}
