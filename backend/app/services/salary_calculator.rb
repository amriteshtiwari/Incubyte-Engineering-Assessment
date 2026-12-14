class SalaryCalculator
  # Computes full compensation breakdown from base salary, country rules, and band.
  def self.compute(base_cents:, country:, band:, bonus_target_pct: nil)
    bonus_pct = (bonus_target_pct || band&.bonus_target_pct || 10.0).to_d
    bonus_cents = (base_cents.to_d * bonus_pct / 100.0).round.to_i
    allowance_cents = country.annual_allowance_cents.to_i
    total_local_cents = base_cents.to_i + bonus_cents + allowance_cents

    estimated_tax_cents = (total_local_cents.to_d * country.default_tax_rate.to_d).round.to_i
    net_local_cents = total_local_cents - estimated_tax_cents
    total_usd_cents = (total_local_cents.to_d * country.fx_to_usd.to_d).round.to_i

    compa_ratio = band ? band.compa_ratio_for(base_cents) : 1.0.to_d
    band_status = band ? band.classify(base_cents) : "in_band"

    {
      base_cents: base_cents.to_i,
      bonus_target_pct: bonus_pct,
      bonus_cents: bonus_cents,
      allowance_cents: allowance_cents,
      total_local_cents: total_local_cents,
      estimated_tax_cents: estimated_tax_cents,
      net_local_cents: net_local_cents,
      total_usd_cents: total_usd_cents,
      compa_ratio: compa_ratio,
      band_status: band_status
    }
  end

  def self.simulate_adjustment(employee:, new_base_cents:)
    current = employee.salary
    band = employee.compensation_band
    country = employee.country

    projected = compute(
      base_cents: new_base_cents,
      country: country,
      band: band,
      bonus_target_pct: current.bonus_target_pct
    )

    change_pct = (((new_base_cents.to_d - current.base_cents.to_d) / current.base_cents.to_d) * 100).round(2)
    annual_usd_delta_cents = projected[:total_usd_cents] - current.total_usd_cents

    {
      employee_id: employee.id,
      employee_code: employee.employee_code,
      previous_base_cents: current.base_cents,
      new_base_cents: new_base_cents.to_i,
      change_pct: change_pct,
      previous_compa_ratio: current.compa_ratio,
      new_compa_ratio: projected[:compa_ratio],
      previous_band_status: current.band_status,
      new_band_status: projected[:band_status],
      annual_usd_delta_cents: annual_usd_delta_cents,
      projected: projected
    }
  end

  def self.apply_adjustment!(employee:, new_base_cents:, reason:, changed_by:, effective_from: Date.current)
    ActiveRecord::Base.transaction do
      salary = employee.salary
      previous_base_cents = salary.base_cents
      band = employee.compensation_band
      country = employee.country

      computed = compute(
        base_cents: new_base_cents,
        country: country,
        band: band,
        bonus_target_pct: salary.bonus_target_pct
      )

      change_pct = (((new_base_cents.to_d - previous_base_cents.to_d) / previous_base_cents.to_d) * 100).round(2)

      salary.update!(
        base_cents: computed[:base_cents],
        allowance_cents: computed[:allowance_cents],
        total_local_cents: computed[:total_local_cents],
        estimated_tax_cents: computed[:estimated_tax_cents],
        net_local_cents: computed[:net_local_cents],
        total_usd_cents: computed[:total_usd_cents],
        compa_ratio: computed[:compa_ratio],
        band_status: computed[:band_status],
        effective_from: effective_from
      )

      revision = employee.salary_revisions.create!(
        previous_base_cents: previous_base_cents,
        new_base_cents: new_base_cents.to_i,
        change_pct: change_pct,
        reason: reason,
        changed_by: changed_by,
        effective_from: effective_from
      )

      { salary: salary, revision: revision }
    end
  end
end
