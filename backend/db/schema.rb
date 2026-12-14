# This file is auto-generated from the current state of the database. Instead
# of editing this file, please use the migrations feature of Active Record to
# incrementally modify your database, and then regenerate this schema definition.
#
# This file is the source Rails uses to define your schema when running `bin/rails
# db:schema:load`. When creating a new database, `bin/rails db:schema:load` tends to
# be faster and is potentially less error prone than running all of your
# migrations from scratch. Old migrations may fail to apply correctly if those
# migrations use external dependencies or application code.
#
# It's strongly recommended that you check this file into your version control system.

ActiveRecord::Schema[8.1].define(version: 2026_12_14_000003) do
  # These are extensions that must be enabled in order to support this database
  enable_extension "pg_catalog.plpgsql"

  create_table "compensation_bands", force: :cascade do |t|
    t.bigint "country_id", null: false
    t.string "job_level", null: false
    t.bigint "min_cents", null: false
    t.bigint "mid_cents", null: false
    t.bigint "max_cents", null: false
    t.decimal "bonus_target_pct", precision: 5, scale: 2, null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["country_id", "job_level"], name: "index_compensation_bands_on_country_id_and_job_level", unique: true
    t.index ["country_id"], name: "index_compensation_bands_on_country_id"
  end

  create_table "countries", force: :cascade do |t|
    t.string "code", null: false
    t.string "name", null: false
    t.string "currency_code", null: false
    t.string "currency_symbol", null: false
    t.decimal "fx_to_usd", precision: 12, scale: 6, null: false
    t.decimal "default_tax_rate", precision: 5, scale: 4, null: false
    t.bigint "annual_allowance_cents", default: 0, null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["code"], name: "index_countries_on_code", unique: true
  end

  create_table "departments", force: :cascade do |t|
    t.string "name", null: false
    t.string "code", null: false
    t.bigint "annual_budget_usd_cents", default: 0, null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["code"], name: "index_departments_on_code", unique: true
    t.index ["name"], name: "index_departments_on_name", unique: true
  end

  create_table "employees", force: :cascade do |t|
    t.string "employee_code", null: false
    t.string "first_name", null: false
    t.string "last_name", null: false
    t.string "email", null: false
    t.string "job_title", null: false
    t.string "job_level", null: false
    t.bigint "department_id", null: false
    t.bigint "country_id", null: false
    t.string "role", default: "employee", null: false
    t.date "hired_on", null: false
    t.string "status", default: "active", null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.string "password_digest"
    t.index ["country_id", "department_id", "job_level"], name: "idx_employees_country_dept_level"
    t.index ["country_id"], name: "index_employees_on_country_id"
    t.index ["department_id"], name: "index_employees_on_department_id"
    t.index ["email"], name: "index_employees_on_email", unique: true
    t.index ["employee_code"], name: "index_employees_on_employee_code", unique: true
    t.index ["last_name"], name: "index_employees_on_last_name"
    t.index ["status"], name: "index_employees_on_status"
  end

  create_table "knowledge_entries", force: :cascade do |t|
    t.string "slug", null: false
    t.string "category", null: false
    t.string "title", null: false
    t.text "content", null: false
    t.jsonb "metadata", default: {}, null: false
    t.string "source_type"
    t.bigint "source_id"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["category"], name: "index_knowledge_entries_on_category"
    t.index ["slug"], name: "index_knowledge_entries_on_slug", unique: true
  end

  create_table "salaries", force: :cascade do |t|
    t.bigint "employee_id", null: false
    t.bigint "base_cents", null: false
    t.decimal "bonus_target_pct", precision: 5, scale: 2, null: false
    t.bigint "allowance_cents", default: 0, null: false
    t.bigint "total_local_cents", null: false
    t.bigint "estimated_tax_cents", null: false
    t.bigint "net_local_cents", null: false
    t.bigint "total_usd_cents", null: false
    t.decimal "compa_ratio", precision: 6, scale: 4, null: false
    t.string "band_status", null: false
    t.date "effective_from", null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.bigint "spot_bonus_cents", default: 0, null: false
    t.index ["band_status"], name: "index_salaries_on_band_status"
    t.index ["compa_ratio"], name: "index_salaries_on_compa_ratio"
    t.index ["employee_id"], name: "index_salaries_on_employee_id", unique: true
    t.index ["total_usd_cents"], name: "index_salaries_on_total_usd_cents"
  end

  create_table "salary_revisions", force: :cascade do |t|
    t.bigint "employee_id", null: false
    t.bigint "previous_base_cents", null: false
    t.bigint "new_base_cents", null: false
    t.decimal "change_pct", precision: 6, scale: 2, null: false
    t.string "reason", null: false
    t.string "changed_by", null: false
    t.date "effective_from", null: false
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.string "adjustment_type", default: "merit_increment", null: false
    t.decimal "previous_bonus_pct", precision: 5, scale: 2
    t.decimal "new_bonus_pct", precision: 5, scale: 2
    t.bigint "spot_bonus_cents", default: 0, null: false
    t.index ["employee_id", "created_at"], name: "index_salary_revisions_on_employee_id_and_created_at"
    t.index ["employee_id"], name: "index_salary_revisions_on_employee_id"
  end

  create_table "tickets", force: :cascade do |t|
    t.bigint "employee_id", null: false
    t.string "category", default: "salary_question", null: false
    t.string "subject", null: false
    t.text "message", null: false
    t.string "status", default: "open", null: false
    t.text "hr_reply"
    t.string "replied_by"
    t.datetime "replied_at"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index ["employee_id", "created_at"], name: "index_tickets_on_employee_id_and_created_at"
    t.index ["employee_id"], name: "index_tickets_on_employee_id"
    t.index ["status"], name: "index_tickets_on_status"
  end

  add_foreign_key "compensation_bands", "countries"
  add_foreign_key "employees", "countries"
  add_foreign_key "employees", "departments"
  add_foreign_key "salaries", "employees"
  add_foreign_key "salary_revisions", "employees"
  add_foreign_key "tickets", "employees"
end
