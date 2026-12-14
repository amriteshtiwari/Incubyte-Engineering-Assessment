class CompensationBand < ApplicationRecord
  JOB_LEVELS = %w[L1 L2 L3 L4 L5 L6 L7].freeze

  belongs_to :country

  validates :job_level, presence: true, inclusion: { in: JOB_LEVELS }, uniqueness: { scope: :country_id }
  validates :min_cents, :mid_cents, :max_cents, numericality: { greater_than: 0 }
  validates :bonus_target_pct, numericality: { greater_than_or_equal_to: 0, less_than_or_equal_to: 100 }
  validate :ordered_band_bounds

  after_save :sync_knowledge!

  def classify(base_cents)
    if base_cents < min_cents
      "below_band"
    elsif base_cents > max_cents
      "above_band"
    else
      "in_band"
    end
  end

  def compa_ratio_for(base_cents)
    return 1.0.to_d if mid_cents.zero?

    (base_cents.to_d / mid_cents.to_d).round(4)
  end

  private

  def ordered_band_bounds
    return unless min_cents && mid_cents && max_cents

    if min_cents > mid_cents || mid_cents > max_cents
      errors.add(:base, "Band bounds must satisfy min <= mid <= max")
    end
  end

  def sync_knowledge!
    KnowledgeSync.sync_band(self)
  end
end
