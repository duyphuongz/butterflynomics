package com.butterflynomics.application.news.hotnews;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;

import com.butterflynomics.application.news.exceptions.NewsUnavailableException;

public class RememberedHotNews implements GetHotNewsUseCase {

    private static final Duration WAIT_AFTER_ERROR = Duration.ofMinutes(1);

    private final GetHotNewsUseCase getHotNewsUseCase;
    private final Clock clock;
    private final Duration keepFor;

    private HotNews remembered;
    private Instant askAgainAt = Instant.MIN;

    public RememberedHotNews(GetHotNewsUseCase getHotNewsUseCase, Clock clock, Duration keepFor) {
        this.getHotNewsUseCase = getHotNewsUseCase;
        this.clock = clock;
        this.keepFor = keepFor;
    }

    // synchronized: 10 người mở trang cùng lúc thì chỉ 1 người đi hỏi, 9 người còn
    // lại chờ rồi dùng chung.
    @Override
    public synchronized HotNews getHotNews() {
        Instant now = clock.instant();
        if (remembered != null && now.isBefore(askAgainAt)) {
            return remembered;
        }
        try {
            remembered = getHotNewsUseCase.getHotNews();
            askAgainAt = now.plus(keepFor);
        } catch (NewsUnavailableException ex) {
            if (remembered == null) {
                throw ex; // chưa có gì để trả
            }
            askAgainAt = now.plus(WAIT_AFTER_ERROR); // nguồn tin lỗi: trả tạm kết quả cũ, 1 phút sau thử lại
        }
        return remembered;
    }

}
