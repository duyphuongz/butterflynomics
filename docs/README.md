# Butterflynomics Documentation

*First the panic. Then the pattern.*

This folder holds the official documentation for Butterflynomics: what the system must do, how it is built, and how its main flows work.

## Contents

| Path | Contents | Status |
|---|---|---|
| [`requirements/srs.md`](requirements/srs.md) | Software Requirements Specification | Draft |
| `architecture/` | System overview, backend and frontend architecture, data model, architecture decision records | Planned |
| `flows/` | Step-by-step descriptions of system flows, with sequence diagrams and flowcharts | Planned |
| [`swimlanes/`](swimlanes/README.md) | Swimlane diagrams, one document per function | Current |
| [`product/butterflynomics-mvp-proposal-v0.3.md`](product/butterflynomics-mvp-proposal-v0.3.md) | Original MVP proposal (Vietnamese). To be superseded by the SRS. | Final |
| `assets/` | Images used by the repository README | |

## Conventions

- Technical documents are written in English.
- Swimlane diagrams are PNG images. Other diagrams use Mermaid so they render on GitHub and stay editable as text.
- Requirements carry stable IDs (for example `FR-AUTH-01`). Architecture and flow documents reference those IDs.

> Butterflynomics is an analysis and learning tool. Its output is not investment advice and does not predict stock prices.
