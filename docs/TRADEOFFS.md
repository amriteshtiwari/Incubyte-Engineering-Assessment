# Engineering Trade-offs & Decisions

1. **Rails 8 API + React (Vite) SPA vs. Rails Monolith (ERB/Hotwire)**
   - *Choice*: Decoupled Rails 8 API + React 18 SPA.
   - *Why*: Matches the explicit technical constraints (Rails + Postgres backend, ReactJS UI), cleanly separates domain/SQL logic from interactive data visualization and AI copilot UX, and enables fast API unit/integration testing.

2. **Pre-computed `total_usd_cents` & `compa_ratio` vs. On-the-Fly Ruby Calculation**
   - *Choice*: Compute and store normalized USD total, compa-ratio, and `band_status` in `salaries` whenever a salary or band changes.
   - *Why*: Computing FX and band ratios in Ruby across 10,000 rows on every dashboard load would be slow and memory-heavy. Storing them in Postgres lets SQL `SUM`/`AVG`/`GROUP BY` run in milliseconds.

3. **Integer Cents (`bigint`) vs. `decimal` / `float` for Money**
   - *Choice*: `bigint` cents for all currency amounts.
   - *Why*: Avoids IEEE-754 floating-point drift and handles high-denomination currencies (e.g., JPY, INR) cleanly without overflow (`bigint` up to $9 \times 10^{18}$).

4. **Deterministic Hybrid AI Engine vs. External-Only LLM**
   - *Choice*: Built-in deterministic RAG + Action engine with optional LLM enhancement.
   - *Why*: Reviewers and local Docker setups should never fail due to missing API keys or rate limits. Every calculation, policy explanation, and HR action works deterministically, with zero hallucination risk on salary numbers.
