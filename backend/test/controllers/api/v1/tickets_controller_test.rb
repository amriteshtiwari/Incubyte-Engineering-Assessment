require "test_helper"

class Api::V1::TicketsControllerTest < ActionDispatch::IntegrationTest
  setup do
    @country = Country.create!(
      code: "US", name: "United States", currency_code: "USD", currency_symbol: "$",
      fx_to_usd: 1.0, default_tax_rate: 0.24, annual_allowance_cents: 240_000
    )
    @dept = Department.create!(code: "ENG", name: "Engineering", annual_budget_usd_cents: 10_000_000)
    @hr = Employee.create!(
      employee_code: "ACME-00001", first_name: "Maya", last_name: "Lin",
      email: "maya.tkt@acme.io", job_title: "VP People", job_level: "L6",
      department: @dept, country: @country, role: "hr_manager",
      hired_on: Date.new(2023, 1, 1), status: "active"
    )
    @emp = Employee.create!(
      employee_code: "ACME-00002", first_name: "Aarav", last_name: "Sharma",
      email: "aarav.tkt@acme.io", job_title: "Engineer", job_level: "L3",
      department: @dept, country: @country, role: "employee",
      hired_on: Date.new(2023, 1, 1), status: "active"
    )
    @hr_headers = { "Authorization" => "Bearer #{AuthToken.encode({ sub: @hr.id, role: "hr_manager" })}" }
    @emp_headers = { "Authorization" => "Bearer #{AuthToken.encode({ sub: @emp.id, role: "employee" })}" }
  end

  test "employee can raise ticket and HR manager can reply, while employee cannot reply" do
    post "/api/v1/tickets",
         params: { category: "tax_deductions", subject: "Tax rate question", message: "Why is my tax 24%?" },
         headers: @emp_headers
    assert_response :created
    ticket_id = JSON.parse(response.body)["ticket"]["id"]

    post "/api/v1/tickets/#{ticket_id}/reply",
         params: { hr_reply: "Should fail" },
         headers: @emp_headers
    assert_response :forbidden

    post "/api/v1/tickets/#{ticket_id}/reply",
         params: { hr_reply: "Your federal + state withholding rate in US is 24%." },
         headers: @hr_headers
    assert_response :success
    body = JSON.parse(response.body)
    assert_equal "answered", body["ticket"]["status"]
    assert_includes body["ticket"]["hr_reply"], "24%"
  end
end
