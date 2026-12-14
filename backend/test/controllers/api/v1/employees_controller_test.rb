require "test_helper"

class Api::V1::EmployeesControllerTest < ActionDispatch::IntegrationTest
  setup do
    @country = Country.create!(
      code: "US",
      name: "United States",
      currency_code: "USD",
      currency_symbol: "$",
      fx_to_usd: 1.0,
      default_tax_rate: 0.24,
      annual_allowance_cents: 240_000
    )
    @dept = Department.create!(code: "ENG", name: "Engineering", annual_budget_usd_cents: 50_000_000)
    @band = CompensationBand.create!(
      country: @country,
      job_level: "L3",
      min_cents: 11_000_000,
      mid_cents: 14_000_000,
      max_cents: 17_000_000,
      bonus_target_pct: 10.0
    )
    @band_l4 = CompensationBand.create!(
      country: @country,
      job_level: "L4",
      min_cents: 15_000_000,
      mid_cents: 18_000_000,
      max_cents: 21_000_000,
      bonus_target_pct: 12.0
    )
    @hr = Employee.create!(
      employee_code: "ACME-00001",
      first_name: "Maya",
      last_name: "Lin",
      email: "maya.emp@acme.io",
      job_title: "VP People",
      job_level: "L6",
      department: @dept,
      country: @country,
      role: "hr_manager",
      hired_on: Date.new(2022, 1, 1),
      status: "active"
    )
    @hr_headers = { "Authorization" => "Bearer #{AuthToken.encode({ sub: @hr.id, role: "hr_manager" })}" }

    @emp = Employee.create!(
      employee_code: "ACME-00100",
      first_name: "Aarav",
      last_name: "Sharma",
      email: "aarav.api@acme.io",
      job_title: "Senior Engineer",
      job_level: "L3",
      department: @dept,
      country: @country,
      role: "employee",
      hired_on: Date.new(2023, 5, 1),
      status: "active"
    )
    c = SalaryCalculator.compute(base_cents: 10_000_000, country: @country, band: @band)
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
      effective_from: Date.new(2023, 5, 1)
    )
  end

  test "GET /api/v1/employees supports search and band_status filter" do
    get "/api/v1/employees", params: { q: "Aarav", band_status: "below_band" }, headers: @hr_headers
    assert_response :success
    body = JSON.parse(response.body)
    assert_equal 1, body["meta"]["total_count"]
    assert_equal "ACME-00100", body["data"].first["employee_code"]
  end

  test "POST /api/v1/employees/:id/adjust_salary supports increment_pct, bonus, spot bonus, and promotion" do
    post "/api/v1/employees/#{@emp.id}/adjust_salary",
         params: {
           increment_pct: 50,
           new_bonus_target_pct: 15,
           spot_bonus_cents: 500_000,
           new_job_level: "L4",
           adjustment_type: "promotion",
           reason: "Promotion to Staff Engineer"
         },
         headers: @hr_headers
    assert_response :success
    body = JSON.parse(response.body)
    assert_equal "L4", body["employee"]["job_level"]
    assert_equal 15_000_000, body["employee"]["salary"]["base_cents"]
    assert_equal 15.0, body["employee"]["salary"]["bonus_target_pct"]
    assert_equal 500_000, body["employee"]["salary"]["spot_bonus_cents"]
    assert_equal "in_band", body["employee"]["salary"]["band_status"]
    assert_equal "promotion", body["revision"]["adjustment_type"]
  end

  test "GET /api/v1/employees/:id/payslip supports any month and resolves historical base" do
    get "/api/v1/employees/#{@emp.id}/payslip", params: { month: "2024-06" }, headers: @hr_headers
    assert_response :success
    body = JSON.parse(response.body)
    assert_equal "June 2024", body["payslip"]["period"]
    assert_equal 10_000_000, body["payslip"]["annual"]["base_cents"]
  end

  test "GET /api/v1/employees/:id/payslip enforces hire date, format, and RBAC" do
    emp_headers = { "Authorization" => "Bearer #{AuthToken.encode({ sub: @emp.id, role: "employee" })}" }

    get "/api/v1/employees/#{@emp.id}/payslip", params: { month: "2020-01" }, headers: emp_headers
    assert_response :unprocessable_entity

    get "/api/v1/employees/#{@emp.id}/payslip", params: { month: "bad-date" }, headers: emp_headers
    assert_response :unprocessable_entity

    get "/api/v1/employees/#{@hr.id}/payslip", headers: emp_headers
    assert_response :forbidden
  end

  test "POST /api/v1/employees/:id/simulate_adjustment previews without mutating" do
    post "/api/v1/employees/#{@emp.id}/simulate_adjustment",
         params: { increment_pct: 20, new_bonus_target_pct: 12 },
         headers: @hr_headers
    assert_response :success
    sim = JSON.parse(response.body)
    assert_equal 12_000_000, sim["new_base_cents"]
    assert_equal 10_000_000, @emp.salary.reload.base_cents
  end
end
