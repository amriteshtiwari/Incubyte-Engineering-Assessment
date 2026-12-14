module Api
  module V1
    class RevisionsController < ApplicationController
      before_action :authenticate_user!
      before_action :require_hr_manager!

      def index
        revisions = SalaryRevision.includes(employee: :country)
                                  .order(created_at: :desc)
                                  .limit(50)

        render json: {
          data: revisions.map do |r|
            {
              id: r.id,
              employee_id: r.employee_id,
              employee_code: r.employee.employee_code,
              employee_name: r.employee.full_name,
              currency_symbol: r.employee.country.currency_symbol,
              previous_base_cents: r.previous_base_cents,
              new_base_cents: r.new_base_cents,
              change_pct: r.change_pct.to_f,
              reason: r.reason,
              changed_by: r.changed_by,
              effective_from: r.effective_from,
              created_at: r.created_at
            }
          end
        }
      end
    end
  end
end
