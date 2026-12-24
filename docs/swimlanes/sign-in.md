# Sign In

A user signs in with email and password.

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
        open["Open<br/>Sign in"]
        fill["Enter<br/>email and<br/>password"]
        error["See<br/>the error"]
        stop@{ shape: fr-circ, label: " " }
        back["Return to the<br/>previous page<br/>or workspace"]
        finish@{ shape: fr-circ, label: " " }
    end
    subgraph fe["Frontend"]
        validate["Validate<br/>the input"]
        valid@{ shape: diam, label: "Input<br/>valid?" }
        keep["Keep session<br/>until tab closes;<br/>longer with<br/>Remember me"]
    end
    subgraph be["Backend"]
        check["Check email<br/>and password"]
        match@{ shape: diam, label: "Email and<br/>password<br/>correct?" }
        issue["Issue access<br/>and refresh<br/>tokens"]
    end
    subgraph db["Database"]
        accounts["«datastore»<br/>Accounts"]
    end

    start --> open --> fill --> validate --> valid
    valid -- "[no]" --> error
    valid -- "[yes]" --> check
    accounts --> check
    check --> match
    match -- "[no]" --> error
    match -- "[yes]" --> issue
    error --> stop
    issue --> keep --> back --> finish
    class start initial
    classDef initial fill:#000,stroke:#000
    stop ~~~ issue
    stop ~~~ keep
```

[How to read the diagram](README.md#how-to-read-the-diagrams)

## Notes

- An access token is valid for 30 minutes and a refresh token for 14 days.
- With **Remember me**, the session continues after the browser is closed.
