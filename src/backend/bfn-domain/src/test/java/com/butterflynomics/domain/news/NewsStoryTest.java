package com.butterflynomics.domain.news;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.time.Instant;
import java.util.Optional;

import org.junit.jupiter.api.Test;

class NewsStoryTest {

    private static NewsArticle article(String publisher, String url) {
        return new NewsArticle("Coal tariff", publisher, url, Instant.parse("2026-12-22T08:00:00Z"),
                EventFamily.TRADE, null);
    }

    @Test
    void baoLonNangDiemHonNhungMoiBaoChiTinhMotLan() {
        NewsStory story = new NewsStory(article("Reuters", "https://www.reuters.com/a"));
        story.add(article("Reuters", "https://www.reuters.com/b"));
        story.add(article("Policy Wire", "https://policywire.example/a"));

        assertEquals(4, story.score()); // 3 + 1
        assertEquals(2, story.sourceCount()); // số hiện trên màn hình vẫn là số thật
    }

    @Test
    void baiDaiDienUuTienBaoLonDocMienPhi() {
        NewsArticle bloomberg = article("Bloomberg", "https://www.bloomberg.com/a");
        NewsArticle policyWire = article("Policy Wire", "https://policywire.example/a");
        NewsArticle cnbc = article("CNBC", "https://www.cnbc.com/a");

        NewsStory story = new NewsStory(bloomberg);
        assertEquals(bloomberg, story.representative());
        story.add(policyWire);
        assertEquals(policyWire, story.representative());
        story.add(cnbc);
        assertEquals(cnbc, story.representative());
    }

    @Test
    void tieuDeCutThiLayTieuDeDayDuCuaBaiKhac() {
        Instant at = Instant.parse("2026-12-22T08:00:00Z");
        NewsArticle cut = new NewsArticle("ADJUSTING IMPORTS OF COAL INTO THE ...", "White House",
                "https://www.whitehouse.gov/a", at, EventFamily.TRADE, null);
        NewsArticle full = new NewsArticle("Trump announces tariff on coal imports", "Policy Wire",
                "https://policywire.example/a", at, EventFamily.TRADE, null);

        NewsStory story = new NewsStory(cut);
        assertEquals("ADJUSTING IMPORTS OF COAL INTO THE ...", story.title()); // không còn bài nào khác
        story.add(full);
        assertEquals("Trump announces tariff on coal imports", story.title());
        assertEquals(cut, story.representative()); // id và link đại diện không đổi
    }

    @Test
    void tieuDeKhongCutThiGiuTieuDeBaiDaiDien() {
        NewsStory story = new NewsStory(article("Reuters", "https://www.reuters.com/a"));
        assertEquals("Coal tariff", story.title());
    }

    @Test
    void nhanRaBaoLonTheoTenMien() {
        assertTrue(MajorSources.isMajor("https://home.treasury.gov/news"));
        assertTrue(MajorSources.isMajor("https://FT.com/x"));
        assertFalse(MajorSources.isMajor("https://fake-reuters.com/x"));
        assertFalse(MajorSources.isMajor("https://reuters.com.example.org/x"));
        assertFalse(MajorSources.isMajor("link hong"));
    }

    @Test
    void anhBiaLayCuaBaiDaiDienRoiMoiToiBaiKhac() {
        Instant now = Instant.parse("2026-12-22T08:00:00Z");
        NewsStory story = new NewsStory(new NewsArticle("Coal tariff", "Policy Wire", "https://policywire.example/a",
                now, EventFamily.TRADE, null));
        assertEquals(Optional.empty(), story.coverImage());

        story.add(new NewsArticle("Coal tariff", "Harbor Ledger", "https://harbor.example/a", now, EventFamily.TRADE,
                "https://img.example/harbor.jpg"));
        assertEquals(Optional.of("https://img.example/harbor.jpg"), story.coverImage());

        story.add(new NewsArticle("Coal tariff", "CNBC", "https://www.cnbc.com/a", now.minusSeconds(60),
                EventFamily.TRADE, "https://img.example/cnbc.jpg"));
        assertEquals(Optional.of("https://img.example/cnbc.jpg"), story.coverImage());
    }
}
