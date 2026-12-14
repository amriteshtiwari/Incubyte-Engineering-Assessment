require "test_helper"

class Api::V1::AiControllerTest < ActionDispatch::IntegrationTest
  setup do
    KnowledgeSync.sync_core_policies!
    @country = Country.create!(
      code: "DE",
      name: "Germany",
      currency_code: "EUR",
      currency_symbol: "€",
      fx_to_usd: 1.0,
      default_tax_rate: 0.30,
      annual_allowance_cents: 200_000
    )
    @dept = Department.create!(code: "ENG", name: "Engineering", annual_budget_usd_cents: 50_000_000)
    @band = CompensationBand.create!(
      country: @country,
      job_level: "L3",
      min_cents: 9_000_000,
      mid_cents: 11_000_000,
      max_cents: 13_000_000,
      bonus_target_pct: 10.0
    )
    @hr = Employee.create!(
      employee_code: "ACME-00001",
      first_name: "Maya",
      last_name: "Lin",
      email: "maya.ai@acme.io",
      job_title: "VP People",
      job_level: "L6",
      department: @dept,
      country: @country,
      role: "hr_manager",
      hired_on: Date.new(2023, 1, 1),
      status: "active"
    )
    @hr_headers = { "Authorization" => "Bearer #{AuthToken.encode({ sub: @hr.id, role: "hr_manager" })}" }

    @emp = Employee.create!(
      employee_code: "ACME-00002",
      first_name: "Aarav",
      last_name: "Sharma",
      email: "aarav.ai@acme.io",
      job_title: "Senior Engineer",
      job_level: "L3",
      department: @dept,
      country: @country,
      role: "employee",
      hired_on: Date.new(2024, 1, 1),
      status: "active"
    )
    @emp_headers = { "Authorization" => "Bearer #{AuthToken.encode({ sub: @emp.id, role: "employee" })}" }

    c = SalaryCalculator.compute(base_cents: 8_000_000, country: @country, band: @band)
    @emp.create_salary!(
      base_cents: c[:base_cents],
      bonus_target_pct: c[:bonus_target_pct],
      allowance_cents: c[:allowance_cents],
      total_local_cents: c[:total_local_cents],
      estimated_tax_cents: c[:estimated_tax_cents],
      net_local_cents: c[:net_local_cents],
      total_usd_cents: c[:total_usd_cents],
      compa_ratio: c[:compa_ratio],
      band_status: c[:band_status],
      effective_from: Date.new(2024, 1, 1)
    )
  end

  test "Employee AI Agent explains salary calculation scoped to employee" do
    post "/api/v1/ai/ask",
         params: {
           agent_type: "hr", # even if employee tries hr, backend forces employee scope
           question: "How is my salary and net pay calculated?"
         },
         headers: @emp_headers
    assert_response :success
    body = JSON.parse(response.body)
    assert_includes body["answer"], "Base Salary"
    assert_includes body["answer"], "Estimated Net Pay"
  end

  test "HR AI Agent answers org spend and executes raise apply" do
    post "/api/v1/ai/ask",
         params: {
           agent_type: "hr",
           question: "How much do we spend on Engineering in Germany?"
         },
         headers: @hr_headers
    assert_response :success
    body = JSON.parse(response.body)
    assert_includes body["answer"], "Engineering in Germany"

    post "/api/v1/ai/ask",
         params: {
           agent_type: "hr",
           question: "Apply a 10% raise for ACME-00002 reason Market alignment"
         },
         headers: @hr_headers
    assert_response :success
    apply_body = JSON.parse(response.body)
    assert_equal true, apply_body["action"]["executed"]
    assert_equal 8_800_000, @emp.salary.reload.base_cents
  end

  test "HR AI Agent handles below-band query and raise simulation without mutating" do
    post "/api/v1/ai/ask",
         params: { agent_type: "hr", question: "How many employees are below band?" },
         headers: @hr_headers
    assert_response :success
    assert_includes JSON.parse(response.body)["answer"], "Below Band"

    post "/api/v1/ai/ask",
         params: { agent_type: "hr", question: "Simulate a 5% raise for ACME-00002" },
         headers: @hr_headers
    assert_response :success
    sim_body = JSON.parse(response.body)
    assert_equal false, sim_body["action"]["executed"]
    assert_equal 8_000_000, @emp.salary.reload.base_cents
  end

  test "Employee AI Agent answers band position query" do
    post "/api/v1/ai/ask",
         params: { agent_type: "employee", question: "Where am I in my pay band?" },
         headers: @emp_headers
    assert_response :success
    assert_includes JSON.parse(response.body)["answer"], "Compa-Ratio"
  end
end
