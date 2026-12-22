package com.butterflynomics.application.news.exceptions;

// Không có chuyện này, hoặc danh sách tin nóng vừa được làm mới nên chuyện đó không còn.
public class StoryNotFoundException extends RuntimeException {
    public StoryNotFoundException() {
        super("News story not found");
    }
}
