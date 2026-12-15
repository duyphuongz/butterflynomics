<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="src/design-system/assets/Logo/butterflynomics-wordmark-inverse.svg">
  <img src="src/design-system/assets/Logo/butterflynomics-wordmark.svg" alt="Butterflynomics" width="360">
</picture>

**First the panic. Then the pattern.**

Evidence-backed analysis of how US economic policy news spreads through sectors and companies.

![Java](https://img.shields.io/badge/Java-21-ED8B00?logo=openjdk&logoColor=white)
![Spring Boot](https://img.shields.io/badge/Spring_Boot-4-6DB33F?logo=springboot&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-4169E1?logo=postgresql&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)
![Status](https://img.shields.io/badge/status-MVP_in_development-orange)

</div>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/landing-dark.webp">
  <img src="docs/assets/landing-light.webp" alt="Butterflynomics landing page">
</picture>

> **Disclaimer.** Butterflynomics is an analysis and learning tool. Its output is not investment advice and does not predict stock prices.

## Contents

- [Overview](#overview)
- [How it works](#how-it-works)
- [Engineering highlights](#engineering-highlights)
- [Project status](#project-status)
- [Tech stack](#tech-stack)
- [Architecture](#architecture)
- [Getting started](#getting-started)
- [Testing](#testing)
- [API](#api)
- [Documentation](#documentation)
- [Roadmap](#roadmap)

## Overview

When a new economic policy is announced, readers usually learn only that "markets are worried". The useful questions are harder: **who is affected, through which channel, in which direction, and based on what evidence?**

Butterflynomics answers those questions. A user pastes a news article about a tariff, an export control or an interest-rate decision, and receives a report that:

- ranks the sectors and companies most exposed, with the direction of impact;
- shows the path the shock travels, such as import costs, regional revenue or competition;
- links every claim to the document that supports it;
- lists what could make the analysis wrong.

Each report is locked with a timestamp. After a few trading days, the system compares it with the actual market reaction and publishes the result, so its accuracy is visible over time.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/overview-dark.webp">
  <img src="docs/assets/overview-light.webp" alt="Workspace overview: analyze a new article, recent analyses, breaking news, scoring results and upcoming policy milestones">
</picture>

<p align="center"><em>The workspace overview after sign-in, shown with demo data.</em></p>

## How it works

The design follows one rule: **the LLM reads and writes, algorithms reason, data testifies.**

```mermaid
flowchart LR
    A[News article] --> B[Event extraction<br/>LLM, strict schema]
    B --> C[Entity linking]
    C --> D[Propagation<br/>signed Personalized PageRank]
    G[(Bitemporal<br/>knowledge graph)] --> D
    D --> E[Report writing<br/>LLM, evidence only]
    H[(Evidence store)] --> E
    E --> F[Citation check]
    F --> L[Locked in the<br/>prediction ledger]
    L --> S[Scored against<br/>market reaction]
```

1. **Extract.** An LLM reads the article and fills a strict schema: event type, issuing agency, targets, magnitude, announcement and effective dates.
2. **Propagate.** A deterministic algorithm spreads the shock over a graph of companies, industries, products and countries. Every edge carries a source document.
3. **Report.** The LLM writes only from the propagation paths and the evidence. Any sentence without a valid citation is labelled as speculation or removed.
4. **Score.** Locked reports are evaluated with an event study after a few trading days and compared with simple baselines.

The knowledge graph is **bitemporal**: it records when a fact was true and when the system learned it. An analysis of a past event can use only information that existed at that time, which keeps backtests honest.

The full design is in the [MVP proposal](docs/product/butterflynomics-mvp-proposal-v0.3.md) (Vietnamese).

## Engineering highlights

- **Clean Architecture with domain-driven design.** The backend is split into four Maven modules with dependencies pointing inward. Domain rules live in value objects such as `Email` and `PasswordHash`, with no framework code.
- **Token lifecycle done properly.** Short-lived access tokens stay in memory only. Refresh tokens rotate on every use, so a reused token is rejected. The frontend client refreshes shortly before expiry, retries once on `401`, and shares one refresh call between concurrent requests.
- **Contract-first frontend.** Screens are built against typed API contracts and an in-browser mock backend that follows the same response format as the real API. The mock is excluded from production builds, and the backend implements the same contract.
- **Evidence over fluency.** Inference is done by a deterministic algorithm, not by the LLM, so results are reproducible and what-if scenarios can be recomputed instantly.
- **Accessible, bilingual interface.** Vietnamese and English, light and dark themes, keyboard support and reduced-motion support. The workspace scores 100 for accessibility in Lighthouse.

## Project status

| Area | Status |
|---|---|
| Landing page | ✅ Done |
| Authentication API: register, login, refresh-token rotation, current user, change password | ✅ Done |
| Frontend connected to the authentication API | ✅ Done |
| Workspace shell and account page | ✅ Done |
| Workspace overview | 🟡 Interface done against a mock API; backend endpoints in progress |
| Analysis pipeline, report page, propagation map | ⬜ Planned |
| Breaking-news tracking, prediction ledger, validation page | ⬜ Planned |

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | React 19, TypeScript (strict), Vite, Tailwind CSS v4, shadcn/ui (Radix UI), React Router 7, Recharts |
| Backend | Java 21, Spring Boot 4, Spring Security, JWT (HS256), Maven multi-module |
| Database | PostgreSQL 16, Flyway migrations |
| Testing | Vitest and Testing Library (frontend), JUnit and Testcontainers (backend) |
| Tooling | Docker Compose, GitHub Actions |

Planned for the analysis features: pgvector and full-text search for evidence retrieval, RabbitMQ for background jobs, Redis for caching and rate limits, and Python for statistical evaluation.

## Architecture

```mermaid
flowchart LR
    Browser["React SPA"] -->|/api| API["bfn-api<br/>REST controllers, security"]
    API --> App["bfn-application<br/>use cases, ports"]
    App --> Domain["bfn-domain<br/>entities, value objects"]
    Infra["bfn-infrastructure<br/>JPA, BCrypt, JWT"] --> App
    Infra --> DB[("PostgreSQL")]
```

| Module | Responsibility |
|---|---|
| `bfn-domain` | Entities, value objects and domain rules. No framework dependencies. |
| `bfn-application` | Use cases (register, login, refresh, change password) and the ports they require |
| `bfn-infrastructure` | Adapters: JPA persistence, password hashing, token issuing and verification |
| `bfn-api` | REST controllers, request validation, error mapping, security configuration |

The frontend uses a feature-based structure with one-way dependencies: `pages → features → components → hooks, utils, types, config`. All API calls go through a single client.

```
src/
  frontend/          React application
  backend/           Spring Boot application (four Maven modules)
  design-system/     Design tokens, fonts and logo
docs/                Requirements, architecture and flow documentation
docker-compose.yml   Runs frontend, backend and PostgreSQL together
```

## Getting started

### Run everything with Docker

Requires Docker with Docker Compose.

```bash
docker compose up --build
```

| Service | Address |
|---|---|
| Web app | http://localhost:5173 |
| API | http://localhost:8080 |
| PostgreSQL | localhost:5432 |

The compose file sets a development-only JWT secret. Set your own `BFN_JWT_SECRET` (at least 32 bytes) for any environment other than your own machine.

### Try the interface without a backend

Requires Node.js LTS and pnpm (`corepack enable`).

```bash
cd src/frontend
pnpm install
pnpm dev:mock
```

Open http://localhost:5173 and sign in with the demo account shown on the login page: `demo@butterflynomics.dev` / `Demo@1234`.

<p align="center">
  <img src="docs/assets/overview-mobile-dark.webp" alt="Workspace overview on a phone, dark theme" width="300">
</p>

### Run the backend without Docker

Requires JDK 21, Maven and a PostgreSQL database matching `src/backend/bfn-api/src/main/resources/application.yml`.

```bash
cd src/backend
export BFN_JWT_SECRET="replace-with-a-secret-of-at-least-32-bytes"
mvn -B -DskipTests package -pl bfn-api -am
java -jar bfn-api/target/bfn-api-*.jar
```

The application does not start without `BFN_JWT_SECRET`.

## Testing

| Part | Command | Notes |
|---|---|---|
| Frontend | `pnpm typecheck && pnpm lint && pnpm test && pnpm build` | Run in `src/frontend` |
| Backend | `mvn -B verify` | Run in `src/backend`; integration tests use Testcontainers and need Docker |

GitHub Actions runs both pipelines on every push to `main` that touches their folders.

## API

All responses use one envelope: `{ success, statusCode, data, error }`.

| Method | Path | Auth | Purpose |
|---|---|---|---|
| `POST` | `/api/auth/register` | — | Create an account and return tokens |
| `POST` | `/api/auth/login` | — | Sign in and return tokens |
| `POST` | `/api/auth/refresh` | — | Exchange a refresh token for a new pair; the old one stops working |
| `GET` | `/api/me` | Bearer | Current user |
| `POST` | `/api/auth/change-password` | Bearer | Change the password |

The workspace overview defines seven further endpoints (quota, analyses, breaking news, ledger results, milestones). Their contract lives in `src/frontend/src/types/workspace.types.ts` and is served by the mock backend until the server implements it.

## Documentation

| Document | Contents |
|---|---|
| [Documentation index](docs/README.md) | Overview of all documents |
| [Software Requirements Specification](docs/requirements/srs.md) | Functional and non-functional requirements (draft) |
| [MVP proposal](docs/product/butterflynomics-mvp-proposal-v0.3.md) | Product scope, architecture, data model and evaluation plan (Vietnamese) |

## Roadmap

- [x] Authentication with refresh-token rotation
- [x] Workspace shell and overview interface
- [ ] Bitemporal knowledge-graph data model and evidence store
- [ ] Ingestion of SEC EDGAR filings: revenue by region, debt ratios, supply relationships
- [ ] Analysis pipeline: extraction, entity linking, propagation, report writing, citation checks
- [ ] Report page with an interactive propagation map and what-if scenarios
- [ ] Breaking-news tracking from official US government sources
- [ ] Prediction ledger and a public validation page with backtests against baselines

## Author

**Nguyễn Phương Duy** · [GitHub](https://github.com/duyphuongz) · [LinkedIn](https://www.linkedin.com/in/duyphuongz)
