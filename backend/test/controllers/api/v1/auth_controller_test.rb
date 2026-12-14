require "test_helper"

class Api::V1::AuthControllerTest < ActionDispatch::IntegrationTest
  setup do
    @country = Country.create!(
      code: "US", name: "United States", currency_code: "USD", currency_symbol: "$",
      fx_to_usd: 1.0, default_tax_rate: 0.24, annual_allowance_cents: 240_000
    )
    @dept = Department.create!(code: "HR", name: "People & HR", annual_budget_usd_cents: 10_000_000)
    @hr = Employee.create!(
      employee_code: "ACME-00001", first_name: "Maya", last_name: "Lin",
      email: "maya.auth@acme.io", job_title: "VP People", job_level: "L6",
      department: @dept, country: @country, role: "hr_manager",
      password: "Password123!", hired_on: Date.new(2023, 1, 1), status: "active"
    )
    @emp = Employee.create!(
      employee_code: "ACME-00002", first_name: "Aarav", last_name: "Sharma",
      email: "aarav.auth@acme.io", job_title: "Engineer", job_level: "L3",
      department: @dept, country: @country, role: "employee",
      password: "Password123!", hired_on: Date.new(2023, 1, 1), status: "active"
    )
  end

  test "login returns token for valid credentials and 401 for invalid" do
    post "/api/v1/auth/login", params: { email: "maya.auth@acme.io", password: "Password123!" }
    assert_response :success
    body = JSON.parse(response.body)
    assert_not_nil body["token"]
    assert_equal "hr_manager", body["user"]["role"]

    post "/api/v1/auth/login", params: { email: "maya.auth@acme.io", password: "wrong" }
    assert_response :unauthorized
  end

  test "employee token cannot access HR endpoints or other employees" do
    emp_token = AuthToken.encode({ sub: @emp.id, role: "employee" })
    headers = { "Authorization" => "Bearer #{emp_token}" }

    get "/api/v1/employees", headers: headers
    assert_response :forbidden

    get "/api/v1/analytics/overview", headers: headers
    assert_response :forbidden

    get "/api/v1/employees/#{@hr.id}", headers: headers
    assert_response :forbidden
  end
end
