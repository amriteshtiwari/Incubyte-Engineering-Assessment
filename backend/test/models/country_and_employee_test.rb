require "test_helper"

class CountryAndEmployeeTest < ActiveSupport::TestCase
  setup do
    @country = Country.create!(
      code: "IN", name: "India", currency_code: "INR", currency_symbol: "₹",
      fx_to_usd: 0.012, default_tax_rate: 0.20, annual_allowance_cents: 1_200_000
    )
    @dept = Department.create!(code: "ENG", name: "Engineering", annual_budget_usd_cents: 50_000_000)
  end

  test "Country validates rates and syncs KnowledgeEntry on save" do
    entry = KnowledgeEntry.find_by(slug: "country-rule-in")
    assert_not_nil entry
    assert_equal "country_rule", entry.category
    assert_includes entry.content, "INR"

    bad = Country.new(code: "XX", name: "Bad", currency_code: "XXX", currency_symbol: "X", fx_to_usd: -1, default_tax_rate: 1.5)
    assert_not bad.valid?
  end

  test "Employee search_term and role helpers work" do
    emp = Employee.create!(
      employee_code: "ACME-55555", first_name: "Priya", last_name: "Nair",
      email: "priya.nair@acme.io", job_title: "Principal Engineer", job_level: "L5",
      department: @dept, country: @country, role: "employee",
      hired_on: Date.new(2023, 3, 1), status: "active"
    )
    assert_not emp.hr_manager?
    assert_equal 1, Employee.search_term("Priya").count
    assert_equal 1, Employee.search_term("ACME-55555").count
    assert_equal 0, Employee.search_term("NonExistent").count
  end

  test "Ticket validates required fields and enums" do
    emp = Employee.create!(
      employee_code: "ACME-55556", first_name: "Rohan", last_name: "Das",
      email: "rohan.das@acme.io", job_title: "Analyst", job_level: "L2",
      department: @dept, country: @country, role: "employee",
      hired_on: Date.new(2024, 1, 1), status: "active"
    )
    t = Ticket.new(employee: emp, category: "invalid_cat", subject: "", message: "")
    assert_not t.valid?
    assert_includes t.errors[:category], "is not included in the list"
  end
end
