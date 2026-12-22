package com.butterflynomics.application.news.exceptions;

public class NoArticleDescriptionException extends RuntimeException {
    public NoArticleDescriptionException() {
        super("No article description available for this story");
    }
}
