# AI Vision: Feature-Linked Knowledge Base & Dual Agents

## 1. Core Idea
Instead of bolting an isolated chatbot onto a database, **every feature in ACME Compensation Hub writes structured knowledge into `knowledge_entries`**. Whenever a compensation band is updated, a country tax/FX rule is seeded, or a salary formula is defined, the Knowledge Base stays automatically in sync.

## 2. Dual-Agent Architecture

| Dimension | HR AI Agent | Employee AI Agent |
| :--- | :--- | :--- |
| **Audience** | HR Manager | Individual Employee (scoped by `employee_id`) |
| **Data Access** | Org-wide SQL aggregations, employee search, all bands & policies | **Strictly scoped** to the authenticated employee's own salary, band, revisions, and public policies |
| **Example Questions** | *"How much do we spend on Engineering in Germany?"*<br>*"Who is below band in L4?"*<br>*"How is bonus calculated?"* | *"What is my current salary?"*<br>*"How is my net pay calculated?"*<br>*"Where am I in my pay band?"* |
| **Executable Actions** | • **Simulate Raise**: Preview budget & compa-ratio impact for an employee or department<br>• **Apply Adjustment**: Execute a salary revision with audit reason<br>• **Flag Out-of-Band**: List & filter underpaid employees | • **Explain Payslip**: Generate step-by-step math breakdown of Base + Bonus + Allowance - Tax<br>• **Band Comparison**: Show min/mid/max positioning without exposing peer salaries |

## 3. Execution Pipeline (Zero-Dependency + Optional LLM)
1. **Intent & Entity Extraction**: Parses user query for intent (`explain_salary`, `org_spend`, `below_band`, `simulate_raise`, `apply_raise`, `policy_qa`) and entities (country, department, level, employee code/name, percentage).
2. **Knowledge + Live Data Retrieval**: Fetches matching `knowledge_entries` (formulas, rules, policies) alongside live PostgreSQL queries.
3. **Action Proposal / Execution**: For mutating HR actions (like applying a raise), the agent can either **simulate** safely or **execute** and return an auditable confirmation card.
4. **Optional LLM Polish**: If `GEMINI_API_KEY` or `OPENAI_API_KEY` is configured in the environment, responses can be naturally phrased while remaining 100% grounded in the retrieved facts; otherwise, the built-in deterministic response builder guarantees accurate, fast, offline-capable answers.
