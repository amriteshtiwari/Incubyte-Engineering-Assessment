module Ai
  class AgentService
    def self.ask(agent_type:, question:, employee_id: nil)
      new(agent_type: agent_type, question: question, employee_id: employee_id).call
    end

    def initialize(agent_type:, question:, employee_id: nil)
      @agent_type = agent_type.to_s
      @question = question.to_s.strip
      @employee_id = employee_id
      @citations = KnowledgeEntry.search_relevant(@question).limit(3).map do |k|
        { slug: k.slug, title: k.title, category: k.category }
      end
    end

    def call
      return handle_employee_agent if @agent_type == "employee"

      handle_hr_agent
    end

    private

    def handle_employee_agent
      emp = Employee.includes(:country, :department, :salary).find_by(id: @employee_id)
      return response_payload("Employee context is required for the Employee AI Assistant.") unless emp

      sal = emp.salary
      c = emp.country
      sym = c.currency_symbol
      band = emp.compensation_band
      q = @question.downcase

      if q.match?(/calculat|formula|net|tax|bonus|allowance|how/)
        bonus_cents = (sal.base_cents.to_d * sal.bonus_target_pct.to_d / 100.0).round.to_i
        answer = <<~TEXT.strip
          Here is how your annual compensation is calculated (#{c.name} • #{c.currency_code}):

          1. Base Salary: #{fmt(sal.base_cents, sym)}
          2. Performance Bonus (#{sal.bonus_target_pct}% target for #{emp.job_level}): #{fmt(bonus_cents, sym)}
          3. Regional Allowance: #{fmt(sal.allowance_cents, sym)}
          -> Gross Total: #{fmt(sal.total_local_cents, sym)} (#{fmt_usd(sal.total_usd_cents)} USD at FX #{c.fx_to_usd})
          4. Estimated Statutory Tax (#{(c.default_tax_rate * 100).round(1)}%): -#{fmt(sal.estimated_tax_cents, sym)}
          -> Estimated Net Pay: #{fmt(sal.net_local_cents, sym)} / year
        TEXT
        return response_payload(answer)
      end

      if q.match?(/band|compa|range|where|mid|min|max/)
        band_info = if band
                      "Your #{c.code} #{emp.job_level} band is #{fmt(band.min_cents, sym)} (min) – #{fmt(band.mid_cents, sym)} (mid) – #{fmt(band.max_cents, sym)} (max)."
                    else
                      "No specific band is configured for your level."
                    end
        answer = <<~TEXT.strip
          Your current Compa-Ratio is #{sal.compa_ratio.to_f.round(2)}x (#{sal.band_status.humanize}).
          #{band_info}
          A compa-ratio of 1.00x represents the market midpoint for your role and country.
        TEXT
        return response_payload(answer)
      end

      # Default: full personal summary + knowledge context
      answer = <<~TEXT.strip
        Hi #{emp.first_name}, here is your current compensation summary (#{emp.employee_code}):
        • Base Salary: #{fmt(sal.base_cents, sym)}
        • Bonus Target: #{sal.bonus_target_pct}%
        • Gross Total: #{fmt(sal.total_local_cents, sym)} (#{fmt_usd(sal.total_usd_cents)} USD)
        • Estimated Net Pay: #{fmt(sal.net_local_cents, sym)}
        • Band Position: #{sal.band_status.humanize} (#{sal.compa_ratio.to_f.round(2)}x compa-ratio)
      TEXT
      response_payload(answer)
    end

    def handle_hr_agent
      q = @question.downcase

      # 1. Action: Simulate or Apply Raise (e.g. "Simulate a 5% raise for ACME-00002")
      if (match = @question.match(/(simulate|apply)\s+(?:a\s+)?(\d+(?:\.\d+)?)%\s+raise\s+(?:for\s+)?(ACME-\d+)/i))
        mode = match[1].downcase
        pct = match[2].to_f
        code = match[3].upcase
        emp = Employee.includes(:country, :salary).find_by(employee_code: code)
        return response_payload("Could not find employee #{code}.") unless emp

        new_base_cents = (emp.salary.base_cents * (1.0 + pct / 100.0)).round(-2)
        sym = emp.country.currency_symbol

        if mode == "simulate"
          sim = SalaryCalculator.simulate_adjustment(employee: emp, new_base_cents: new_base_cents)
          answer = <<~TEXT.strip
            Simulation for #{emp.full_name} (#{code}) — +#{pct}% Base Raise:
            • Current Base: #{fmt(sim[:previous_base_cents], sym)} (#{sim[:previous_compa_ratio].to_f.round(2)}x)
            • Proposed Base: #{fmt(sim[:new_base_cents], sym)} (#{sim[:new_compa_ratio].to_f.round(2)}x, #{sim[:new_band_status].humanize})
            • Annualized USD Cost Impact: #{fmt_usd(sim[:annual_usd_delta_cents])}
          TEXT
          return response_payload(answer, action: {
            executed: false,
            title: "Simulation Complete (No DB Changes)",
            detail: "#{code}: +#{pct}% -> #{fmt(new_base_cents, sym)}"
          })
        else
          reason = @question[/reason\s+(.+)$/i, 1]&.strip || "AI Copilot Band & Merit Alignment"
          SalaryCalculator.apply_adjustment!(
            employee: emp,
            new_base_cents: new_base_cents,
            reason: reason,
            changed_by: "HR AI Agent (Maya Lin)"
          )
          answer = <<~TEXT.strip
            Applied +#{pct}% raise for #{emp.full_name} (#{code}).
            New Base Salary: #{fmt(new_base_cents, sym)}.
            An immutable SalaryRevision audit record has been saved with reason: "#{reason}".
          TEXT
          return response_payload(answer, action: {
            executed: true,
            title: "Salary Adjustment Applied",
            detail: "#{code} updated to #{fmt(new_base_cents, sym)} (#{reason})"
          })
        end
      end

      # 2. Below Band / Out-of-Band Query
      if q.match?(/below band|underpaid|out of band|below_band/)
        scope = Employee.joins(:salary).where(salaries: { band_status: "below_band" })
        level_match = @question.match(/\b(L[1-7])\b/i)
        scope = scope.where(job_level: level_match[1].upcase) if level_match

        count = scope.count
        sample = scope.includes(:country, :department, :salary).limit(5).map do |e|
          "• #{e.employee_code} #{e.full_name} (#{e.country.code} #{e.job_level}, #{e.department.name}) — Compa-Ratio #{e.salary.compa_ratio.to_f.round(2)}x"
        end

        answer = <<~TEXT.strip
          There are #{count} employees currently classified as Below Band#{level_match ? " in #{level_match[1].upcase}" : ""}.
          Top examples:
          #{sample.join("\n")}
        TEXT
        return response_payload(answer)
      end

      # 3. Spend / Headcount Query by Country and/or Department
      if q.match?(/spend|payroll|cost|how much|headcount|pay/)
        scope = Employee.joins(:country, :department, :salary)
        matched_country = Country.all.find { |c| q.include?(c.name.downcase) || q.match?(/\b#{Regexp.escape(c.code.downcase)}\b/) }
        matched_dept = Department.all.find { |d| q.include?(d.name.downcase) || q.match?(/\b#{Regexp.escape(d.code.downcase)}\b/) }

        scope = scope.where(country_id: matched_country.id) if matched_country
        scope = scope.where(department_id: matched_dept.id) if matched_dept

        headcount = scope.count
        total_usd_cents = scope.sum("salaries.total_usd_cents")
        avg_usd_cents = headcount.positive? ? (total_usd_cents / headcount) : 0

        label = [matched_dept&.name, matched_country&.name].compact.join(" in ")
        label = "the entire organization" if label.blank?

        answer = <<~TEXT.strip
          Compensation summary for #{label}:
          • Headcount: #{headcount} employees
          • Annualized Total Spend (USD): #{fmt_usd(total_usd_cents)}
          • Average Total Comp (USD): #{fmt_usd(avg_usd_cents)} / employee
        TEXT
        return response_payload(answer)
      end

      # 4. Knowledge Base Fallback
      if @citations.any?
        top_entries = KnowledgeEntry.where(slug: @citations.map { |c| c[:slug] })
        summary = top_entries.map { |e| "• #{e.title}: #{e.content}" }.join("\n\n")
        return response_payload("Based on ACME's Compensation Knowledge Base:\n\n#{summary}")
      end

      response_payload(
        "I can help with org spend queries (e.g. 'How much do we spend on Engineering in Germany?'), " \
        "band compliance ('How many employees are below band?'), policy formulas, or actions like " \
        "'Simulate a 5% raise for ACME-00002'."
      )
    end

    def response_payload(answer, action: nil)
      {
        answer: answer,
        citations: @citations,
        action: action
      }
    end

    def fmt(cents, sym)
      "#{sym}#{(cents / 100.0).round(0).to_i.to_s.reverse.gsub(/(\d{3})(?=\d)/, '\\1,').reverse}"
    end

    def fmt_usd(cents)
      dollars = (cents / 100.0).round(0).to_i
      "$#{dollars.to_s.reverse.gsub(/(\d{3})(?=\d)/, '\\1,').reverse}"
    end
  end
end
