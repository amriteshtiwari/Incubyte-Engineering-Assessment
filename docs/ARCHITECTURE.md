# System Architecture & Performance Design

## 1. High-Level Architecture

```mermaid
flowchart LR
    subgraph Client ["React 18 + Vite SPA (Port 5173)"]
        UI_HR["HR Manager Portal<br/>(Directory, Analytics, Bands, Adjustments)"]
        UI_EMP["Employee Self-Service<br/>(My Pay Breakdown & History)"]
        UI_AI["Dual AI Copilot Drawer<br/>(HR Agent / Employee Agent)"]
    end

    subgraph API ["Ruby on Rails 8 API (Port 3000)"]
        CTRL["REST Controllers<br/>(/api/v1/*)"]
        CALC["SalaryCalculator &<br/>CompaRatio Service"]
        KB["KnowledgeSync Service<br/>(Auto-indexes features)"]
        AGENT["Dual AI Agent Engine<br/>(Intent + RAG + Actions)"]
    end

    subgraph DB ["PostgreSQL 16 (Port 5432)"]
        TABLES["employees, salaries, salary_revisions,<br/>compensation_bands, countries, departments"]
        KB_TBL["knowledge_entries<br/>(Indexed policies, formulas, rules)"]
    end

    UI_HR & UI_EMP & UI_AI -->|JSON / REST| CTRL
    CTRL --> CALC
    CTRL --> AGENT
    AGENT --> KB
    CALC & KB & AGENT -->|ActiveRecord + SQL Aggregations| TABLES & KB_TBL
```

## 2. Database Schema & 10,000-Employee Performance Strategy

### Core Tables
1. **`countries`**: `code` (US, IN, UK, DE, CA, SG, BR, JP), `name`, `currency_code`, `fx_to_usd` (decimal), `default_tax_rate` (decimal).
2. **`departments`**: `name`, `code`, `annual_budget_usd_cents`.
3. **`compensation_bands`**: `country_id`, `job_level` (`L1`..`L7`), `min_cents`, `mid_cents`, `max_cents`, `bonus_target_pct`.
4. **`employees`**: `employee_code` (unique), `first_name`, `last_name`, `email` (unique), `job_title`, `job_level`, `department_id`, `country_id`, `role` (`employee` | `hr_manager`), `hired_on`, `status`.
5. **`salaries`**: `employee_id` (unique current), `base_cents` (bigint), `bonus_target_pct`, `allowance_cents` (bigint), `total_local_cents` (bigint), `total_usd_cents` (bigint), `compa_ratio` (decimal), `band_status` (`below_band` | `in_band` | `above_band`), `effective_from`.
6. **`salary_revisions`**: Immutable audit log (`employee_id`, `previous_base_cents`, `new_base_cents`, `change_pct`, `reason`, `changed_by`, `created_at`).
7. **`knowledge_entries`**: `slug` (unique), `category` (`formula`, `policy`, `band`, `country_rule`, `analytics`), `title`, `content`, `metadata` (jsonb), `source_type`, `source_id`.

### Why It Scales to 10,000+ Employees Easily
- **Integer Cents (`bigint`)**: All monetary values are stored in integer cents to eliminate floating-point rounding bugs.
- **Pre-computed USD & Band Status on Write**: `salaries.total_usd_cents`, `salaries.compa_ratio`, and `salaries.band_status` are computed on write via `SalaryCalculator`, enabling `O(log N)` indexed SQL `GROUP BY`, `SUM`, and `WHERE band_status = 'below_band'` across 10,000 rows in ~5–15ms.
- **Composite Indexes**:
  - `employees`: `(country_id, department_id, job_level)`, `employee_code`, `email`, `last_name`.
  - `salaries`: `band_status`, `total_usd_cents`, `compa_ratio`.
- **Bulk Seeding (`insert_all`)**: Seeding 10,000 employees + 10,000 salaries + initial revisions + knowledge entries uses batched `insert_all` (1,000 rows/batch), completing in **~2–4 seconds** instead of minutes of N+1 `create!` calls.
