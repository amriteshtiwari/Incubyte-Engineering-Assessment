module Api
  module V1
    class EmployeesController < ApplicationController
      before_action :authenticate_user!
      before_action :require_hr_manager!, only: %i[index simulate_adjustment adjust_salary]
      before_action :set_employee, only: %i[show payslip simulate_adjustment adjust_salary]
      before_action :authorize_self_or_hr!, only: %i[show payslip]

      def index
        scope = Employee.includes(:country, :department, :salary).joins(:salary)

        scope = scope.search_term(params[:q]) if params[:q].present?
        scope = scope.where(country_id: params[:country_id]) if params[:country_id].present?
        scope = scope.where(department_id: params[:department_id]) if params[:department_id].present?
        scope = scope.where(job_level: params[:job_level]) if params[:job_level].present?
        scope = scope.where(salaries: { band_status: params[:band_status] }) if params[:band_status].present?

        sort_col = case params[:sort_by]
                   when "total_usd" then "salaries.total_usd_cents"
                   when "compa_ratio" then "salaries.compa_ratio"
                   when "name" then "employees.last_name"
                   when "level" then "employees.job_level"
                   else "employees.employee_code"
                   end
        sort_dir = params[:sort_dir] == "desc" ? "DESC" : "ASC"

        page = [params.fetch(:page, 1).to_i, 1].max
        per_page = [[params.fetch(:per_page, 25).to_i, 1].max, 100].min

        total_count = scope.count
        records = scope.order(Arel.sql("#{sort_col} #{sort_dir}"))
                       .offset((page - 1) * per_page)
                       .limit(per_page)

        render json: {
          data: records.map { |e| serialize_summary(e) },
          meta: {
            page: page,
            per_page: per_page,
            total_count: total_count,
            total_pages: (total_count.to_f / per_page).ceil
          }
        }
      end

      def show
        band = @employee.compensation_band
        render json: {
          employee: serialize_summary(@employee),
          band: band&.as_json(only: %i[id job_level min_cents mid_cents max_cents bonus_target_pct]),
          revisions: @employee.salary_revisions.limit(20).as_json(
            only: %i[id previous_base_cents new_base_cents previous_bonus_pct new_bonus_pct spot_bonus_cents adjustment_type change_pct reason changed_by effective_from created_at]
          )
        }
      end

      def payslip
        month_param = params[:month].presence || Date.current.strftime("%Y-%m")
        begin
          period_date = Date.strptime(month_param, "%Y-%m")
        rescue ArgumentError
          return render json: { error: "Invalid month format. Expected YYYY-MM." }, status: :unprocessable_entity
        end

        period_end = period_date.end_of_month
        if period_end < @employee.hired_on.beginning_of_month
          return render json: { error: "No payslip available prior to hire date (#{@employee.hired_on})." }, status: :unprocessable_entity
        end

        sal = @employee.salary
        c = @employee.country

        # Resolve base salary effective in that historical month using revision history
        later_revision = @employee.salary_revisions
                                  .where("effective_from > ?", period_end)
                                  .reorder(effective_from: :asc, created_at: :asc)
                                  .first
        effective_base_cents = later_revision ? later_revision.previous_base_cents : sal.base_cents
        effective_bonus_pct = (later_revision&.previous_bonus_pct || sal.bonus_target_pct).to_d
        effective_spot_cents = later_revision ? 0 : sal.spot_bonus_cents

        computed = SalaryCalculator.compute(
          base_cents: effective_base_cents,
          country: c,
          band: @employee.compensation_band,
          bonus_target_pct: effective_bonus_pct,
          spot_bonus_cents: effective_spot_cents
        )

        tax_rate = c.default_tax_rate.to_f
        income_tax_pct = (tax_rate * 0.78).round(4)
        social_security_pct = (tax_rate * 0.22).round(4)

        render json: {
          payslip: {
            month: period_date.strftime("%Y-%m"),
            period: period_date.strftime("%B %Y"),
            generated_at: Time.current,
            employee_code: @employee.employee_code,
            full_name: @employee.full_name,
            email: @employee.email,
            job_title: @employee.job_title,
            job_level: @employee.job_level,
            department: @employee.department.name,
            country: c.name,
            currency_code: c.currency_code,
            currency_symbol: c.currency_symbol,
            monthly: {
              base_cents: (computed[:base_cents] / 12.0).round,
              bonus_accrual_cents: (computed[:bonus_cents] / 12.0).round,
              allowance_cents: (computed[:allowance_cents] / 12.0).round,
              spot_bonus_cents: (computed[:spot_bonus_cents] / 12.0).round,
              gross_cents: (computed[:total_local_cents] / 12.0).round,
              income_tax_cents: ((computed[:total_local_cents] / 12.0) * income_tax_pct).round,
              social_security_cents: ((computed[:total_local_cents] / 12.0) * social_security_pct).round,
              total_tax_cents: (computed[:estimated_tax_cents] / 12.0).round,
              net_pay_cents: (computed[:net_local_cents] / 12.0).round
            },
            annual: {
              base_cents: computed[:base_cents],
              bonus_cents: computed[:bonus_cents],
              allowance_cents: computed[:allowance_cents],
              spot_bonus_cents: computed[:spot_bonus_cents],
              gross_cents: computed[:total_local_cents],
              total_tax_cents: computed[:estimated_tax_cents],
              net_pay_cents: computed[:net_local_cents],
              effective_tax_rate_pct: (tax_rate * 100).round(1)
            }
          }
        }
      end

      def simulate_adjustment
        target_base = resolve_target_base_cents
        return render json: { error: "Base salary must be positive" }, status: :unprocessable_entity if target_base <= 0

        simulation = SalaryCalculator.simulate_adjustment(
          employee: @employee,
          new_base_cents: target_base,
          new_bonus_target_pct: params[:new_bonus_target_pct],
          spot_bonus_cents: params[:spot_bonus_cents],
          new_job_level: params[:new_job_level]
        )
        render json: simulation
      end

      def adjust_salary
        target_base = resolve_target_base_cents
        reason = params.require(:reason)
        changed_by = "#{@current_user.full_name} (#{@current_user.employee_code})"
        effective_from = params[:effective_from].present? ? Date.parse(params[:effective_from]) : Date.current
        adjustment_type = params.fetch(:adjustment_type, "merit_increment")

        return render json: { error: "Base salary must be positive" }, status: :unprocessable_entity if target_base <= 0

        result = SalaryCalculator.apply_adjustment!(
          employee: @employee,
          new_base_cents: target_base,
          new_bonus_target_pct: params[:new_bonus_target_pct],
          spot_bonus_cents: params[:spot_bonus_cents],
          new_job_level: params[:new_job_level],
          adjustment_type: adjustment_type,
          reason: reason,
          changed_by: changed_by,
          effective_from: effective_from
        )

        render json: {
          employee: serialize_summary(@employee.reload),
          revision: result[:revision].as_json(
            only: %i[id previous_base_cents new_base_cents previous_bonus_pct new_bonus_pct spot_bonus_cents adjustment_type change_pct reason changed_by effective_from created_at]
          )
        }
      end

      private

      def set_employee
        @employee = Employee.includes(:country, :department, :salary).find(params[:id])
      end

      def authorize_self_or_hr!
        return if @current_user.hr_manager? || @current_user.id == @employee.id

        render json: { error: "Forbidden. You can only view your own compensation." }, status: :forbidden
      end

      def resolve_target_base_cents
        if params[:increment_pct].present?
          pct = params[:increment_pct].to_f
          (@employee.salary.base_cents * (1.0 + pct / 100.0)).round(-2)
        elsif params[:new_base_cents].present?
          params[:new_base_cents].to_i
        else
          @employee.salary.base_cents
        end
      end

      def serialize_summary(emp)
        sal = emp.salary
        c = emp.country
        bonus_cents = (sal.base_cents.to_d * sal.bonus_target_pct.to_d / 100.0).round.to_i
        {
          id: emp.id,
          employee_code: emp.employee_code,
          first_name: emp.first_name,
          last_name: emp.last_name,
          full_name: emp.full_name,
          email: emp.email,
          job_title: emp.job_title,
          job_level: emp.job_level,
          role: emp.role,
          status: emp.status,
          hired_on: emp.hired_on,
          department: { id: emp.department.id, code: emp.department.code, name: emp.department.name },
          country: {
            id: c.id,
            code: c.code,
            name: c.name,
            currency_code: c.currency_code,
            currency_symbol: c.currency_symbol,
            fx_to_usd: c.fx_to_usd.to_f,
            default_tax_rate: c.default_tax_rate.to_f
          },
          salary: {
            base_cents: sal.base_cents,
            bonus_target_pct: sal.bonus_target_pct.to_f,
            bonus_cents: bonus_cents,
            spot_bonus_cents: sal.spot_bonus_cents,
            allowance_cents: sal.allowance_cents,
            total_local_cents: sal.total_local_cents,
            estimated_tax_cents: sal.estimated_tax_cents,
            net_local_cents: sal.net_local_cents,
            total_usd_cents: sal.total_usd_cents,
            compa_ratio: sal.compa_ratio.to_f,
            band_status: sal.band_status,
            effective_from: sal.effective_from
          }
        }
      end
    end
  end
end
