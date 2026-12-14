class CreateTickets < ActiveRecord::Migration[8.1]
  def change
    create_table :tickets do |t|
      t.references :employee, null: false, foreign_key: true
      t.string :category, null: false, default: "salary_question"
      t.string :subject, null: false
      t.text :message, null: false
      t.string :status, null: false, default: "open"
      t.text :hr_reply
      t.string :replied_by
      t.datetime :replied_at
      t.timestamps
    end
    add_index :tickets, :status
    add_index :tickets, [:employee_id, :created_at]
  end
end
