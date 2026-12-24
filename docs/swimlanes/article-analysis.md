# Article Analysis

A user pastes a news link and receives a report, which is also saved.

| | |
|---|---|
| Status | Planned. This document describes the design. |
| Requirements | `FR-ANL` |

```mermaid
---
config:
  look: classic
  theme: neutral
  themeCSS: ".edgeLabel *{border-radius:0!important;rx:0!important}.outer-path g path{fill:#000!important}.arrowMarkerPath{d:path('M0 0L10 5L0 10M0 5H10');fill:none!important;stroke-width:1.6!important;stroke-dasharray:22.4 10!important}"
  flowchart:
    curve: linear
    diagramPadding: 8
    wrappingWidth: 260
    minNodeWidth: 40
    padding: 6
    nodeSpacing: 0
    rankSpacing: 20
---
swimlane-beta LR
    subgraph user["User"]
        start@{ shape: f-circ, label: " " }
        paste["Paste an<br/>article<br/>link"]
        broken["See that<br/>the link<br/>is broken"]
        paywall["See that the<br/>article is<br/>paywalled"]
        typeTitle["Type the<br/>article<br/>title"]
        read["Read the<br/>report"]
        finish@{ shape: fr-circ, label: " " }
    end
    subgraph system["System"]
        check["Check<br/>the link"]
        link@{ shape: diam, label: "Link<br/>works?" }
        paid@{ shape: diam, label: "Paywalled?" }
        content["Read the<br/>article"]
        keywords["Extract<br/>keywords<br/>from title"]
        searchMajor["Search major<br/>free outlets<br/>(TinySearch)"]
        enough@{ shape: diam, label: "3 articles<br/>found?" }
        searchList["Search preset<br/>outlet list<br/>(TinySearch)"]
        readMore["Read those<br/>articles<br/>(TinyFetch)"]
        context["Combine<br/>into one<br/>context"]
        output["Produce<br/>and save<br/>the report"]
    end
    subgraph ai["AI"]
        analyze["Process the<br/>collected<br/>articles"]
    end
    subgraph db["Database"]
        reports["«datastore»<br/>Reports"]
    end

    start --> paste --> check --> link
    link -- "[no]" --> broken --> typeTitle
    paid -- "[yes]" --> paywall --> typeTitle
    link -- "[yes]" --> paid -- "[no]" --> content --> keywords
    typeTitle --> keywords
    keywords --> searchMajor --> enough
    enough -- "[yes]" --> readMore
    enough -- "[no]" --> searchList --> readMore
    readMore --> context --> analyze --> output
    output --> reports
    output --> read --> finish
    class start initial
    classDef initial fill:#000,stroke:#000
```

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
