package com.butterflynomics.infrastructure.news;

import java.net.http.HttpClient;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

import com.butterflynomics.application.news.NewsSource;
import com.butterflynomics.application.news.exceptions.NewsUnavailableException;
import com.butterflynomics.application.news.SearchTopic;
import com.butterflynomics.domain.news.MajorSources;
import com.butterflynomics.domain.news.NewsArticle;

@Component
public class TinyFishNewsSource implements NewsSource {

    private static final Logger log = LoggerFactory.getLogger(TinyFishNewsSource.class);

    private static final int MINUTES_IN_24_HOURS = 1440;
    // Mỗi trang khoảng 10 bài. Mỗi lần làm mới gọi (2 + 3) x 3 chủ đề = 15 lượt, giới hạn là 30 lượt/phút.
    private static final int MAJOR_SOURCE_PAGES = 2;
    private static final int ALL_SOURCE_PAGES = 3;

    private final RestClient http;
    private final String apiKey;
    private final Clock clock;

    TinyFishNewsSource(@Value("${bfn.news.tinyfish.base-url}") String baseUrl,
            @Value("${bfn.news.tinyfish.api-key}") String apiKey, Clock clock) {
        // Đặt giới hạn chờ, để TinyFish chậm thì không kéo server của mình treo theo.
        JdkClientHttpRequestFactory requestFactory = new JdkClientHttpRequestFactory(
                HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(3)).build());
        requestFactory.setReadTimeout(Duration.ofSeconds(8));

        this.http = RestClient.builder().baseUrl(baseUrl).requestFactory(requestFactory).build();
        this.apiKey = apiKey;
        this.clock = clock;
    }

    @Override
    public List<NewsArticle> findLast24Hours(SearchTopic topic) {
        if (apiKey.isBlank()) {
            throw new NewsUnavailableException("Missing BFN_TINYFISH_API_KEY");
        }
        List<NewsArticle> articles = new ArrayList<>();
        // 1. Tìm riêng trong các nguồn lớn trước, để không sót bài của họ.
        try {
            articles.addAll(search(topic, MajorSources.domains(), MAJOR_SOURCE_PAGES));
        } catch (NewsUnavailableException ex) {
            log.warn("Major-source search failed, using the broad search only", ex);
        }
        // 2. Rồi tìm ở mọi báo. Bài trùng link sẽ được bỏ ở GetHotNewsService.
        articles.addAll(search(topic, List.of(), ALL_SOURCE_PAGES));
        return articles;
    }

    // onlyDomains rỗng nghĩa là tìm ở mọi báo.
    private List<NewsArticle> search(SearchTopic topic, List<String> onlyDomains, int pages) {
        List<NewsArticle> articles = new ArrayList<>();
        for (int page = 0; page < pages; page++) {
            List<Result> results = searchOnePage(topic, onlyDomains, page);
            for (Result result : results) {
                toArticle(result, topic).ifPresent(articles::add);
            }
            if (results.isEmpty()) {
                break; // hết bài rồi, khỏi lật trang tiếp
            }
        }
        return articles;
    }

    private List<Result> searchOnePage(SearchTopic topic, List<String> onlyDomains, int page) {
        try {
            SearchResponse response = http.get()
                    .uri(uri -> {
                        uri.queryParam("query", "{query}")
                                .queryParam("domain_type", "news")
                                .queryParam("recency_minutes", MINUTES_IN_24_HOURS)
                                .queryParam("include_thumbnail", true)
                                .queryParam("page", page);
                        if (!onlyDomains.isEmpty()) {
                            uri.queryParam("include_domains", String.join(",", onlyDomains));
                        }
                        return uri.build(topic.query());
                    })
                    .header("X-API-Key", apiKey)
                    .retrieve() // mã 4xx, 5xx sẽ ném RestClientException
                    .body(SearchResponse.class);
            return (response == null || response.results() == null) ? List.of() : response.results();
        } catch (RestClientException ex) {
            throw new NewsUnavailableException("TinyFish search failed", ex);
        }
    }

    // Đổi dữ liệu của TinyFish thành NewsArticle của mình. Thiếu thông tin thì bỏ
    // bài đó.
    private Optional<NewsArticle> toArticle(Result result, SearchTopic topic) {
        if (isBlank(result.title()) || isBlank(result.publisher()) || !isWebLink(result.url())) {
            return Optional.empty();
        }
        Optional<Instant> publishedAt = NewsDateParser.parse(result.date(), clock.instant());
        if (publishedAt.isEmpty()) {
            log.warn("Skipped article, unknown date format: '{}'", result.date());
            return Optional.empty();
        }
        return Optional.of(new NewsArticle(result.title().trim(), result.publisher().trim(), result.url().trim(),
                publishedAt.get(), topic.family(), imageUrlOf(result)));
    }

    // Người dùng sẽ bấm vào link này, nên chỉ nhận http và https.
    private static boolean isWebLink(String url) {
        return url != null && url.trim().matches("(?i)https?://\\S+");
    }

    // Chỉ nhận https, vì trình duyệt sẽ tải thẳng ảnh này. Không có ảnh thì trả null.
    private static String imageUrlOf(Result result) {
        String url = result.thumbnail_url();
        return url != null && url.trim().matches("(?i)https://\\S+") ? url.trim() : null;
    }

    private static boolean isBlank(String value) {
        return value == null || value.isBlank();
    }

    // Hình dạng JSON mà TinyFish trả về. Chỉ khai báo trường mình cần.
    // thumbnail_url giữ nguyên kiểu viết của họ để khớp tên trường JSON.
    record SearchResponse(List<Result> results) {
    }

    record Result(String title, String publisher, String url, String date, String thumbnail_url) {
    }

}
