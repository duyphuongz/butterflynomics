package com.butterflynomics.api.news;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

import com.butterflynomics.application.news.hotnews.HotNews;
import com.butterflynomics.domain.news.EventFamily;
import com.butterflynomics.domain.news.HeatLevel;
import com.butterflynomics.domain.news.NewsStory;

public record HotNewsResponse(List<Item> items, Instant updatedAt) {
    public record Item(UUID id, String title, EventFamily family, HeatLevel heat, int articleCount, int sourceCount,
            Instant firstSeenAt, String representativeUrl, String imageUrl, String analysisId) {

        static Item from(NewsStory story) {
            return new Item(
                    story.id(),
                    story.title(),
                    story.representative().family(),
                    story.heat(),
                    story.articleCount(),
                    story.sourceCount(),
                    story.firstSeenAt(),
                    story.representative().url(),
                    story.coverImage().orElse(null),
                    null);
        }
    }

    public static HotNewsResponse from(HotNews news, int limit) {
        return new HotNewsResponse(news.stories().stream().limit(limit).map(Item::from).toList(), news.updatedAt());
    }
}
