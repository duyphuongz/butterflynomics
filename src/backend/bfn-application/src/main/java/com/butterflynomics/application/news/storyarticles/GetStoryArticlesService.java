package com.butterflynomics.application.news.storyarticles;

import java.util.List;
import java.util.UUID;

import com.butterflynomics.application.news.exceptions.StoryNotFoundException;
import com.butterflynomics.application.news.hotnews.GetHotNewsUseCase;
import com.butterflynomics.domain.news.NewsArticle;
import com.butterflynomics.domain.news.NewsStory;

// Không gọi TinyFish thêm lần nào: các bài đã nằm sẵn trong kết quả tin nóng đang nhớ.
public class GetStoryArticlesService implements GetStoryArticlesUseCase {

    private final GetHotNewsUseCase getHotNewsUseCase;

    public GetStoryArticlesService(GetHotNewsUseCase getHotNewsUseCase) {
        this.getHotNewsUseCase = getHotNewsUseCase;
    }

    @Override
    public List<NewsArticle> getArticles(UUID storyId) {
        return getHotNewsUseCase.getHotNews().stories().stream()
                .filter(story -> story.id().equals(storyId))
                .findFirst()
                .map(NewsStory::articlesNewestFirst)
                .orElseThrow(StoryNotFoundException::new);
    }
}
