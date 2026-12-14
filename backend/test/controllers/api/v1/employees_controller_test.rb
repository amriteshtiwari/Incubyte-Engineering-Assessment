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
    get "/api/v1/employees", params: { q: "Aarav", band_status: "below_band" }
    assert_response :success
    body = JSON.parse(response.body)
    assert_equal 1, body["meta"]["total_count"]
    assert_equal "ACME-00100", body["data"].first["employee_code"]
  end

  test "POST /api/v1/employees/:id/adjust_salary updates salary and returns revision" do
    post "/api/v1/employees/#{@emp.id}/adjust_salary", params: {
      new_base_cents: 14_000_000,
      reason: "Promotion to Midpoint"
    }
    assert_response :success
    body = JSON.parse(response.body)
    assert_equal "in_band", body["employee"]["salary"]["band_status"]
    assert_equal "Promotion to Midpoint", body["revision"]["reason"]
  end
end
