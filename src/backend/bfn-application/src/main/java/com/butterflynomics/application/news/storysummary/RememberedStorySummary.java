package com.butterflynomics.application.news.storysummary;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

public class RememberedStorySummary implements GetStorySummaryUseCase {
    private final GetStorySummaryUseCase getStorySummaryUseCase;
    private final Clock clock;
    private final Duration keepFor;
    private final Map<UUID, StorySummary> remembered = new ConcurrentHashMap<>();

    public RememberedStorySummary(GetStorySummaryUseCase getStorySummaryUseCase, Clock clock, Duration keepFor) {
        this.getStorySummaryUseCase = getStorySummaryUseCase;
        this.clock = clock;
        this.keepFor = keepFor;
    }

    // Không synchronized như RememberedHotNews: AI có thể trả lời chậm, người xem
    // chuyện khác không phải chờ.
    // Đổi lại, hai người mở cùng một chuyện cùng lúc có thể tốn hai lượt gọi.
    @Override
    public StorySummary getSummary(UUID storyId) {
        // Dọn bản quá hạn trước, để map không phình mãi.
        Instant oldestAllowed = clock.instant().minus(keepFor);
        remembered.values().removeIf(summary -> summary.createdAt().isBefore(oldestAllowed));

        StorySummary known = remembered.get(storyId);
        if (known != null) {
            return known;
        }
        StorySummary fresh = getStorySummaryUseCase.getSummary(storyId); // lỗi thì ném ra, không nhớ gì
        remembered.put(storyId, fresh);
        return fresh;
    }
}
