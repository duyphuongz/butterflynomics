package com.butterflynomics.application.news.storysummary;

import java.util.UUID;

public interface GetStorySummaryUseCase {
    StorySummary getSummary(UUID storyId);
}
