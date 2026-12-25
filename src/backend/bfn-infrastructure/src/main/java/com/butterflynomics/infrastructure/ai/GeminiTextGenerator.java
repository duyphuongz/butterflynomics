package com.butterflynomics.infrastructure.ai;

import java.net.http.HttpClient;
import java.time.Duration;
import java.util.List;
import java.util.stream.Collectors;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

import com.butterflynomics.application.ai.AiUnavailableException;
import com.butterflynomics.application.ai.TextGenerator;

@Component
public class GeminiTextGenerator implements TextGenerator {

    private static final String API_REVISION = "2026-05-20";
    // Tính cả phần AI "suy nghĩ", nên để dư so với 3 câu tóm tắt.
    private static final int MAX_OUTPUT_TOKENS = 2048;

    private final RestClient http;
    private final String apiKey;
    private final String model;

    GeminiTextGenerator(@Value("${bfn.ai.gemini.base-url}") String baseUrl,
            @Value("${bfn.ai.gemini.api-key}") String apiKey,
            @Value("${bfn.ai.gemini.model}") String model) {
        JdkClientHttpRequestFactory requestFactory = new JdkClientHttpRequestFactory(
                HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(3)).build());
        requestFactory.setReadTimeout(Duration.ofSeconds(30)); // AI viết chậm hơn tìm kiếm

        this.http = RestClient.builder().baseUrl(baseUrl).requestFactory(requestFactory).build();
        this.apiKey = apiKey;
        this.model = model;
    }

    @Override
    public String generate(String instruction, String input) {
        if (apiKey.isBlank()) {
            throw new AiUnavailableException("Missing BFN_GEMINI_API_KEY");
        }
        // store = false: không nhờ Google lưu lại cuộc trò chuyện này để hỏi tiếp.
        Request request = new Request(model, instruction, input, false, new GenerationConfig(MAX_OUTPUT_TOKENS));
        try {
            Response response = http.post()
                    .uri("/v1beta/interactions")
                    .header("x-goog-api-key", apiKey)
                    .header("Api-Revision", API_REVISION)
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(request)
                    .retrieve() // mã 4xx, 5xx sẽ ném RestClientException
                    .body(Response.class);
            return textOf(response);
        } catch (RestClientException ex) {
            throw new AiUnavailableException("Gemini call failed", ex);
        }
    }

    // Gemini trả về nhiều bước (suy nghĩ, trả lời...). Chỉ lấy chữ ở bước trả lời.
    private static String textOf(Response response) {
        // "incomplete" nghĩa là câu trả lời bị cắt giữa chừng, không đem cho người dùng
        // đọc.
        if (response == null || !"completed".equals(response.status()) || response.steps() == null) {
            throw new AiUnavailableException(
                    "Gemini did not finish, status: " + (response == null ? null : response.status()));
        }
        String text = response.steps().stream()
                .filter(step -> "model_output".equals(step.type()) && step.content() != null)
                .flatMap(step -> step.content().stream())
                .filter(content -> "text".equals(content.type()) && content.text() != null)
                .map(Content::text)
                .collect(Collectors.joining())
                .trim();
        if (text.isEmpty()) {
            throw new AiUnavailableException("Gemini returned no text");
        }
        return text;
    }

    // Hình dạng JSON gửi đi và nhận về. Tên trường giữ kiểu viết của Google để khớp
    // JSON.
    record Request(String model, String system_instruction, String input, boolean store,
            GenerationConfig generation_config) {
    }

    record GenerationConfig(int max_output_tokens) {
    }

    record Response(String status, List<Step> steps) {
    }

    record Step(String type, List<Content> content) {
    }

    record Content(String type, String text) {
    }
}