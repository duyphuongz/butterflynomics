package com.butterflynomics.api.news;

import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

import com.butterflynomics.domain.news.NewsArticle;

// Đúng kiểu { items: ClusterArticle[] } bên frontend (workspace.types.ts).
// imageUrl là null thì frontend dùng ảnh minh họa theo nhóm chủ đề.
public record StoryArticlesResponse(List<Item> items) {

    public record Item(UUID id, String title, String publisher, String url, Instant publishedAt,
            String imageUrl) {

        static Item from(NewsArticle article) {
            return new Item(
                    UUID.nameUUIDFromBytes(article.url().getBytes(StandardCharsets.UTF_8)),
                    article.title(),
                    article.publisher(),
                    article.url(),
                    article.publishedAt(),
                    article.imageUrl());
        }
    }

    public static StoryArticlesResponse from(List<NewsArticle> articles, int limit) {
        return new StoryArticlesResponse(articles.stream().limit(limit).map(Item::from).toList());
    }
}
