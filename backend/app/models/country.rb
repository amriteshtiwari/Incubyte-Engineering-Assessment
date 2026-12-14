class Country < ApplicationRecord
  has_many :compensation_bands, dependent: :destroy
  has_many :employees, dependent: :restrict_with_error

  validates :code, presence: true, uniqueness: true
  validates :name, :currency_code, :currency_symbol, presence: true
  validates :fx_to_usd, numericality: { greater_than: 0 }
  validates :default_tax_rate, numericality: { greater_than_or_equal_to: 0, less_than: 1 }

  after_save :sync_knowledge!

  private

  def sync_knowledge!
    KnowledgeSync.sync_country(self)
  end
end
