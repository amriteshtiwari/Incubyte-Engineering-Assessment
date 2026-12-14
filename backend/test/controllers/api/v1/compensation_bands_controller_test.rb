require "test_helper"

class Api::V1::CompensationBandsControllerTest < ActionDispatch::IntegrationTest
  setup do
    @us = Country.create!(
      code: "US", name: "United States", currency_code: "USD", currency_symbol: "$",
      fx_to_usd: 1.0, default_tax_rate: 0.24, annual_allowance_cents: 240_000
    )
    @uk = Country.create!(
      code: "UK", name: "United Kingdom", currency_code: "GBP", currency_symbol: "£",
      fx_to_usd: 1.27, default_tax_rate: 0.28, annual_allowance_cents: 180_000
    )
    @dept = Department.create!(code: "HR", name: "People & HR", annual_budget_usd_cents: 10_000_000)
    @band_us = CompensationBand.create!(
      country: @us, job_level: "L3", min_cents: 11_000_000, mid_cents: 14_000_000, max_cents: 17_000_000, bonus_target_pct: 10.0
    )
    @band_uk = CompensationBand.create!(
      country: @uk, job_level: "L3", min_cents: 8_000_000, mid_cents: 10_000_000, max_cents: 12_000_000, bonus_target_pct: 10.0
    )
    @hr = Employee.create!(
      employee_code: "ACME-00001", first_name: "Maya", last_name: "Lin",
      email: "maya.bands@acme.io", job_title: "VP People", job_level: "L6",
      department: @dept, country: @us, role: "hr_manager",
      hired_on: Date.new(2022, 1, 1), status: "active"
    )
    @emp = Employee.create!(
      employee_code: "ACME-00002", first_name: "Aarav", last_name: "Sharma",
      email: "aarav.bands@acme.io", job_title: "Engineer", job_level: "L3",
      department: @dept, country: @us, role: "employee",
      hired_on: Date.new(2023, 1, 1), status: "active"
    )
    @hr_headers = { "Authorization" => "Bearer #{AuthToken.encode({ sub: @hr.id, role: "hr_manager" })}" }
    @emp_headers = { "Authorization" => "Bearer #{AuthToken.encode({ sub: @emp.id, role: "employee" })}" }
  end

  test "HR can list and filter bands while employee receives 403" do
    get "/api/v1/compensation_bands", headers: @emp_headers
    assert_response :forbidden

    get "/api/v1/compensation_bands", params: { country_id: @us.id }, headers: @hr_headers
    assert_response :success
    body = JSON.parse(response.body)
    assert_equal 1, body["data"].size
    assert_equal "US", body["data"].first["country_code"]
  end

  test "HR can update band and sync knowledge base, and invalid bounds fail" do
    patch "/api/v1/compensation_bands/#{@band_us.id}",
          params: { compensation_band: { min_cents: 12_000_000, mid_cents: 15_000_000, max_cents: 18_000_000, bonus_target_pct: 12.0 } },
          headers: @hr_headers
    assert_response :success
    assert_equal 15_000_000, @band_us.reload.mid_cents
    assert_includes KnowledgeEntry.find_by(slug: "band-us-l3").content, "12.0%"

    patch "/api/v1/compensation_bands/#{@band_us.id}",
          params: { compensation_band: { min_cents: 20_000_000, mid_cents: 15_000_000, max_cents: 18_000_000 } },
          headers: @hr_headers
    assert_response :unprocessable_entity
  end
end
