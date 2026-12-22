package com.butterflynomics.application.news.storyarticles;

import java.util.List;
import java.util.UUID;

import com.butterflynomics.domain.news.NewsArticle;

// Xem chi tiết một chuyện: gồm những bài nào, của báo nào.
public interface GetStoryArticlesUseCase {
    List<NewsArticle> getArticles(UUID storyId);
}
