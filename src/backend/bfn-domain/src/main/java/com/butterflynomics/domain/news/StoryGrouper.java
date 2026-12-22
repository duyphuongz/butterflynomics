package com.butterflynomics.domain.news;

import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;

public class StoryGrouper {
    // Phải trùng từ 40% số từ khóa trở lên (tính trên tiêu đề ngắn hơn)...
    private static final double MIN_SIMILARITY = 0.4;
    // ...và ít nhất 2 từ, để tiêu đề quá ngắn không bị gom bừa.
    private static final int MIN_SHARED_WORDS = 2;

    // Từ bài nào cũng có thì không giúp phân biệt chuyện này với chuyện kia, nên bỏ
    // qua.
    private static final Set<String> IGNORED_WORDS = Set.of(
            // từ nối tiếng Anh
            "to", "in", "of", "on", "at", "by", "is", "as", "an", "or", "up", "no", "it", "be", "he", "we", "us", "uk",
            "the", "and", "for", "with", "from", "into", "over", "after", "amid", "says", "said", "will", "its",
            "are", "new", "how", "what", "why", "could", "more", "than", "that", "this", "has", "have",
            // từ chung của cả ba chủ đề
            "trump", "administration", "government", "tariff", "trade", "export", "control", "sanction",
            "federal", "reserve", "interest", "decision", "update", "news", "live",
            // tháng và năm: bài nào cũng nhắc tới
            "january", "february", "march", "april", "may", "june", "july", "august", "september", "october",
            "november", "december", "2025", "2026", "2027");

    public List<NewsStory> group(List<NewsArticle> articles) {
        List<NewsStory> stories = new ArrayList<>();
        for (NewsArticle article : articles) {
            NewsStory sameStory = findSameStory(stories, article);
            if (sameStory == null) {
                stories.add(new NewsStory(article)); // chưa ai kể chuyện này: mở chuyện mới
            } else {
                sameStory.add(article);
            }
        }
        return stories;
    }

    private NewsStory findSameStory(List<NewsStory> stories, NewsArticle article) {
        Set<String> words = keywords(article.title());
        for (NewsStory story : stories) {
            for (NewsArticle articleFromStory : story.articles()) {
                if (isSimilar(words, keywords(articleFromStory.title()))) {
                    return story;
                }
            }
        }
        return null;
    }

    private static boolean isSimilar(Set<String> a, Set<String> b) {
        Set<String> shared = new HashSet<>(a);
        shared.retainAll(b); // chỉ giữ lại những từ có ở cả hai bên
        int shorter = Math.min(a.size(), b.size());
        return shared.size() >= MIN_SHARED_WORDS && (double) shared.size() / shorter >= MIN_SIMILARITY;
    }

    // "US agrees to extend Trump tariff refunds" -> [agree, extend, refund]
    static Set<String> keywords(String title) {
        Set<String> words = new HashSet<>();
        for (String word : title.toLowerCase(Locale.ROOT).split("[^a-z0-9]+")) {
            String singular = word.endsWith("s") ? word.substring(0, word.length() - 1) : word; // refunds -> refund
            if (singular.length() >= 2 && !IGNORED_WORDS.contains(word) && !IGNORED_WORDS.contains(singular)) {
                words.add(singular);
            }
        }
        return words;
    }
}
