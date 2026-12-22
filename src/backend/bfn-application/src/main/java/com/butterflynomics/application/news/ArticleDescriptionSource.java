package com.butterflynomics.application.news;

import java.util.List;
import java.util.Map;

public interface ArticleDescriptionSource {
    Map<String, String> findDescriptions(List<String> urls);
}
