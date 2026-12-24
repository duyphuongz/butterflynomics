# Story Summary

A user opens a hot news story, reads its articles and expands the AI summary.

| | |
|---|---|
| Status | In progress |
| Requirements | `FR-NEWS` |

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
        open["Open the<br/>articles of<br/>a story"]
        expand["Expand the<br/>summary"]
        none["See that no<br/>summary is<br/>available"]
        stopNone@{ shape: fr-circ, label: " " }
        show["Read the<br/>summary and<br/>its sources"]
        finish@{ shape: fr-circ, label: " " }
        error["See an error,<br/>with an option<br/>to retry"]
        stopError@{ shape: fr-circ, label: " " }
    end
    subgraph be["Backend"]
        list["Return articles<br/>with links to<br/>the originals"]
        look["Look for<br/>a recent<br/>summary"]
        recent@{ shape: diam, label: "Summary<br/>under 1<br/>hour old?" }
        found@{ shape: diam, label: "Descriptions<br/>found?" }
        written@{ shape: diam, label: "Summary<br/>written?" }
    end
    subgraph press["News sites"]
        read["Provide<br/>descriptions of<br/>up to 10 articles"]
    end
    subgraph ai["AI"]
        write["Write a<br/>summary, up to<br/>3 sentences"]
    end

    start --> open --> list --> expand --> look --> recent
    recent -- "[yes]" --> show
    recent -- "[no]" --> read --> found
    found -- "[no]" --> none --> stopNone
    found -- "[yes]" --> write --> written
    written -- "[yes]" --> show
    written -- "[no]" --> error --> stopError
    show --> finish
    class start initial
    classDef initial fill:#000,stroke:#000
    stopError ~~~ show
    stopNone ~~~ expand
    found ~~~ written
    written ~~~ list
```

[How to read the diagram](README.md#how-to-read-the-diagrams)

## Notes

- The AI receives the title, publisher, publication time and short description of each article.
- The summary lists those articles as its sources.
- A summary is reused for one hour.

> Butterflynomics is an analysis and learning tool. Its output is not investment advice and does not predict stock prices.
