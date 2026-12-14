class Ticket < ApplicationRecord
  CATEGORIES = %w[salary_question tax_deductions bonus_incentive payslip_document general_hr].freeze
  STATUSES = %w[open answered].freeze

  belongs_to :employee

  validates :category, inclusion: { in: CATEGORIES }
  validates :subject, :message, presence: true
  validates :status, inclusion: { in: STATUSES }
end
