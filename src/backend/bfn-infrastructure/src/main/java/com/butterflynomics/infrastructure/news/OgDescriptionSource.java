package com.butterflynomics.infrastructure.news;

import java.io.IOException;
import java.io.InputStream;
import java.net.InetAddress;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.Callable;
import java.util.concurrent.CancellationException;
import java.util.concurrent.ExecutionException;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.util.HtmlUtils;

import com.butterflynomics.application.news.ArticleDescriptionSource;

// Mở trang của từng bài báo và đọc thẻ <meta property="og:description" content="...">.
@Component
public class OgDescriptionSource implements ArticleDescriptionSource {

    private static final Logger log = LoggerFactory.getLogger(OgDescriptionSource.class);

    private static final int MAX_REDIRECTS = 3;
    private static final int MAX_BYTES = 1_000_000; // thẻ meta nằm ở đầu trang, không cần đọc hết
    private static final int MAX_LENGTH = 1_000;
    private static final int SECONDS_FOR_ALL = 8;

    // Một thẻ <meta ...>, và một thuộc tính ten="giá trị" bên trong nó.
    private static final Pattern META_TAG = Pattern.compile(
            "<meta\\b(?:[^>\"']++|\"[^\"]*+\"|'[^']*+')*+>", Pattern.CASE_INSENSITIVE);
    private static final Pattern ATTRIBUTE = Pattern.compile(
            "([\\w:-]+)\\s*=\\s*(?:\"([^\"]*)\"|'([^']*)')");

    // Tự xử lý chuyển hướng ở openPage(), vì phải kiểm tra lại từng địa chỉ mới.
    private final HttpClient http = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(3))
            .followRedirects(HttpClient.Redirect.NEVER)
            .build();

    // Mở các trang cùng lúc, chờ chung tối đa 8 giây. Trang nào chưa xong thì bỏ.
    @Override
    public Map<String, String> findDescriptions(List<String> urls) {
        List<Callable<Optional<String>>> tasks = urls.stream()
                .<Callable<Optional<String>>>map(url -> () -> descriptionIn(openPage(url)))
                .toList();
        Map<String, String> descriptions = new HashMap<>();
        try (ExecutorService executor = Executors.newVirtualThreadPerTaskExecutor()) {
            List<Future<Optional<String>>> results = executor.invokeAll(tasks, SECONDS_FOR_ALL, TimeUnit.SECONDS);
            for (int i = 0; i < urls.size(); i++) {
                String url = urls.get(i);
                try {
                    results.get(i).get().ifPresentOrElse(
                            text -> descriptions.put(url, text),
                            () -> log.info("No og:description in {}", url));
                } catch (ExecutionException ex) {
                    log.info("Cannot read {}: {}", url, ex.getCause().toString());
                } catch (CancellationException ex) {
                    log.info("Too slow, skipped {}", url);
                }
            }
        } catch (InterruptedException ex) {
            Thread.currentThread().interrupt();
        }
        return descriptions;
    }

    private String openPage(String url) throws IOException, InterruptedException {
        URI uri = URI.create(url);
        for (int i = 0; i <= MAX_REDIRECTS; i++) {
            if (!isPublicWebPage(uri)) {
                throw new IOException("Not a public web page");
            }
            HttpRequest request = HttpRequest.newBuilder(uri)
                    .timeout(Duration.ofSeconds(5))
                    .header("User-Agent", "Mozilla/5.0 (compatible; NewsSummaryBot/1.0)")
                    .header("Accept", "text/html")
                    .build();
            HttpResponse<InputStream> response = http.send(request, HttpResponse.BodyHandlers.ofInputStream());
            try (InputStream body = response.body()) {
                if (response.statusCode() == 200) {
                    return new String(body.readNBytes(MAX_BYTES), StandardCharsets.UTF_8);
                }
                Optional<String> location = response.headers().firstValue("Location");
                if (response.statusCode() / 100 != 3 || location.isEmpty()) {
                    throw new IOException("HTTP " + response.statusCode());
                }
                uri = uri.resolve(location.get());
            }
        }
        throw new IOException("Too many redirects");
    }

    // Link đến từ bên ngoài, nên không cho nó dẫn server của mình vào localhost hay
    // mạng nội bộ.
    boolean isPublicWebPage(URI uri) throws IOException {
        if (uri.getHost() == null || !List.of("http", "https").contains(uri.getScheme())) {
            return false;
        }
        for (InetAddress address : InetAddress.getAllByName(uri.getHost())) {
            if (address.isLoopbackAddress() || address.isSiteLocalAddress() || address.isLinkLocalAddress()
                    || address.isAnyLocalAddress()) {
                return false;
            }
        }
        return true;
    }

    static Optional<String> descriptionIn(String html) {
        Matcher tag = META_TAG.matcher(html);
        while (tag.find()) {
            Map<String, String> attributes = new HashMap<>();
            Matcher attribute = ATTRIBUTE.matcher(tag.group());
            while (attribute.find()) {
                String value = attribute.group(2) != null ? attribute.group(2) : attribute.group(3);
                attributes.put(attribute.group(1).toLowerCase(), value);
            }
            // Đúng chuẩn là property, nhưng có báo viết nhầm thành name.
            String key = attributes.getOrDefault("property", attributes.get("name"));
            String content = attributes.get("content");
            if ("og:description".equalsIgnoreCase(key) && content != null && !content.isBlank()) {
                String text = HtmlUtils.htmlUnescape(content).replaceAll("\\s+", " ").trim(); // &amp; thành &
                return Optional.of(text.length() > MAX_LENGTH ? text.substring(0, MAX_LENGTH) : text);
            }
        }
        return Optional.empty();
    }
}