class CreateCompensationSchema < ActiveRecord::Migration[8.1]
  def change
    create_table :countries do |t|
      t.string :code, null: false
      t.string :name, null: false
      t.string :currency_code, null: false
      t.string :currency_symbol, null: false
      t.decimal :fx_to_usd, precision: 12, scale: 6, null: false
      t.decimal :default_tax_rate, precision: 5, scale: 4, null: false
      t.bigint :annual_allowance_cents, default: 0, null: false
      t.timestamps
    end
    add_index :countries, :code, unique: true

    create_table :departments do |t|
      t.string :name, null: false
      t.string :code, null: false
      t.bigint :annual_budget_usd_cents, default: 0, null: false
      t.timestamps
    end
    add_index :departments, :name, unique: true
    add_index :departments, :code, unique: true

    create_table :compensation_bands do |t|
      t.references :country, null: false, foreign_key: true
      t.string :job_level, null: false
      t.bigint :min_cents, null: false
      t.bigint :mid_cents, null: false
      t.bigint :max_cents, null: false
      t.decimal :bonus_target_pct, precision: 5, scale: 2, null: false
      t.timestamps
    end
    add_index :compensation_bands, [:country_id, :job_level], unique: true

    create_table :employees do |t|
      t.string :employee_code, null: false
      t.string :first_name, null: false
      t.string :last_name, null: false
      t.string :email, null: false
      t.string :job_title, null: false
      t.string :job_level, null: false
      t.references :department, null: false, foreign_key: true
      t.references :country, null: false, foreign_key: true
      t.string :role, null: false, default: "employee"
      t.date :hired_on, null: false
      t.string :status, null: false, default: "active"
      t.timestamps
    end
    add_index :employees, :employee_code, unique: true
    add_index :employees, :email, unique: true
    add_index :employees, [:country_id, :department_id, :job_level], name: "idx_employees_country_dept_level"
    add_index :employees, :last_name
    add_index :employees, :status

    create_table :salaries do |t|
      t.references :employee, null: false, foreign_key: true, index: { unique: true }
      t.bigint :base_cents, null: false
      t.decimal :bonus_target_pct, precision: 5, scale: 2, null: false
      t.bigint :allowance_cents, null: false, default: 0
      t.bigint :total_local_cents, null: false
      t.bigint :estimated_tax_cents, null: false
      t.bigint :net_local_cents, null: false
      t.bigint :total_usd_cents, null: false
      t.decimal :compa_ratio, precision: 6, scale: 4, null: false
      t.string :band_status, null: false
      t.date :effective_from, null: false
      t.timestamps
    end
    add_index :salaries, :band_status
    add_index :salaries, :total_usd_cents
    add_index :salaries, :compa_ratio

    create_table :salary_revisions do |t|
      t.references :employee, null: false, foreign_key: true
      t.bigint :previous_base_cents, null: false
      t.bigint :new_base_cents, null: false
      t.decimal :change_pct, precision: 6, scale: 2, null: false
      t.string :reason, null: false
      t.string :changed_by, null: false
      t.date :effective_from, null: false
      t.timestamps
    end
    add_index :salary_revisions, [:employee_id, :created_at]

    create_table :knowledge_entries do |t|
      t.string :slug, null: false
      t.string :category, null: false
      t.string :title, null: false
      t.text :content, null: false
      t.jsonb :metadata, default: {}, null: false
      t.string :source_type
      t.bigint :source_id
      t.timestamps
    end
    add_index :knowledge_entries, :slug, unique: true
    add_index :knowledge_entries, :category
  end
end
