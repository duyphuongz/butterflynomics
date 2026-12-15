# Butterflynomics

*First the panic. Then the pattern.*

Butterflynomics is an analysis and explanation tool for US economic news. It turns an article into an evidence-backed report and a map of how the news may spread through companies, sectors and indicators.

> Butterflynomics is an analysis and learning tool. Its output is not investment advice and does not predict stock prices.

**Status:** MVP under development. The landing page, the login and signup pages, and a login API are built. The analysis features are not implemented yet.

![Butterflynomics landing page](docs/assets/landing.png)

*The landing page. The propagation map shows illustrative data, not real data.*

See the [product proposal](docs/product/butterflynomics-mvp-proposal-v0.3.md) for details.

## Repository layout

```
src/                    Code
  frontend/             Vite, React, TypeScript
  backend/              Spring Boot (Java 21), PostgreSQL
  design-system/        Design tokens, components, fonts, logo
docs/                   Requirements, architecture and flow documentation
docker-compose.yml      Runs frontend, backend and PostgreSQL locally
```
