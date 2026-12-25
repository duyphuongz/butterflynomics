package com.butterflynomics.api.config;

import java.time.Clock;
import java.time.Duration;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import com.butterflynomics.application.ai.TextGenerator;
import com.butterflynomics.application.auth.PasswordHasher;
import com.butterflynomics.application.auth.RefreshTokenVerifier;
import com.butterflynomics.application.auth.TokenIssuer;
import com.butterflynomics.application.auth.changepassword.ChangePasswordService;
import com.butterflynomics.application.auth.changepassword.ChangePasswordUseCase;
import com.butterflynomics.application.auth.login.LoginService;
import com.butterflynomics.application.auth.login.LoginUseCase;
import com.butterflynomics.application.auth.refresh.RefreshService;
import com.butterflynomics.application.auth.refresh.RefreshUseCase;
import com.butterflynomics.application.auth.register.RegisterService;
import com.butterflynomics.application.auth.register.RegisterUseCase;
import com.butterflynomics.application.news.hotnews.GetHotNewsService;
import com.butterflynomics.application.news.hotnews.GetHotNewsUseCase;
import com.butterflynomics.application.news.storyarticles.GetStoryArticlesService;
import com.butterflynomics.application.news.storyarticles.GetStoryArticlesUseCase;
import com.butterflynomics.application.news.storysummary.GetStorySummaryService;
import com.butterflynomics.application.news.storysummary.GetStorySummaryUseCase;
import com.butterflynomics.application.news.storysummary.RememberedStorySummary;
import com.butterflynomics.application.news.ArticleDescriptionSource;
import com.butterflynomics.application.news.NewsSource;
import com.butterflynomics.application.news.hotnews.RememberedHotNews;
import com.butterflynomics.application.user.UserRepository;

@Configuration
public class UseCaseConfig {

    @Bean
    LoginUseCase loginUseCase(UserRepository users, PasswordHasher passwordHasher, TokenIssuer issuer) {
        return new LoginService(users, passwordHasher, issuer);
    }

    @Bean
    RegisterUseCase registerUseCase(UserRepository users, PasswordHasher passwordHasher, TokenIssuer issuer) {
        return new RegisterService(users, passwordHasher, issuer);
    }

    @Bean
    ChangePasswordUseCase changePasswordUseCase(UserRepository userRepository, PasswordHasher passwordHasher) {
        return new ChangePasswordService(userRepository, passwordHasher);
    }

    @Bean
    RefreshUseCase refreshUseCase(RefreshTokenVerifier verifier, UserRepository users, TokenIssuer issuer) {
        return new RefreshService(verifier, users, issuer);
    }

    @Bean
    Clock clock() {
        return Clock.systemUTC();
    }

    @Bean
    GetHotNewsUseCase getHotNewsUseCase(NewsSource newsSource, Clock clock) {
        GetHotNewsService service = new GetHotNewsService(newsSource, clock);
        return new RememberedHotNews(service, clock, Duration.ofMinutes(15));
    }

    // Dùng chung bean ở trên, nên cũng dùng chung trí nhớ 15 phút.
    @Bean
    GetStoryArticlesUseCase getStoryArticlesUseCase(GetHotNewsUseCase getHotNewsUseCase) {
        return new GetStoryArticlesService(getHotNewsUseCase);
    }

    @Bean
    GetStorySummaryUseCase getStorySummaryUseCase(GetStoryArticlesUseCase getStoryArticlesUseCase,
            ArticleDescriptionSource descriptionSource, TextGenerator textGenerator, Clock clock) {
        GetStorySummaryService service = new GetStorySummaryService(getStoryArticlesUseCase, descriptionSource,
                textGenerator, clock);
        return new RememberedStorySummary(service, clock, Duration.ofHours(1));
    }
}
