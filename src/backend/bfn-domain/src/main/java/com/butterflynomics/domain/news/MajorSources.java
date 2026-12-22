package com.butterflynomics.domain.news;

import java.net.URI;
import java.util.List;
import java.util.Locale;
import java.util.stream.Stream;

// Các nguồn lớn được ưu tiên. Muốn thêm bớt báo thì chỉ sửa ở đây.
// Nhận ra bằng tên miền của link, vì tên báo có thể viết nhiều kiểu.
public final class MajorSources {

    // Đọc được miễn phí
    private static final List<String> FREE = List.of(
            // cơ quan Mỹ: nơi ra chính sách
            "whitehouse.gov", "federalregister.gov", "ustr.gov", "bis.gov", "treasury.gov", "federalreserve.gov",
            // hãng tin và báo
            "reuters.com", "apnews.com", "cnbc.com", "politico.com", "axios.com");

    // Đáng tin nhưng thường phải trả phí mới đọc được, nên hạn chế chọn làm bài đại diện
    private static final List<String> PAYWALLED = List.of("bloomberg.com", "wsj.com", "ft.com");

    private MajorSources() {
    }

    public static List<String> domains() {
        return Stream.concat(FREE.stream(), PAYWALLED.stream()).toList();
    }

    public static boolean isMajor(String url) {
        return matches(url, FREE) || isPaywalled(url);
    }

    public static boolean isPaywalled(String url) {
        return matches(url, PAYWALLED);
    }

    // "www.reuters.com" và "home.treasury.gov" đều tính, nhưng "fake-reuters.com" thì không.
    private static boolean matches(String url, List<String> domains) {
        String host = hostOf(url);
        return domains.stream().anyMatch(domain -> host.equals(domain) || host.endsWith("." + domain));
    }

    private static String hostOf(String url) {
        try {
            String host = URI.create(url).getHost();
            return host == null ? "" : host.toLowerCase(Locale.ROOT);
        } catch (IllegalArgumentException ex) {
            return ""; // link viết sai: coi như báo thường
        }
    }
}
