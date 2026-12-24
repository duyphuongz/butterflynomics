# Hot News

The Overview page shows the three stories with the widest coverage.

| | |
|---|---|
| Status | Implemented |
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
        open["Open<br/>Overview"]
        show["See the top<br/>3 stories"]
        finish@{ shape: fr-circ, label: " " }
        error["See an error,<br/>with an option<br/>to retry"]
        stop@{ shape: fr-circ, label: " " }
    end
    subgraph be["Backend"]
        look["Look for<br/>a recent<br/>result"]
        recent@{ shape: diam, label: "Result<br/>under 15<br/>minutes old?" }
        found@{ shape: diam, label: "Search<br/>succeeded?" }
        group["Group articles<br/>by story, rank<br/>by coverage"]
        earlier@{ shape: diam, label: "Earlier<br/>result<br/>available?" }
    end
    subgraph tf["TinyFish"]
        search["Search 3 topics<br/>in last 24 hours<br/>(TinySearch)"]
    end

    start --> open --> look --> recent
    recent -- "[yes]" --> show
    recent -- "[no]" --> search --> found
    found -- "[yes]" --> group --> show
    found -- "[no]" --> earlier
    earlier -- "[yes]" --> show
    earlier -- "[no]" --> error --> stop
    show --> finish
    class start initial
    classDef initial fill:#000,stroke:#000
    open ~~~ show
    finish ~~~ error
    group ~~~ earlier
```

[How to read the diagram](README.md#how-to-read-the-diagrams)

## Notes

- The three topics are US tariffs, export controls and Federal Reserve interest rates.
- Articles about the same event are grouped into one story. Stories are ranked by the news outlets that cover them, and major outlets count more.
- A search result is reused for 15 minutes.
