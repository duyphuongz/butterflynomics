# Change Password

A signed-in user changes their password on the Account page.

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
        open["Open<br/>Account"]
        fill["Enter current<br/>password, new<br/>one twice"]
        error["See the error<br/>under the field"]
        stop@{ shape: fr-circ, label: " " }
        done["See the<br/>confirmation,<br/>stay signed in"]
        finish@{ shape: fr-circ, label: " " }
    end
    subgraph fe["Frontend"]
        validate["Validate the<br/>new password"]
        valid@{ shape: diam, label: "New<br/>password<br/>valid?" }
    end
    subgraph be["Backend"]
        check["Check the<br/>current<br/>password"]
        match@{ shape: diam, label: "Current<br/>password<br/>correct?" }
        save["Hash and save<br/>the new<br/>password"]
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
    match -- "[yes]" --> save
    error --> stop
    save --> accounts
    save --> done --> finish
    class start initial
    classDef initial fill:#000,stroke:#000
    stop ~~~ done
```

[How to read the diagram](README.md#how-to-read-the-diagrams)

## Notes

- The new password follows the same rules as in [Sign Up](sign-up.md).
- The user stays signed in after the change.
