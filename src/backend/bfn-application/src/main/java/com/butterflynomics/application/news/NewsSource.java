package com.butterflynomics.application.news;

import java.util.List;

import com.butterflynomics.domain.news.NewsArticle;

public interface NewsSource {
    List<NewsArticle> findLast24Hours(SearchTopic topic);
}
