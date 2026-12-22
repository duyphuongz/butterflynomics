package com.butterflynomics.application.news.hotnews;

import java.time.Clock;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

import com.butterflynomics.application.news.NewsSource;
import com.butterflynomics.application.news.SearchTopic;
import com.butterflynomics.domain.news.NewsArticle;
import com.butterflynomics.domain.news.NewsStory;
import com.butterflynomics.domain.news.StoryGrouper;

public class GetHotNewsService implements GetHotNewsUseCase {

    private final NewsSource newsSource;
    private final Clock clock;
    private final StoryGrouper grouper = new StoryGrouper();

    public GetHotNewsService(NewsSource newsSource, Clock clock) {
        this.newsSource = newsSource;
        this.clock = clock;
    }

    @Override
    public HotNews getHotNews() {
        // 1. Tìm bài theo từng chủ đề
        List<NewsArticle> articles = new ArrayList<>();
        Set<String> seenUrls = new HashSet<>();
        for (SearchTopic topic : SearchTopic.values()) {
            for (NewsArticle article : newsSource.findLast24Hours(topic)) {
                // Một bài có thể hiện ra ở hai chủ đề. add() trả false nghĩa là link này có
                // rồi.
                if (seenUrls.add(article.url())) {
                    articles.add(article);
                }
            }
        }

        // 2. Gom các bài cùng một chuyện
        List<NewsStory> stories = new ArrayList<>(grouper.group(articles));

        // 3. Điểm cao nhất lên đầu: càng nhiều tòa soạn viết càng cao, báo lớn nặng điểm hơn.
        // Bằng nhau thì chuyện có bài mới hơn đứng trước.
        stories.sort(Comparator.comparingInt(NewsStory::score)
                .thenComparing(NewsStory::latestAt)
                .reversed());

        return new HotNews(stories, clock.instant());
    }

}
