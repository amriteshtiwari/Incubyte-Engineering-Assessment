require "benchmark"

puts "Seeding ACME Compensation Hub..."

elapsed = Benchmark.realtime do
  # 1. Core Knowledge Policies
  KnowledgeSync.sync_core_policies!

  # 2. Countries (8 global hubs)
  countries_data = [
    { code: "US", name: "United States", currency_code: "USD", currency_symbol: "$", fx_to_usd: 1.0, default_tax_rate: 0.24, annual_allowance_cents: 240_000 },
    { code: "IN", name: "India", currency_code: "INR", currency_symbol: "₹", fx_to_usd: 0.012, default_tax_rate: 0.20, annual_allowance_cents: 12_000_000 },
    { code: "UK", name: "United Kingdom", currency_code: "GBP", currency_symbol: "£", fx_to_usd: 1.27, default_tax_rate: 0.28, annual_allowance_cents: 180_000 },
    { code: "DE", name: "Germany", currency_code: "EUR", currency_symbol: "€", fx_to_usd: 1.08, default_tax_rate: 0.32, annual_allowance_cents: 200_000 },
    { code: "CA", name: "Canada", currency_code: "CAD", currency_symbol: "C$", fx_to_usd: 0.74, default_tax_rate: 0.25, annual_allowance_cents: 200_000 },
    { code: "SG", name: "Singapore", currency_code: "SGD", currency_symbol: "S$", fx_to_usd: 0.74, default_tax_rate: 0.15, annual_allowance_cents: 240_000 },
    { code: "BR", name: "Brazil", currency_code: "BRL", currency_symbol: "R$", fx_to_usd: 0.20, default_tax_rate: 0.22, annual_allowance_cents: 600_000 },
    { code: "JP", name: "Japan", currency_code: "JPY", currency_symbol: "¥", fx_to_usd: 0.0067, default_tax_rate: 0.23, annual_allowance_cents: 36_000_000 }
  ]

  countries = countries_data.each_with_object({}) do |attrs, map|
    c = Country.find_or_initialize_by(code: attrs[:code])
    c.assign_attributes(attrs)
    c.save!
    map[c.code] = c
  end

  # 3. Departments
  departments_data = [
    { code: "ENG", name: "Engineering", annual_budget_usd_cents: 65_000_000_00 },
    { code: "PRD", name: "Product", annual_budget_usd_cents: 18_000_000_00 },
    { code: "SLS", name: "Sales", annual_budget_usd_cents: 25_000_000_00 },
    { code: "OPS", name: "Operations", annual_budget_usd_cents: 15_000_000_00 },
    { code: "FIN", name: "Finance", annual_budget_usd_cents: 10_000_000_00 },
    { code: "HR",  name: "People & HR", annual_budget_usd_cents: 8_000_000_00 }
  ]

  departments = departments_data.map do |attrs|
    d = Department.find_or_initialize_by(code: attrs[:code])
    d.assign_attributes(attrs)
    d.save!
    d
  end

  # 4. Compensation Bands (8 countries x 7 levels = 56 bands)
  # Base US midpoints in USD cents
  us_midpoints_cents = {
    "L1" => 7_500_000,   # $75k
    "L2" => 10_500_000,  # $105k
    "L3" => 14_000_000,  # $140k
    "L4" => 18_000_000,  # $180k
    "L5" => 22_500_000,  # $225k
    "L6" => 28_000_000,  # $280k
    "L7" => 36_000_000   # $360k
  }
  bonus_targets = { "L1" => 5.0, "L2" => 8.0, "L3" => 10.0, "L4" => 12.0, "L5" => 15.0, "L6" => 20.0, "L7" => 25.0 }
  # Purchasing-power / market multipliers relative to US USD, converted to local currency
  market_usd_ratio = {
    "US" => 1.00, "IN" => 0.34, "UK" => 0.82, "DE" => 0.78,
    "CA" => 0.84, "SG" => 0.88, "BR" => 0.38, "JP" => 0.65
  }

  bands_by_country_level = {}
  countries.each do |code, country|
    CompensationBand::JOB_LEVELS.each do |level|
      usd_mid = us_midpoints_cents[level] * market_usd_ratio[code]
      local_mid = (usd_mid / country.fx_to_usd.to_f).round(-3)
      local_min = (local_mid * 0.82).round(-3)
      local_max = (local_mid * 1.20).round(-3)

      band = CompensationBand.find_or_initialize_by(country: country, job_level: level)
      band.assign_attributes(
        min_cents: local_min,
        mid_cents: local_mid,
        max_cents: local_max,
        bonus_target_pct: bonus_targets[level]
      )
      band.save!
      bands_by_country_level[[country.id, level]] = band
    end
  end

  # Skip bulk employee seeding if already seeded
  if Employee.count >= 10_000
    puts "Already have #{Employee.count} employees. Skipping bulk seed."
  else
    Employee.delete_all if Employee.count > 0

    first_names = %w[
      Maya Aarav Elena Liam Noah Olivia Sophia Lucas Mia Ethan Ava Priya Rohan Ananya
      Kenji Yumi Mateo Sofia Gabriel Isabella Oliver Amelia Leo Chloe Hiroto Sakura
      Benjamin Hannah Daniel Grace Samuel Ella Arjun Diya Vikram Neha Felix Clara
    ]
    last_names = %w[
      Lin Sharma Weber Smith Johnson Patel Mueller Silva Tanaka Brown Garcia Kim
      Nguyen Rossi Dubois Hernandez Martinez Davis Rodriguez Wilson Anderson Thomas
      Taylor Moore Jackson Martin Lee Perez Thompson White Harris Sanchez Clark
    ]
    titles_by_dept = {
      "ENG" => ["Software Engineer", "Backend Engineer", "Frontend Engineer", "Site Reliability Engineer", "Data Engineer", "Platform Engineer"],
      "PRD" => ["Product Manager", "Product Designer", "UX Researcher", "Technical Program Manager"],
      "SLS" => ["Account Executive", "Solutions Consultant", "Sales Development Rep", "Enterprise Account Director"],
      "OPS" => ["Operations Specialist", "Supply Chain Analyst", "Customer Success Manager", "Program Coordinator"],
      "FIN" => ["Financial Analyst", "Senior Accountant", "FP&A Manager", "Payroll Specialist"],
      "HR"  => ["HR Business Partner", "Talent Acquisition Specialist", "Compensation Analyst", "People Operations Lead"]
    }
    level_weights = %w[L1 L1 L2 L2 L2 L3 L3 L3 L3 L4 L4 L4 L5 L5 L6 L7]
    country_weights = %w[US US US US IN IN IN UK UK DE DE CA SG BR JP]
    dept_weights = %w[ENG ENG ENG ENG PRD PRD SLS SLS OPS OPS FIN HR]

    rng = Random.new(42)
    now = Time.current
    total_employees = 10_000
    batch_size = 1_000
    hr_digest = BCrypt::Password.create("AcmeHR!2026")
    emp_digest = BCrypt::Password.create("AcmeEmp!2026")

    # Featured demo personas at the top
    featured = [
      { code: "ACME-00001", first: "Maya", last: "Lin", email: "maya.lin@acme.io", title: "VP of People & Compensation", level: "L6", dept_code: "HR", country_code: "US", role: "hr_manager" },
      { code: "ACME-00002", first: "Aarav", last: "Sharma", email: "aarav.sharma@acme.io", title: "Senior Software Engineer", level: "L3", dept_code: "ENG", country_code: "IN", role: "employee" },
      { code: "ACME-00003", first: "Elena", last: "Weber", email: "elena.weber@acme.io", title: "Staff Product Manager", level: "L4", dept_code: "PRD", country_code: "DE", role: "employee" }
    ]

    dept_by_code = departments.index_by(&:code)
    country_list = countries.values.index_by(&:id)

    employee_rows = []
    salary_meta = []

    (1..total_employees).each do |i|
      if i <= featured.length
        f = featured[i - 1]
        emp_code = f[:code]
        first = f[:first]
        last = f[:last]
        email = f[:email]
        title = f[:title]
        level = f[:level]
        dept = dept_by_code[f[:dept_code]]
        country = countries[f[:country_code]]
        role = f[:role]
      else
        emp_code = format("ACME-%05d", i)
        first = first_names[rng.rand(first_names.length)]
        last = last_names[rng.rand(last_names.length)]
        email = "#{first.downcase}.#{last.downcase}.#{i}@acme.io"
        dept = dept_by_code[dept_weights[rng.rand(dept_weights.length)]]
        country = countries[country_weights[rng.rand(country_weights.length)]]
        level = level_weights[rng.rand(level_weights.length)]
        base_title = titles_by_dept[dept.code][rng.rand(titles_by_dept[dept.code].length)]
        prefix = case level
                 when "L1" then "Associate "
                 when "L2" then ""
                 when "L3" then "Senior "
                 when "L4" then "Staff "
                 when "L5" then "Principal "
                 when "L6" then "Director, "
                 when "L7" then "VP, "
                 end
        title = "#{prefix}#{base_title}"
        role = dept.code == "HR" && %w[L5 L6 L7].include?(level) ? "hr_manager" : "employee"
      end

      hired_on = Date.current - rng.rand(30..2500)
      status = rng.rand < 0.97 ? "active" : "on_leave"

      employee_rows << {
        employee_code: emp_code,
        first_name: first,
        last_name: last,
        email: email,
        job_title: title,
        job_level: level,
        department_id: dept.id,
        country_id: country.id,
        role: role,
        password_digest: role == "hr_manager" ? hr_digest : emp_digest,
        hired_on: hired_on,
        status: status,
        created_at: now,
        updated_at: now
      }

      # Determine realistic base salary: ~12% below band, ~80% in band, ~8% above band
      band = bands_by_country_level[[country.id, level]]
      roll = rng.rand
      multiplier = if roll < 0.12
                     0.72 + rng.rand * 0.09 # below min (0.82)
                   elsif roll < 0.92
                     0.83 + rng.rand * 0.36 # inside [0.82, 1.20]
                   else
                     1.22 + rng.rand * 0.12 # above max (1.20)
                   end
      base_cents = (band.mid_cents * multiplier).round(-2)
      computed = SalaryCalculator.compute(base_cents: base_cents, country: country, band: band)

      salary_meta << {
        employee_code: emp_code,
        computed: computed,
        effective_from: hired_on
      }
    end

    puts "Inserting #{employee_rows.size} employees in batches of #{batch_size}..."
    employee_rows.each_slice(batch_size) do |slice|
      Employee.insert_all!(slice)
    end

    code_to_id = Employee.pluck(:employee_code, :id).to_h

    salary_rows = salary_meta.map do |m|
      c = m[:computed]
      {
        employee_id: code_to_id.fetch(m[:employee_code]),
        base_cents: c[:base_cents],
        bonus_target_pct: c[:bonus_target_pct],
        allowance_cents: c[:allowance_cents],
        total_local_cents: c[:total_local_cents],
        estimated_tax_cents: c[:estimated_tax_cents],
        net_local_cents: c[:net_local_cents],
        total_usd_cents: c[:total_usd_cents],
        compa_ratio: c[:compa_ratio],
        band_status: c[:band_status],
        effective_from: m[:effective_from],
        created_at: now,
        updated_at: now
      }
    end

    puts "Inserting #{salary_rows.size} salaries..."
    salary_rows.each_slice(batch_size) do |slice|
      Salary.insert_all!(slice)
    end

    # Seed initial revision history for the first 250 employees
    revision_rows = salary_rows.first(250).map do |s|
      prev = (s[:base_cents] * 0.92).round(-2)
      {
        employee_id: s[:employee_id],
        previous_base_cents: prev,
        new_base_cents: s[:base_cents],
        change_pct: 8.70,
        reason: "Annual Merit & Market Alignment Cycle",
        changed_by: "Maya Lin (ACME-00001)",
        effective_from: Date.current - 90,
        created_at: now,
        updated_at: now
      }
    end
    SalaryRevision.insert_all!(revision_rows)
  end
end

puts "Seeded #{Employee.count} employees, #{Salary.count} salaries, #{CompensationBand.count} bands, and #{KnowledgeEntry.count} knowledge entries in #{elapsed.round(2)}s."
