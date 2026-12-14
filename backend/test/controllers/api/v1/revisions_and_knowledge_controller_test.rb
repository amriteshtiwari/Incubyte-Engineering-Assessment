require "test_helper"

class Api::V1::RevisionsAndKnowledgeControllerTest < ActionDispatch::IntegrationTest
  setup do
    KnowledgeSync.sync_core_policies!
    @country = Country.create!(
      code: "DE", name: "Germany", currency_code: "EUR", currency_symbol: "€",
      fx_to_usd: 1.08, default_tax_rate: 0.32, annual_allowance_cents: 200_000
    )
    @dept = Department.create!(code: "PRD", name: "Product", annual_budget_usd_cents: 20_000_000)
    @hr = Employee.create!(
      employee_code: "ACME-00001", first_name: "Maya", last_name: "Lin",
      email: "maya.rev@acme.io", job_title: "VP People", job_level: "L6",
      department: @dept, country: @country, role: "hr_manager",
      hired_on: Date.new(2022, 1, 1), status: "active"
    )
    @emp = Employee.create!(
      employee_code: "ACME-00003", first_name: "Elena", last_name: "Weber",
      email: "elena.rev@acme.io", job_title: "Staff PM", job_level: "L4",
      department: @dept, country: @country, role: "employee",
      hired_on: Date.new(2023, 1, 1), status: "active"
    )
    SalaryRevision.create!(
      employee: @emp, previous_base_cents: 10_000_000, new_base_cents: 11_000_000,
      change_pct: 10.0, adjustment_type: "merit_increment", reason: "Annual Merit",
      changed_by: "Maya Lin", effective_from: Date.current
    )
    @hr_headers = { "Authorization" => "Bearer #{AuthToken.encode({ sub: @hr.id, role: "hr_manager" })}" }
    @emp_headers = { "Authorization" => "Bearer #{AuthToken.encode({ sub: @emp.id, role: "employee" })}" }
  end

  test "GET /api/v1/revisions is HR-only" do
    get "/api/v1/revisions", headers: @emp_headers
    assert_response :forbidden

    get "/api/v1/revisions", headers: @hr_headers
    assert_response :success
    body = JSON.parse(response.body)
    assert_equal 1, body["data"].size
    assert_equal "Annual Merit", body["data"].first["reason"]
  end

  test "GET /api/v1/knowledge supports search and category filter for authenticated users" do
    get "/api/v1/knowledge", params: { q: "compa-ratio", category: "formula" }, headers: @emp_headers
    assert_response :success
    body = JSON.parse(response.body)
    assert body["data"].any? { |e| e["slug"] == "formula-compa-ratio" }
  end

  test "GET /api/v1/health and /api/v1/meta return system metadata" do
    get "/api/v1/health"
    assert_response :success
    assert_equal "ok", JSON.parse(response.body)["status"]

    get "/api/v1/meta"
    assert_response :success
    meta = JSON.parse(response.body)
    assert_equal 1, meta["countries"].size
    assert_equal 7, meta["job_levels"].size
  end
end
