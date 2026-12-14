require "test_helper"

class SalaryCalculatorTest < ActiveSupport::TestCase
  setup do
    @country = Country.create!(
      code: "DE",
      name: "Germany",
      currency_code: "EUR",
      currency_symbol: "€",
      fx_to_usd: 1.10,
      default_tax_rate: 0.30,
      annual_allowance_cents: 200_000
    )
    @dept = Department.create!(code: "ENG", name: "Engineering", annual_budget_usd_cents: 10_000_000)
    @band = CompensationBand.create!(
      country: @country,
      job_level: "L3",
      min_cents: 8_000_000,
      mid_cents: 10_000_000,
      max_cents: 12_000_000,
      bonus_target_pct: 10.0
    )
    @employee = Employee.create!(
      employee_code: "ACME-90001",
      first_name: "Elena",
      last_name: "Weber",
      email: "elena.test@acme.io",
      job_title: "Senior Engineer",
      job_level: "L3",
      department: @dept,
      country: @country,
      role: "employee",
      hired_on: Date.new(2024, 1, 15),
      status: "active"
    )
    computed = SalaryCalculator.compute(base_cents: 7_500_000, country: @country, band: @band)
    @salary = @employee.create_salary!(
      base_cents: computed[:base_cents],
      bonus_target_pct: computed[:bonus_target_pct],
      allowance_cents: computed[:allowance_cents],
      total_local_cents: computed[:total_local_cents],
      estimated_tax_cents: computed[:estimated_tax_cents],
      net_local_cents: computed[:net_local_cents],
      total_usd_cents: computed[:total_usd_cents],
      compa_ratio: computed[:compa_ratio],
      band_status: computed[:band_status],
      effective_from: Date.new(2024, 1, 15)
    )
  end

  test "computes bonus, allowance, tax, net, usd, compa_ratio, and band_status accurately" do
    # Base = 7,500,000; Bonus 10% = 750,000; Allowance = 200,000 -> Total = 8,450,000
    assert_equal 8_450_000, @salary.total_local_cents
    # Tax 30% = 2,535,000; Net = 5,915,000
    assert_equal 2_535_000, @salary.estimated_tax_cents
    assert_equal 5_915_000, @salary.net_local_cents
    # USD = 8,450,000 * 1.10 = 9,295,000
    assert_equal 9_295_000, @salary.total_usd_cents
    assert_equal 0.75, @salary.compa_ratio.to_f
    assert_equal "below_band", @salary.band_status
  end

  test "simulate_adjustment previews impact without mutating database" do
    sim = SalaryCalculator.simulate_adjustment(employee: @employee, new_base_cents: 10_000_000)

    assert_equal 7_500_000, sim[:previous_base_cents]
    assert_equal 10_000_000, sim[:new_base_cents]
    assert_equal 33.33, sim[:change_pct].to_f
    assert_equal "in_band", sim[:new_band_status]
    assert_equal 1.0, sim[:new_compa_ratio].to_f
    assert_equal 7_500_000, @employee.salary.reload.base_cents
  end

  test "apply_adjustment! updates salary and creates immutable SalaryRevision" do
    assert_difference -> { SalaryRevision.count }, 1 do
      SalaryCalculator.apply_adjustment!(
        employee: @employee,
        new_base_cents: 10_000_000,
        reason: "Band Alignment",
        changed_by: "Maya Lin (ACME-00001)"
      )
    end

    @salary.reload
    assert_equal 10_000_000, @salary.base_cents
    assert_equal "in_band", @salary.band_status
    assert_equal 1.0, @salary.compa_ratio.to_f

    rev = @employee.salary_revisions.first
    assert_equal 7_500_000, rev.previous_base_cents
    assert_equal 10_000_000, rev.new_base_cents
    assert_equal "Band Alignment", rev.reason
  end
end
