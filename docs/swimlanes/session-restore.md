# Session Restore

The app decides which page to show when it is opened or reloaded.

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
        open["Open or<br/>reload<br/>the app"]
        login["Go to<br/>Sign in"]
        stopLogin@{ shape: fr-circ, label: " " }
        show["See the<br/>requested<br/>page"]
        finish@{ shape: fr-circ, label: " " }
        workspace["Go to the workspace"]
        stopWork@{ shape: fr-circ, label: " " }
    end
    subgraph fe["Frontend"]
        look["Look for a<br/>refresh token"]
        found@{ shape: diam, label: "Token<br/>found?" }
        guest@{ shape: diam, label: "Sign-in<br/>required?" }
        member@{ shape: diam, label: "Sign-in or<br/>sign-up<br/>page?" }
    end
    subgraph be["Backend"]
        check["Check the<br/>refresh token"]
        valid@{ shape: diam, label: "Token<br/>valid?" }
        issue["Issue a new<br/>token pair"]
    end
    subgraph db["Database"]
        accounts["«datastore»<br/>Accounts"]
    end

    start --> open --> look --> found
    found -- "[no]" --> guest
    found -- "[yes]" --> check
    accounts --> check
    check --> valid
    valid -- "[no]" --> guest
    valid -- "[yes]" --> issue --> member
    guest -- "[yes]" --> login --> stopLogin
    guest -- "[no]" --> show
    member -- "[no]" --> show
    member -- "[yes]" --> workspace --> stopWork
    show --> finish
    class start initial
    classDef initial fill:#000,stroke:#000
    finish ~~~ workspace
    stopWork ~~~ login
```

[How to read the diagram](README.md#how-to-read-the-diagrams)

## Notes

- A user with a valid refresh token stays signed in and receives a new token pair.
- A signed-in user who opens the sign-in or sign-up page goes straight to the workspace.
