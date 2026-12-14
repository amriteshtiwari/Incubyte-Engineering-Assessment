# ACME Compensation Hub

Web-based **Employee Salary Management Platform** for **10,000+ employees across multiple countries**, built with **Ruby on Rails 8 + PostgreSQL 16** and **React 18 + Vite**, featuring a **Feature-Linked Knowledge Base & Dual AI Agents** (HR Agent & Employee Agent), fully **Dockerized**.

## Documentation & Design Artifacts
- [Requirements Document (One-Page)](docs/REQUIREMENTS.md)
- [Architecture & Performance Design](docs/ARCHITECTURE.md)
- [AI Vision: Knowledge Base & Dual Agents](docs/AI_VISION.md)
- [Engineering Trade-offs](docs/TRADEOFFS.md)

## Quick Start (Docker)

```bash
docker compose up --build -d
```

- **Frontend (React + Vite)**: `http://localhost:5173`
- **Backend (Rails 8 API)**: `http://localhost:3001`
- **PostgreSQL 16**: `localhost:5433` (container `db:5432`)

On startup, the backend automatically runs migrations and seeds **10,000 employees**, **56 compensation bands** (8 countries × 7 levels), and **68 Knowledge Base entries** in ~2.5s.

## Running Tests

```bash
docker compose exec -T -e RAILS_ENV=test backend bundle exec rails test
```

## Key Features
1. **HR Manager Portal**:
   - **Analytics ("How We Pay")**: Total USD payroll, headcount, average compa-ratio, country & department spend charts, and out-of-band alerts.
   - **10,000-Employee Directory**: Server-side search, multi-facet filtering, sorting, and pagination.
   - **Salary Adjustment Simulator & Audit Log**: Preview band/budget impact before committing immutable `SalaryRevision` records.
   - **Compensation Bands**: Edit `min / mid / max` and bonus targets per country/level (auto-syncs Knowledge Base).
2. **Employee Self-Service Portal**:
   - Switch persona in the top bar to view an individual employee's compensation breakdown, net pay calculation, band position, and personal history.
3. **Dual AI Agents + Living Knowledge Base**:
   - **HR AI Agent**: Answers org-wide spend & compliance questions and executes raise simulations/adjustments.
   - **Employee AI Agent**: Scoped strictly to the logged-in employee to explain salary, bonus, tax, and band positioning.
