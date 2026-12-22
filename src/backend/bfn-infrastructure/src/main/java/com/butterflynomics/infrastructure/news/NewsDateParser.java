package com.butterflynomics.infrastructure.news;

import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeParseException;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Locale;
import java.util.Optional;
import java.util.function.Function;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

public class NewsDateParser {
    private static final Pattern AGO = Pattern.compile("(\\d+)\\s+(minute|hour|day)s?\\s+ago");
    private static final DateTimeFormatter MONTH_NAME = DateTimeFormatter.ofPattern("MMM d, yyyy", Locale.ENGLISH);

    private static final List<Function<String, Instant>> FORMATS = List.of(
            text -> OffsetDateTime.parse(text).toInstant(), // 2026-12-18T14:19:00Z
            text -> LocalDateTime.parse(text).toInstant(ZoneOffset.UTC), // 2026-12-18T14:19:00
            text -> LocalDate.parse(text).atStartOfDay(ZoneOffset.UTC).toInstant(), // 2026-12-18
            text -> LocalDate.parse(text, MONTH_NAME).atStartOfDay(ZoneOffset.UTC).toInstant()); // Dec 18, 2026

    private NewsDateParser() {
    }

    static Optional<Instant> parse(String text, Instant now) {
        if (text == null || text.isBlank()) {
            return Optional.empty();
        }
        String value = text.trim();

        Matcher ago = AGO.matcher(value.toLowerCase(Locale.ROOT)); // "3 hours ago"
        if (ago.matches()) {
            long amount = Long.parseLong(ago.group(1));
            ChronoUnit unit = ChronoUnit.valueOf(ago.group(2).toUpperCase(Locale.ROOT) + "S");
            return Optional.of(now.minus(amount, unit));
        }
        for (Function<String, Instant> format : FORMATS) {
            try {
                return Optional.of(format.apply(value));
            } catch (DateTimeParseException ex) {
                // không phải dạng này, thử dạng tiếp theo
            }
        }
        return Optional.empty();
    }
}
