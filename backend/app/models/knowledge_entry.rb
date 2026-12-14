class KnowledgeEntry < ApplicationRecord
  CATEGORIES = %w[formula policy band country_rule analytics].freeze

  validates :slug, presence: true, uniqueness: true
  validates :category, presence: true, inclusion: { in: CATEGORIES }
  validates :title, :content, presence: true

  scope :search_relevant, ->(query) {
    return order(:category, :title) if query.blank?

    tokens = query.downcase.scan(/[a-z0-9_]+/).uniq - %w[what is the how are my in of for to and a an]
    return order(:category, :title).limit(8) if tokens.empty?

    conditions = tokens.map { "LOWER(title || ' ' || content) LIKE ?" }
    values = tokens.map { |t| "%#{sanitize_sql_like(t)}%" }
    where(conditions.join(" OR "), *values).limit(10)
  }
end
