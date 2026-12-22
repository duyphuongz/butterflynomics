package com.butterflynomics.application.news.hotnews;

import java.time.Instant;
import java.util.List;

import com.butterflynomics.domain.news.NewsStory;

public record HotNews(List<NewsStory> stories, Instant updatedAt) {
    public HotNews {
        stories = List.copyOf(stories);
    }
}
