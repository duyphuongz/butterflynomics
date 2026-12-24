# Sign Out

A signed-in user signs out and returns to the home page.

| | |
|---|---|
| Status | Implemented |
| Requirements | `FR-AUTH` |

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
        select["Select<br/>Sign out"]
        done["See the<br/>home page,<br/>signed out"]
        finish@{ shape: fr-circ, label: " " }
    end
    subgraph fe["Frontend"]
        home["Go to the<br/>home page"]
        clear["Remove tokens<br/>from the<br/>browser"]
    end

    start --> select --> home --> clear --> done --> finish
    class start initial
    classDef initial fill:#000,stroke:#000
```

[How to read the diagram](README.md#how-to-read-the-diagrams)
