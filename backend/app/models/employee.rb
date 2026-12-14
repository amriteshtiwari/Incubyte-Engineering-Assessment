class Employee < ApplicationRecord
  has_secure_password validations: false

  ROLES = %w[employee hr_manager].freeze
  STATUSES = %w[active on_leave terminated].freeze

  belongs_to :department
  belongs_to :country
  has_one :salary, dependent: :destroy
  has_many :salary_revisions, -> { order(created_at: :desc) }, dependent: :destroy
  has_many :tickets, dependent: :destroy

  validates :employee_code, presence: true, uniqueness: true
  validates :first_name, :last_name, :job_title, :hired_on, presence: true
  validates :email, presence: true, uniqueness: true
  validates :job_level, inclusion: { in: CompensationBand::JOB_LEVELS }
  validates :role, inclusion: { in: ROLES }
  validates :status, inclusion: { in: STATUSES }

  scope :search_term, ->(q) {
    return all if q.blank?

    term = "%#{sanitize_sql_like(q.strip)}%"
    where(
      "employees.employee_code ILIKE :t OR employees.first_name ILIKE :t OR employees.last_name ILIKE :t OR employees.email ILIKE :t OR employees.job_title ILIKE :t",
      t: term
    )
  }

  def full_name
    "#{first_name} #{last_name}"
  end

  def hr_manager?
    role == "hr_manager"
  end

  def compensation_band
    CompensationBand.find_by(country_id: country_id, job_level: job_level)
  end
end
