class KnowledgeSync
  def self.sync_core_policies!
    entries = [
      {
        slug: "formula-total-compensation",
        category: "formula",
        title: "Total Compensation & Net Pay Formula",
        content: "Total Local Compensation = Base Salary + Performance Bonus + Regional Allowance. " \
                 "Performance Bonus = Base Salary * (Bonus Target % / 100). " \
                 "Estimated Tax = Total Local Compensation * Country Default Tax Rate. " \
                 "Net Local Pay = Total Local Compensation - Estimated Tax. " \
                 "USD Total Cost = Total Local Compensation * Country FX-to-USD rate.",
        metadata: { version: "1.0", components: %w[base bonus allowance tax usd_normalization] }
      },
      {
        slug: "formula-compa-ratio",
        category: "formula",
        title: "Compa-Ratio & Band Status Classification",
        content: "Compa-Ratio = Employee Base Salary / Compensation Band Midpoint for (Country, Job Level). " \
                 "A compa-ratio of 1.00 means the employee is paid at the market midpoint. " \
                 "Band Status is 'below_band' if Base < Band Min, 'above_band' if Base > Band Max, and 'in_band' otherwise.",
        metadata: { thresholds: { target_midpoint: 1.0, below: "< min", above: "> max" } }
      },
      {
        slug: "policy-salary-adjustments",
        category: "policy",
        title: "Salary Adjustment & Audit Policy",
        content: "Every salary change must record an immutable SalaryRevision with previous base, new base, percentage delta, " \
                 "business reason, actor (changed_by), and effective date. Standard merit raises range from 3% to 8%; " \
                 "promotions or market-equity corrections may exceed 10% with HR Manager approval.",
        metadata: { audit_required: true, merit_range_pct: [3, 8] }
      },
      {
        slug: "policy-job-levels",
        category: "policy",
        title: "ACME Job Leveling Framework (L1–L7)",
        content: "ACME uses 7 standardized levels globally: L1 (Associate / Entry, 5% bonus target), " \
                 "L2 (Mid-Level / Analyst, 8% bonus), L3 (Senior, 10% bonus), L4 (Staff / Lead, 12% bonus), " \
                 "L5 (Principal / Manager, 15% bonus), L6 (Director, 20% bonus), and L7 (VP / Executive, 25% bonus).",
        metadata: { levels: CompensationBand::JOB_LEVELS }
      }
    ]

    entries.each do |attrs|
      entry = KnowledgeEntry.find_or_initialize_by(slug: attrs[:slug])
      entry.assign_attributes(attrs)
      entry.save!
    end
  end

  def self.sync_country(country)
    slug = "country-rule-#{country.code.downcase}"
    entry = KnowledgeEntry.find_or_initialize_by(slug: slug)
    entry.assign_attributes(
      category: "country_rule",
      title: "#{country.name} (#{country.code}) Compensation & Tax Rules",
      content: "Employees in #{country.name} are paid in #{country.currency_code} (#{country.currency_symbol}). " \
               "The internal FX conversion rate to USD is #{country.fx_to_usd}. " \
               "The default estimated statutory tax rate is #{(country.default_tax_rate * 100).round(1)}%, " \
               "and the annual regional allowance is #{country.currency_symbol}#{(country.annual_allowance_cents / 100.0).round(0)}.",
      metadata: {
        country_code: country.code,
        currency_code: country.currency_code,
        fx_to_usd: country.fx_to_usd.to_f,
        default_tax_rate: country.default_tax_rate.to_f
      },
      source_type: "Country",
      source_id: country.id
    )
    entry.save!
  end

  def self.sync_band(band)
    country = band.country
    slug = "band-#{country.code.downcase}-#{band.job_level.downcase}"
    sym = country.currency_symbol
    entry = KnowledgeEntry.find_or_initialize_by(slug: slug)
    entry.assign_attributes(
      category: "band",
      title: "#{country.code} #{band.job_level} Compensation Band",
      content: "For #{band.job_level} in #{country.name} (#{country.currency_code}): " \
               "Min #{sym}#{(band.min_cents / 100.0).round(0)}, " \
               "Mid #{sym}#{(band.mid_cents / 100.0).round(0)}, " \
               "Max #{sym}#{(band.max_cents / 100.0).round(0)}. " \
               "Target performance bonus is #{band.bonus_target_pct}%.",
      metadata: {
        country_code: country.code,
        job_level: band.job_level,
        min_cents: band.min_cents,
        mid_cents: band.mid_cents,
        max_cents: band.max_cents,
        bonus_target_pct: band.bonus_target_pct.to_f
      },
      source_type: "CompensationBand",
      source_id: band.id
    )
    entry.save!
  end
end
