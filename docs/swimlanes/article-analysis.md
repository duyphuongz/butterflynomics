# Article Analysis

A user pastes a news link and receives a report, which is also saved.

| | |
|---|---|
| Status | Planned. This document describes the design. |
| Requirements | `FR-ANL` |

![Article analysis swimlane diagram with the lanes User, System, AI and Database](images/article-analysis.png)

[How to read the diagram](README.md#how-to-read-the-diagrams)

## Steps

1. **Check the link.** The system first checks whether the link works, then whether the article is behind a paywall. It reads the article only when the link works and there is no paywall.
2. **Continue from the title.** For a broken link or a paywalled article, the user types the article title. The analysis then uses the related articles found from that title.
3. **Find related articles.** The system extracts keywords from the title and searches major free news outlets for three related articles. If it finds fewer than three, it also searches a preset list of outlets.
4. **Read the articles.** The system reads the articles it found and combines them, together with the original article when it is readable, into one context.
5. **Process the articles.** The collected articles go through the analysis pipeline described in [How it works](../../README.md#how-it-works).
6. **Produce the report.** The system shows the report to the user and saves it to the database.

TinySearch and TinyFetch are the TinyFish services used to search the web and read pages.

> Butterflynomics is an analysis and learning tool. Its output is not investment advice and does not predict stock prices.
