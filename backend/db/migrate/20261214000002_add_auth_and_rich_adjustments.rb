class AddAuthAndRichAdjustments < ActiveRecord::Migration[8.1]
  def change
    add_column :employees, :password_digest, :string

    add_column :salaries, :spot_bonus_cents, :bigint, default: 0, null: false

    add_column :salary_revisions, :adjustment_type, :string, default: "merit_increment", null: false
    add_column :salary_revisions, :previous_bonus_pct, :decimal, precision: 5, scale: 2
    add_column :salary_revisions, :new_bonus_pct, :decimal, precision: 5, scale: 2
    add_column :salary_revisions, :spot_bonus_cents, :bigint, default: 0, null: false
  end
end
