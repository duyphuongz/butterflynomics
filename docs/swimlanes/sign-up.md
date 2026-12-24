# Sign Up

A visitor creates an account and enters the workspace.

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
        open["Open<br/>Sign up"]
        fill["Enter email,<br/>password<br/>twice"]
        error["See the error<br/>under the field"]
        stop@{ shape: fr-circ, label: " " }
        enter["Enter the<br/>workspace"]
        finish@{ shape: fr-circ, label: " " }
    end
    subgraph fe["Frontend"]
        validate["Validate<br/>the input"]
        valid@{ shape: diam, label: "Input<br/>valid?" }
        keep["Keep session<br/>until the tab<br/>is closed"]
    end
    subgraph be["Backend"]
        find["Look up<br/>the email"]
        known@{ shape: diam, label: "Email<br/>registered?" }
        create["Hash password,<br/>create<br/>account"]
        issue["Issue access<br/>and refresh<br/>tokens"]
    end
    subgraph db["Database"]
        accounts["«datastore»<br/>Accounts"]
    end

    start --> open --> fill --> validate --> valid
    valid -- "[no]" --> error
    valid -- "[yes]" --> find
    accounts --> find
    find --> known
    known -- "[yes]" --> error
    known -- "[no]" --> create
    error --> stop
    create --> accounts
    create --> issue --> keep --> enter --> finish
    class start initial
    classDef initial fill:#000,stroke:#000
    stop ~~~ enter
```

[How to read the diagram](README.md#how-to-read-the-diagrams)

## Notes

- The form asks for a password of at least 8 characters, with an uppercase letter and a special character.
- Signing up also signs the user in.
