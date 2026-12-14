# ACME Compensation Hub — One-Page Requirements Document

## 1. Goal
Replace ACME Corp’s fragmented, error-prone Excel spreadsheets with a centralized, web-based **Employee Salary Management Platform** built for **10,000+ employees across multiple countries**. Enable the HR Manager to manage global compensation, track audit history, analyze how the organization pays people, and empower both HR and employees with an **AI-native Knowledge & Action Agent** grounded in live system rules and data.

---

## 2. User Personas
1. **HR Manager (Primary)**
   - Needs fast search/filtering across 10,000 employees, multi-currency normalization (USD + local currency), band compliance visibility, safe salary adjustment workflows, and instant answers to executive questions (*"What is our engineering spend in Germany?"*, *"Who is below band?"*).
2. **Employee (Secondary — Self-Service)**
   - Needs a clear breakdown of their own compensation (Base, Bonus, Allowances, Tax/Net estimate, Band position) and an AI assistant to ask *"How is my salary calculated?"* or *"What is my bonus target?"* without emailing HR.

---

## 3. Scope & Core Features (In-Scope)

### Phase 1: Core Compensation Platform (Priority 1)
- **Multi-Country & Multi-Currency Data Model**: Support countries (US, IN, UK, DE, CA, SG, BR, JP) with local currencies, FX rates to USD, statutory tax/deduction profiles, departments, and job levels (`L1`–`L7`).
- **High-Scale Employee Directory (10,000+ records)**: Server-side pagination, multi-facet filtering (country, department, level, band status), and indexed search in <100ms.
- **Compensation Bands & Compa-Ratio Engine**: Define `min / mid / max` salary bands per `(level, country)` and automatically classify employees as `Below Band`, `In Band`, or `Above Band`.
- **Salary Calculator & Breakdown**: Transparent calculation of Gross Base, Performance Bonus, Regional Allowance, Estimated Deductions, Net Pay, and USD-normalized Total Cost to Company.
- **Salary Adjustment & Audit Trail**: Interactive raise/promotion simulator (shows new compa-ratio & annualized budget impact) that commits immutable `SalaryRevision` records with actor, reason, and timestamp.
- **Org Compensation Analytics ("How the Org Pays")**: Aggregated SQL dashboards showing total payroll in USD, headcount & avg pay by country/department/level, compa-ratio distribution, and out-of-band alerts.
- **10,000-Employee Seeder & Dockerized Stack**: One-command `docker-compose up` with automatic migrations and bulk-seeded 10,000 realistic employees.

### Phase 2: AI Vision — Living Knowledge Base & Dual Agents (Priority 2)
- **Feature-Linked Knowledge Base**: Every core domain object (Compensation Bands, Country Tax/FX Rules, Bonus Formulas, Adjustment Policies) automatically registers structured knowledge entries.
- **HR AI Agent**: Answers org-wide compensation questions using live SQL + Knowledge Base retrieval, and can **execute actions** (e.g., *flag underpaid employees*, *simulate a 5% raise for a department*, *draft/apply a band-alignment adjustment*).
- **Employee AI Agent**: Scoped strictly to the logged-in employee + org policies; explains *"What is my salary?"*, *"How is my bonus calculated?"*, and *"Where do I sit in my pay band?"*.

---

## 4. Deliberately Left Out (Out-of-Scope) & Reasoning

| Omitted Feature | Reasoning |
| :--- | :--- |
| **Actual Payroll Disbursement / ACH / Tax Filing** | Payroll execution requires country-specific statutory integrations (e.g., Deel, Gusto, ADP). ACME’s immediate pain point is *compensation management & visibility*; payroll export/webhooks can be added downstream without blocking HR workflows. |
| **External SSO / Okta SAML** | Replaced with clean persona/role switching (HR Manager vs. Employee) so reviewers can test both experiences immediately in Docker without external IdP configuration. |
| **Live External FX Rate Polling** | Uses a deterministic `countries` FX table so calculations, tests, and demos are 100% reproducible and work offline without external API failures. |
| **Mandatory External LLM API Key** | The AI Agent layer supports optional external LLM enhancement (`GEMINI_API_KEY` / `OPENAI_API_KEY`) but ships with a **deterministic, zero-dependency RAG + Intent/Action engine** so AI features work reliably out-of-the-box in any environment. |
