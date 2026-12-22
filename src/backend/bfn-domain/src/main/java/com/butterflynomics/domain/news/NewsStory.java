package com.butterflynomics.domain.news;

import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.UUID;
import java.util.stream.Collectors;
import java.util.stream.Stream;

public class NewsStory {
    private static final int MAJOR_SOURCE_POINTS = 3;
    private static final int OTHER_SOURCE_POINTS = 1;

    private final List<NewsArticle> articles = new ArrayList<>();

    public NewsStory(NewsArticle firstArticle) {
        articles.add(firstArticle);
    }

    public void add(NewsArticle article) {
        articles.add(article);
    }

    public List<NewsArticle> articles() {
        return List.copyOf(articles);
    }

    // Chưa có database nên chưa có id thật. Sinh id từ link của bài đại diện: cùng
    // link thì luôn ra cùng id.
    public UUID id() {
        return UUID.nameUUIDFromBytes(representative().url().getBytes(StandardCharsets.UTF_8));
    }

    public List<NewsArticle> articlesNewestFirst() {
        return articles.stream().sorted(Comparator.comparing(NewsArticle::publishedAt).reversed()).toList();
    }

    // Bài đại diện: ưu tiên báo lớn đọc miễn phí, rồi báo thường, cuối cùng mới tới báo trả phí.
    // min() giữ bài đứng trước khi bằng nhau.
    public NewsArticle representative() {
        return articles.stream().min(Comparator.comparingInt(NewsStory::representativeRank)).orElseThrow();
    }

    // Tiêu đề hiển thị: lấy của bài đại diện. Nguồn tin hay cắt cụt tiêu đề ("... "), khi đó dùng
    // tiêu đề đầy đủ của bài khác trong cùng chuyện (cùng thứ tự ưu tiên như bài đại diện).
    // Bài nào cũng cụt thì đành giữ tiêu đề của bài đại diện.
    public String title() {
        NewsArticle representative = representative();
        if (!isTruncated(representative.title())) {
            return representative.title();
        }
        return articles.stream()
                .filter(article -> !isTruncated(article.title()))
                .min(Comparator.comparingInt(NewsStory::representativeRank))
                .orElse(representative)
                .title();
    }

    private static boolean isTruncated(String title) {
        String trimmed = title.stripTrailing();
        return trimmed.endsWith("...") || trimmed.endsWith("\u2026");
    }

    private static int representativeRank(NewsArticle article) {
        if (MajorSources.isPaywalled(article.url())) {
            return 2;
        }
        return MajorSources.isMajor(article.url()) ? 0 : 1;
    }

    // Ảnh bìa: của bài đại diện, không có thì của bài mới nhất có ảnh.
    public Optional<String> coverImage() {
        return Stream.concat(Stream.of(representative()), articlesNewestFirst().stream())
                .map(NewsArticle::imageUrl)
                .filter(Objects::nonNull)
                .findFirst();
    }

    // Điểm để xếp hạng: mỗi tòa soạn góp điểm một lần, báo lớn 3 điểm, báo thường 1 điểm.
    public int score() {
        Map<String, Boolean> majorByPublisher = articles.stream().collect(Collectors.toMap(
                article -> article.publisher().toLowerCase(),
                article -> MajorSources.isMajor(article.url()),
                Boolean::logicalOr));
        return majorByPublisher.values().stream()
                .mapToInt(major -> major ? MAJOR_SOURCE_POINTS : OTHER_SOURCE_POINTS)
                .sum();
    }

    public int articleCount() {
        return articles.size();
    }

    public int sourceCount() {
        return (int) articles.stream()
                .map(article -> article.publisher().toLowerCase())
                .distinct()
                .count();
    }

    public HeatLevel heat() {
        return HeatLevel.fromSourceCount(sourceCount());
    }

    public Instant firstSeenAt() {
        return articles.stream().map(NewsArticle::publishedAt).min(Instant::compareTo).orElseThrow();
    }

    public Instant latestAt() {
        return articles.stream().map(NewsArticle::publishedAt).max(Instant::compareTo).orElseThrow();
    }
}
