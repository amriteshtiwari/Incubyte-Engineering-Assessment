module Api
  module V1
    class MetaController < ApplicationController
      def index
        personas = Employee.includes(:country, :department, :salary)
                           .where(employee_code: %w[ACME-00001 ACME-00002 ACME-00003])
                           .order(:employee_code)
                           .map do |e|
          {
            id: e.id,
            employee_code: e.employee_code,
            full_name: e.full_name,
            job_title: e.job_title,
            job_level: e.job_level,
            role: e.role,
            country_code: e.country.code,
            department_name: e.department.name
          }
        end

        render json: {
          countries: Country.order(:name).as_json(only: %i[id code name currency_code currency_symbol fx_to_usd default_tax_rate annual_allowance_cents]),
          departments: Department.order(:name).as_json(only: %i[id code name annual_budget_usd_cents]),
          job_levels: CompensationBand::JOB_LEVELS,
          personas: personas
        }
      end
    end
  end
end
