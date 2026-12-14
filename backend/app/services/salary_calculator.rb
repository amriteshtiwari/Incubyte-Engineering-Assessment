class SalaryCalculator
  # Computes full compensation breakdown from base salary, country rules, band, and optional spot bonus.
  def self.compute(base_cents:, country:, band:, bonus_target_pct: nil, spot_bonus_cents: 0)
    bonus_pct = (bonus_target_pct || band&.bonus_target_pct || 10.0).to_d
    bonus_cents = (base_cents.to_d * bonus_pct / 100.0).round.to_i
    spot_cents = spot_bonus_cents.to_i
    allowance_cents = country.annual_allowance_cents.to_i
    total_local_cents = base_cents.to_i + bonus_cents + spot_cents + allowance_cents

    estimated_tax_cents = (total_local_cents.to_d * country.default_tax_rate.to_d).round.to_i
    net_local_cents = total_local_cents - estimated_tax_cents
    total_usd_cents = (total_local_cents.to_d * country.fx_to_usd.to_d).round.to_i

    compa_ratio = band ? band.compa_ratio_for(base_cents) : 1.0.to_d
    band_status = band ? band.classify(base_cents) : "in_band"

    {
      base_cents: base_cents.to_i,
      bonus_target_pct: bonus_pct,
      bonus_cents: bonus_cents,
      spot_bonus_cents: spot_cents,
      allowance_cents: allowance_cents,
      total_local_cents: total_local_cents,
      estimated_tax_cents: estimated_tax_cents,
      net_local_cents: net_local_cents,
      total_usd_cents: total_usd_cents,
      compa_ratio: compa_ratio,
      band_status: band_status
    }
  end

  def self.simulate_adjustment(employee:, new_base_cents: nil, new_bonus_target_pct: nil, spot_bonus_cents: nil, new_job_level: nil)
    current = employee.salary
    target_level = new_job_level.presence || employee.job_level
    country = employee.country
    band = CompensationBand.find_by(country_id: country.id, job_level: target_level)

    target_base = new_base_cents.present? ? new_base_cents.to_i : current.base_cents
    target_bonus_pct = new_bonus_target_pct.present? ? new_bonus_target_pct.to_d : current.bonus_target_pct
    target_spot = spot_bonus_cents.nil? ? current.spot_bonus_cents : spot_bonus_cents.to_i

    projected = compute(
      base_cents: target_base,
      country: country,
      band: band,
      bonus_target_pct: target_bonus_pct,
      spot_bonus_cents: target_spot
    )

    change_pct = (((target_base.to_d - current.base_cents.to_d) / current.base_cents.to_d) * 100).round(2)
    annual_usd_delta_cents = projected[:total_usd_cents] - current.total_usd_cents

    {
      employee_id: employee.id,
      employee_code: employee.employee_code,
      previous_base_cents: current.base_cents,
      new_base_cents: target_base,
      previous_bonus_target_pct: current.bonus_target_pct.to_f,
      new_bonus_target_pct: target_bonus_pct.to_f,
      previous_job_level: employee.job_level,
      new_job_level: target_level,
      spot_bonus_cents: target_spot,
      change_pct: change_pct,
      previous_compa_ratio: current.compa_ratio,
      new_compa_ratio: projected[:compa_ratio],
      previous_band_status: current.band_status,
      new_band_status: projected[:band_status],
      annual_usd_delta_cents: annual_usd_delta_cents,
      projected: projected
    }
  end

  def self.apply_adjustment!(
    employee:,
    new_base_cents: nil,
    new_bonus_target_pct: nil,
    spot_bonus_cents: nil,
    new_job_level: nil,
    adjustment_type: "merit_increment",
    reason:,
    changed_by:,
    effective_from: Date.current
  )
    ActiveRecord::Base.transaction do
      salary = employee.salary
      previous_base_cents = salary.base_cents
      previous_bonus_pct = salary.bonus_target_pct

      if new_job_level.present? && new_job_level != employee.job_level
        employee.update!(job_level: new_job_level)
      end

      country = employee.country
      band = employee.compensation_band

      target_base = new_base_cents.present? ? new_base_cents.to_i : salary.base_cents
      target_bonus_pct = new_bonus_target_pct.present? ? new_bonus_target_pct.to_d : salary.bonus_target_pct
      target_spot = spot_bonus_cents.nil? ? salary.spot_bonus_cents : spot_bonus_cents.to_i

      computed = compute(
        base_cents: target_base,
        country: country,
        band: band,
        bonus_target_pct: target_bonus_pct,
        spot_bonus_cents: target_spot
      )

      change_pct = (((target_base.to_d - previous_base_cents.to_d) / previous_base_cents.to_d) * 100).round(2)

      salary.update!(
        base_cents: computed[:base_cents],
        bonus_target_pct: computed[:bonus_target_pct],
        spot_bonus_cents: computed[:spot_bonus_cents],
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
        new_base_cents: target_base,
        previous_bonus_pct: previous_bonus_pct,
        new_bonus_pct: target_bonus_pct,
        spot_bonus_cents: target_spot,
        adjustment_type: adjustment_type,
        change_pct: change_pct,
        reason: reason,
        changed_by: changed_by,
        effective_from: effective_from
      )

      { salary: salary, revision: revision }
    end
  end
end
