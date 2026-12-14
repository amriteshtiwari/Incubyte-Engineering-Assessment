class SalaryRevision < ApplicationRecord
  belongs_to :employee

  validates :previous_base_cents, :new_base_cents, numericality: { greater_than: 0 }
  validates :reason, :changed_by, :effective_from, presence: true
end
