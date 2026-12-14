require "test_helper"

class Api::V1::AnalyticsControllerTest < ActionDispatch::IntegrationTest
  setup do
    @country = Country.create!(
      code: "UK",
      name: "United Kingdom",
      currency_code: "GBP",
      currency_symbol: "£",
      fx_to_usd: 1.25,
      default_tax_rate: 0.25,
      annual_allowance_cents: 100_000
    )
    @dept = Department.create!(code: "PRD", name: "Product", annual_budget_usd_cents: 20_000_000)
    @band = CompensationBand.create!(
      country: @country,
      job_level: "L2",
      min_cents: 6_000_000,
      mid_cents: 8_000_000,
      max_cents: 10_000_000,
      bonus_target_pct: 8.0
    )
    emp = Employee.create!(
      employee_code: "ACME-00200",
      first_name: "Liam",
      last_name: "Brown",
      email: "liam.analytics@acme.io",
      job_title: "Product Manager",
      job_level: "L2",
      department: @dept,
      country: @country,
      role: "hr_manager",
      hired_on: Date.new(2024, 2, 1),
      status: "active"
    )
    @headers = { "Authorization" => "Bearer #{AuthToken.encode({ sub: emp.id, role: "hr_manager" })}" }
    c = SalaryCalculator.compute(base_cents: 8_000_000, country: @country, band: @band)
    emp.create_salary!(
      base_cents: c[:base_cents],
      bonus_target_pct: c[:bonus_target_pct],
      allowance_cents: c[:allowance_cents],
      total_local_cents: c[:total_local_cents],
      estimated_tax_cents: c[:estimated_tax_cents],
      net_local_cents: c[:net_local_cents],
      total_usd_cents: c[:total_usd_cents],
      compa_ratio: c[:compa_ratio],
      band_status: c[:band_status],
      effective_from: Date.new(2024, 2, 1)
    )
  end

  test "GET /api/v1/analytics/overview returns aggregated org metrics" do
    get "/api/v1/analytics/overview", headers: @headers
    assert_response :success
    body = JSON.parse(response.body)
    assert_equal 1, body["summary"]["total_employees"]
    assert_equal 1, body["by_country"].size
    assert_equal "UK", body["by_country"].first["code"]
    assert_equal "PRD", body["by_department"].first["code"]
  end
end
