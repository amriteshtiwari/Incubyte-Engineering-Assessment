# PayPulse by ACME — Global Compensation, Tax & People Platform

Web-based **Employee Salary Management Platform** built with **Ruby on Rails 8 + PostgreSQL 16** and **React 18 + Vite**, designed to manage global compensation, pay equity, tax breakdowns, payslips, and HR helpdesk communication for **10,000+ employees across multiple countries** — powered by a **Feature-Linked Knowledge Base & Dual AI Agents** (HR Agent & Employee Agent), fully **Dockerized**.

---

## Documentation & Design Artifacts
- [Requirements Document (One-Page)](docs/REQUIREMENTS.md)
- [Architecture & Performance Design](docs/ARCHITECTURE.md)
- [AI Vision: Knowledge Base & Dual Agents](docs/AI_VISION.md)
- [Engineering Trade-offs](docs/TRADEOFFS.md)

---

## Quick Start (Docker)

```bash
docker compose up --build -d
```

- **Frontend (React + Vite)**: `http://localhost:5173`
- **Backend (Rails 8 API)**: `http://localhost:3001`
- **PostgreSQL 16**: `localhost:5433` (container `db:5432`)

On startup, the backend automatically runs migrations and bulk-seeds **10,000 employees**, **56 compensation bands** (8 countries × `L1`–`L7`), and **68 Knowledge Base entries** in ~2.5s.

### Running Tests

```bash
docker compose exec -T -e RAILS_ENV=test backend bundle exec rails test
```
> **26 tests, 117 assertions, 0 failures** covering models, `SalaryCalculator`, auth/RBAC, 10k search/filtering, historical payslips, HR Helpdesk tickets, compensation bands, and Dual AI Agents.

---

## Demo Login Credentials

Role-based access control (RBAC) is enforced on both the API (`401`/`403`) and UI:

| Role | Name | Country | Email | Password |
| :--- | :--- | :--- | :--- | :--- |
| **HR Manager** | Maya Lin (VP People & Comp) | US | `maya.lin@acme.io` | `AcmeHR!2026` |
| **Employee** | Aarav Sharma (Senior Engineer) | IN | `aarav.sharma@acme.io` | `AcmeEmp!2026` |
| **Employee** | Elena Weber (Staff PM) | DE | `elena.weber@acme.io` | `AcmeEmp!2026` |

---

## Features & Screenshots

### 1. Role-Based Sign In
Clean authentication screen with `bcrypt` password verification and HMAC-SHA256 signed tokens. HR Managers and Employees are routed to separate experiences.

![Login Screen](docs/screenshots/01-login.png)

---

### 2. HR Overview & Org Compensation Analytics ("How We Pay")
SQL-aggregated executive dashboard showing total workforce, annualized USD payroll, average compa-ratio, below-band alerts, and country/department spend charts.

![HR Overview Dashboard](docs/screenshots/02-hr-overview.png)

---

### 3. People Directory & Rich Salary / Bonus / Promotion Editor
Server-side paginated, searchable, and filterable directory across 10,000 employees. Clicking any employee opens the Compensation Editor supporting:
- **Increment %** (`+3%`, `+5%`, `+8%`, `+10%`, `+15%`, or custom) or **Direct Base Salary** edit
- **Bonus Target %** revisions & **Spot Bonus** awards
- **Job Level Promotions** (`L1`–`L7`) with automatic band re-evaluation
- **Before vs. After Simulation** & immutable `SalaryRevision` audit trail

![HR People Directory and Salary Editor](docs/screenshots/03-hr-salary-editor.png)

---

### 4. Living Knowledge Base & Dual AI Agents
Every feature (formulas, policies, country tax/FX rules, pay bands) automatically syncs into `knowledge_entries`:
- **HR AI Agent**: Answers org-wide spend & compliance questions and executes raise simulations/adjustments.
- **Employee AI Agent**: Strictly scoped to the logged-in employee to explain salary math, taxes, and band position.

![HR AI Agent Copilot](docs/screenshots/04-hr-ai-agent.png)

---

### 5. Employee Self-Service Portal, Tax Breakdown & HR Helpdesk
Employees see only their own compensation breakdown, **Tax & Statutory Deductions**, **Employee Documents**, and can **Raise Tickets to HR Management** (which HR answers from the **HR Helpdesk** tab).

![Employee Self-Service Portal](docs/screenshots/05-employee-portal.png)

---

### 6. Any-Month Salary Slip Download & Tax Statement
Employees can select **any historical month** (`YYYY-MM`) to view their earnings, income tax + social security deductions, and net pay (resolved against historical `SalaryRevision` records) and download the statement or print/save as PDF.

![Any-Month Payslip Modal](docs/screenshots/06-payslip-modal.png)
