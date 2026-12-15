# Butterflynomics

*First the panic. Then the pattern.*

Butterflynomics is a web application that explains how US economic policy news spreads through the economy. A user pastes a news article about a new policy, such as a tariff, an export control or an interest-rate decision. The system returns a report on which sectors and companies may be affected, through which channels, and in which direction. Every claim in the report points to its evidence.

> **Disclaimer.** Butterflynomics is an analysis and learning tool. Its output is not investment advice and does not predict stock prices.

![Butterflynomics landing page](docs/assets/landing.png)

## Project status

The MVP is under active development. The table shows what runs today.

| Area | Status |
|---|---|
| Landing page (Vietnamese and English, light and dark themes) | Done |
| Authentication API: register, login, refresh-token rotation, current user, change password | Done |
| Frontend connected to the authentication API, with automatic token refresh | Done |
| Workspace shell and account page | Done |
| Workspace overview page | Done. It runs against a mock API; the backend endpoints are not built yet. |
| Article analysis pipeline, propagation, report page | Planned |
| Breaking-news tracking, prediction ledger, validation page | Planned |

## How it is meant to work

The design follows one rule: **the LLM reads and writes, algorithms reason, data testifies.**

1. **Extract.** An LLM reads the article and fills a strict schema: event type, issuing agency, targets, magnitude, announcement and effective dates.
2. **Propagate.** A deterministic algorithm (signed Personalized PageRank) spreads the shock over a knowledge graph of companies, industries, products and countries. Every edge in the graph carries a source document.
3. **Report.** The LLM writes the report from the propagation paths and evidence only. A checker rejects or labels any sentence without a valid citation.
4. **Score.** Each report is locked with a timestamp. A few trading days later, the system compares it with the actual market reaction and publishes the result.

The knowledge graph is bitemporal: it records when a fact was true and when the system learned it. An analysis of a past event can therefore use only information that was available at that time.

The full design is in the [MVP proposal](docs/product/butterflynomics-mvp-proposal-v0.3.md) (Vietnamese).

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | React 19, TypeScript (strict), Vite, Tailwind CSS v4, shadcn/ui (Radix UI), React Router 7, Recharts |
| Frontend tests | Vitest, Testing Library |
| Backend | Java 21, Spring Boot 4, Spring Security, JWT (HS256), Maven multi-module |
| Database | PostgreSQL 16, Flyway migrations |
| Backend tests | JUnit, Testcontainers |
| Tooling | Docker Compose, GitHub Actions |

Planned for the analysis features: pgvector and full-text search for evidence retrieval, RabbitMQ for background jobs, Redis for caching and rate limits, and Python for the statistical evaluation.

## Architecture

```mermaid
flowchart LR
    Browser["Browser<br/>React SPA"] -->|/api| Vite["Vite dev server<br/>proxy"]
    Vite --> API["Spring Boot API<br/>bfn-api"]
    API --> App["Use cases<br/>bfn-application"]
    App --> Domain["Domain model<br/>bfn-domain"]
    App --> Infra["Persistence, security<br/>bfn-infrastructure"]
    Infra --> DB[("PostgreSQL")]
```

**Backend.** Clean Architecture with domain-driven design, split into four Maven modules. Dependencies point inward: `bfn-api` and `bfn-infrastructure` depend on `bfn-application`, which depends on `bfn-domain`. The domain has no framework code.

| Module | Responsibility |
|---|---|
| `bfn-domain` | Entities and value objects (`User`, `Email`, `PasswordHash`), domain rules |
| `bfn-application` | Use cases (register, login, refresh, change password) and the ports they need |
| `bfn-infrastructure` | JPA persistence, BCrypt hashing, JWT issuing and verification |
| `bfn-api` | REST controllers, request validation, error mapping, security configuration |

**Frontend.** Feature-based structure with one-way dependencies: `pages → features → components → hooks, utils, types, config`. All API calls go through one client that attaches the access token, refreshes it shortly before expiry, and retries once on `401`. The access token is kept in memory only.

## Repository layout

```
src/
  frontend/              React application
  backend/               Spring Boot application (four Maven modules)
  design-system/         Design tokens, fonts and logo used by the frontend
docs/                    Requirements, architecture and flow documentation
docker-compose.yml       Runs frontend, backend and PostgreSQL together
```

## Getting started

### Option 1: run everything with Docker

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

### Option 2: frontend only, with the mock API

Requires Node.js LTS and pnpm (`corepack enable`).

```bash
cd src/frontend
pnpm install
pnpm dev:mock
```

Open http://localhost:5173 and sign in with the demo account shown on the login page (`demo@butterflynomics.dev` / `Demo@1234`). In mock mode, every `/api` request is answered in the browser, so no backend is needed. Mock code is excluded from production builds.

### Option 3: backend without Docker

Requires JDK 21, Maven and a running PostgreSQL that matches `src/backend/bfn-api/src/main/resources/application.yml`.

```bash
cd src/backend
export BFN_JWT_SECRET="replace-with-a-secret-of-at-least-32-bytes"
mvn -B -DskipTests package -pl bfn-api -am
java -jar bfn-api/target/bfn-api-*.jar
```

The application refuses to start without `BFN_JWT_SECRET`.

## Quality checks

| Part | Command | Notes |
|---|---|---|
| Frontend | `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm build` | Run in `src/frontend` |
| Backend | `mvn -B verify` | Run in `src/backend`; integration tests need Docker for Testcontainers |

GitHub Actions runs the frontend and backend pipelines on every push to `main` that touches their folders.

## API

Implemented endpoints. Responses use one envelope: `{ success, statusCode, data, error }`.

| Method | Path | Auth | Purpose |
|---|---|---|---|
| `POST` | `/api/auth/register` | No | Create an account, return tokens |
| `POST` | `/api/auth/login` | No | Sign in, return tokens |
| `POST` | `/api/auth/refresh` | No | Exchange a refresh token for a new pair; the old refresh token stops working |
| `GET` | `/api/me` | Bearer | Current user |
| `POST` | `/api/auth/change-password` | Bearer | Change the password |

The workspace overview uses seven more endpoints (quota, analyses, breaking news, ledger results, milestones). Their contract is defined in `src/frontend/src/types/workspace.types.ts` and served by the mock API until the backend implements them.

## Documentation

| Document | Contents |
|---|---|
| [docs/README.md](docs/README.md) | Index of the documentation |
| [Software Requirements Specification](docs/requirements/srs.md) | Requirements (draft) |
| [MVP proposal](docs/product/butterflynomics-mvp-proposal-v0.3.md) | Product scope, architecture, data model, evaluation plan (Vietnamese) |

## Roadmap

1. Bitemporal knowledge-graph data model and evidence store.
2. Ingestion of company filings from SEC EDGAR (revenue by region, debt ratios, supply relationships).
3. Analysis pipeline: event extraction, entity linking, propagation, report generation and citation checking.
4. Report page with an interactive propagation map and what-if scenarios.
5. Breaking-news tracking from official US government sources.
6. Prediction ledger and a public validation page with backtest results against simple baselines.

## Author

Nguyễn Phương Duy · [GitHub](https://github.com/duyphuongz) · [LinkedIn](https://www.linkedin.com/in/duyphuongz)
