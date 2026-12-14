class Salary < ApplicationRecord
  BAND_STATUSES = %w[below_band in_band above_band].freeze

  belongs_to :employee

  validates :base_cents, numericality: { greater_than: 0 }
  validates :bonus_target_pct, numericality: { greater_than_or_equal_to: 0 }
  validates :band_status, inclusion: { in: BAND_STATUSES }
  validates :effective_from, presence: true
end
