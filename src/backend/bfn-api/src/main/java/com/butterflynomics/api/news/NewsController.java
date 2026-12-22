package com.butterflynomics.api.news;

import java.util.UUID;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.butterflynomics.api.common.ApiResponse;
import com.butterflynomics.application.news.hotnews.GetHotNewsUseCase;
import com.butterflynomics.application.news.storyarticles.GetStoryArticlesUseCase;

@RestController
public class NewsController {
    private static final int DEFAULT_LIMIT = 3;
    private static final int MAX_LIMIT = 50;
    private static final int DEFAULT_ARTICLE_LIMIT = 50;
    private static final int MAX_ARTICLE_LIMIT = 100;

    private final GetHotNewsUseCase getHotNewsUseCase;
    private final GetStoryArticlesUseCase getStoryArticlesUseCase;

    public NewsController(GetHotNewsUseCase getHotNewsUseCase, GetStoryArticlesUseCase getStoryArticlesUseCase) {
        this.getHotNewsUseCase = getHotNewsUseCase;
        this.getStoryArticlesUseCase = getStoryArticlesUseCase;
    }

    @GetMapping("/api/news/hot")
    public ResponseEntity<ApiResponse<HotNewsResponse>> hot(
            @RequestParam(defaultValue = "" + DEFAULT_LIMIT) int limit) {
        int safeLimit = limit < 1 ? DEFAULT_LIMIT : Math.min(limit, MAX_LIMIT);
        return ApiResponse.ok(HotNewsResponse.from(getHotNewsUseCase.getHotNews(), safeLimit));
    }

    // Các bài báo trong một chuyện, mới đăng trước.
    @GetMapping("/api/news/hot/{storyId}/articles")
    public ResponseEntity<ApiResponse<StoryArticlesResponse>> articles(@PathVariable UUID storyId,
            @RequestParam(defaultValue = "" + DEFAULT_ARTICLE_LIMIT) int limit) {
        int safeLimit = limit < 1 ? DEFAULT_ARTICLE_LIMIT : Math.min(limit, MAX_ARTICLE_LIMIT);
        return ApiResponse.ok(StoryArticlesResponse.from(getStoryArticlesUseCase.getArticles(storyId), safeLimit));
    }
}
