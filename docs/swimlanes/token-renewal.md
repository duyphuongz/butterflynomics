# Token Renewal

The frontend renews the tokens in the background while the user works.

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
        act["Do something<br/>that needs<br/>sign-in"]
        error["See the error,<br/>stay signed in"]
        stopError@{ shape: fr-circ, label: " " }
        login["Go to<br/>Sign in"]
        stopLogin@{ shape: fr-circ, label: " " }
        result["Get the<br/>result"]
        finish@{ shape: fr-circ, label: " " }
    end
    subgraph fe["Frontend"]
        check["Check the<br/>access token"]
        fresh@{ shape: diam, label: "Access<br/>token<br/>valid?" }
        clear["Clear the<br/>session"]
        answer@{ shape: diam, label: "Renewal<br/>result?" }
    end
    subgraph be["Backend"]
        renew["Process the<br/>token renewal"]
        handle["Process<br/>the request"]
    end
    subgraph db["Database"]
        accounts["«datastore»<br/>Accounts"]
    end

    start --> act --> check --> fresh
    fresh -- "[yes]" --> handle
    fresh -- "[no]" --> renew
    accounts --> renew
    renew --> answer
    answer -- "[network or<br/>server error]" --> error --> stopError
    answer -- "[token rejected]" --> clear --> login --> stopLogin
    answer -- "[new tokens]" --> handle
    handle --> result --> finish
    class start initial
    classDef initial fill:#000,stroke:#000
    stopLogin ~~~ error
    stopError ~~~ result
```

[How to read the diagram](README.md#how-to-read-the-diagrams)

## Notes

- Tokens are renewed when the access token has less than 30 seconds left.
- The backend checks the refresh token and issues a new token pair only when it is valid.
- If the server answers `401`, the frontend renews the tokens and sends the request once more.
- After signing in again, the user returns to the page they were on.
