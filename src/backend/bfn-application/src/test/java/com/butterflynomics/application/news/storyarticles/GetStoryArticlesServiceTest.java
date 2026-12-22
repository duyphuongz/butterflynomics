package com.butterflynomics.application.news.storyarticles;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

import org.junit.jupiter.api.Test;

import com.butterflynomics.application.news.exceptions.StoryNotFoundException;
import com.butterflynomics.application.news.hotnews.HotNews;
import com.butterflynomics.domain.news.EventFamily;
import com.butterflynomics.domain.news.NewsArticle;
import com.butterflynomics.domain.news.NewsStory;

class GetStoryArticlesServiceTest {

    private static final Instant NOW = Instant.parse("2026-12-22T10:00:00Z");

    private static NewsArticle article(String publisher, int hoursAgo) {
        return new NewsArticle("Tariff refunds", publisher, "https://example.com/" + publisher,
                NOW.minusSeconds(3600L * hoursAgo), EventFamily.TRADE, null);
    }

    private static GetStoryArticlesService serviceWith(NewsStory... stories) {
        return new GetStoryArticlesService(() -> new HotNews(List.of(stories), NOW));
    }

    @Test
    void traDungBaiCuaChuyenDoMoiNhatTruoc() {
        NewsStory story = new NewsStory(article("Policy-Wire", 5));
        story.add(article("Harbor-Ledger", 1));
        story.add(article("Capital-Brief", 3));
        NewsStory other = new NewsStory(article("Market-Lens", 2));

        List<NewsArticle> articles = serviceWith(other, story).getArticles(story.id());

        assertEquals(List.of("Harbor-Ledger", "Capital-Brief", "Policy-Wire"),
                articles.stream().map(NewsArticle::publisher).toList());
    }

    @Test
    void khongCoChuyenDoThiBaoLoi() {
        NewsStory story = new NewsStory(article("Policy-Wire", 5));

        assertThrows(StoryNotFoundException.class, () -> serviceWith(story).getArticles(UUID.randomUUID()));
    }
}
