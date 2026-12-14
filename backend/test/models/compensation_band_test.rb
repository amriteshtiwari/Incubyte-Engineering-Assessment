require "test_helper"

class CompensationBandTest < ActiveSupport::TestCase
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
  end

  test "validates min <= mid <= max" do
    band = CompensationBand.new(
      country: @country,
      job_level: "L2",
      min_cents: 12_000_000,
      mid_cents: 10_000_000,
      max_cents: 14_000_000,
      bonus_target_pct: 8.0
    )
    assert_not band.valid?
    assert_includes band.errors[:base], "Band bounds must satisfy min <= mid <= max"
  end

  test "automatically syncs knowledge entry on save" do
    band = CompensationBand.create!(
      country: @country,
      job_level: "L4",
      min_cents: 15_000_000,
      mid_cents: 18_000_000,
      max_cents: 21_000_000,
      bonus_target_pct: 12.0
    )

    entry = KnowledgeEntry.find_by(slug: "band-us-l4")
    assert_not_nil entry
    assert_equal "band", entry.category
    assert_includes entry.content, "US"
    assert_equal band.id, entry.source_id
  end
end
