module Api
  module V1
    class AnalyticsController < ApplicationController
      before_action :authenticate_user!
      before_action :require_hr_manager!

      def overview
        total_employees = Employee.count
        total_payroll_usd_cents = Salary.sum(:total_usd_cents)
        avg_usd_cents = total_employees.positive? ? (total_payroll_usd_cents / total_employees) : 0
        avg_compa_ratio = Salary.average(:compa_ratio)&.to_f&.round(4) || 0.0

        band_distribution = Salary.group(:band_status).count

        by_country = Employee.joins(:country, :salary)
                             .group("countries.code", "countries.name", "countries.currency_code")
                             .select(
                               "countries.code AS code",
                               "countries.name AS name",
                               "countries.currency_code AS currency_code",
                               "COUNT(employees.id) AS headcount",
                               "SUM(salaries.total_usd_cents) AS total_usd_cents",
                               "AVG(salaries.total_usd_cents) AS avg_usd_cents",
                               "AVG(salaries.compa_ratio) AS avg_compa_ratio"
                             )
                             .order("total_usd_cents DESC")
                             .map do |r|
          {
            code: r.code,
            name: r.name,
            currency_code: r.currency_code,
            headcount: r.headcount.to_i,
            total_usd_cents: r.total_usd_cents.to_i,
            avg_usd_cents: r.avg_usd_cents.to_i,
            avg_compa_ratio: r.avg_compa_ratio.to_f.round(3)
          }
        end

        by_department = Employee.joins(:department, :salary)
                                .group("departments.code", "departments.name", "departments.annual_budget_usd_cents")
                                .select(
                                  "departments.code AS code",
                                  "departments.name AS name",
                                  "departments.annual_budget_usd_cents AS budget_usd_cents",
                                  "COUNT(employees.id) AS headcount",
                                  "SUM(salaries.total_usd_cents) AS total_usd_cents",
                                  "AVG(salaries.total_usd_cents) AS avg_usd_cents"
                                )
                                .order("total_usd_cents DESC")
                                .map do |r|
          {
            code: r.code,
            name: r.name,
            budget_usd_cents: r.budget_usd_cents.to_i,
            headcount: r.headcount.to_i,
            total_usd_cents: r.total_usd_cents.to_i,
            avg_usd_cents: r.avg_usd_cents.to_i
          }
        end

        by_level = Employee.joins(:salary)
                           .group(:job_level)
                           .select(
                             "employees.job_level AS job_level",
                             "COUNT(employees.id) AS headcount",
                             "AVG(salaries.total_usd_cents) AS avg_usd_cents",
                             "AVG(salaries.compa_ratio) AS avg_compa_ratio"
                           )
                           .order("employees.job_level ASC")
                           .map do |r|
          {
            job_level: r.job_level,
            headcount: r.headcount.to_i,
            avg_usd_cents: r.avg_usd_cents.to_i,
            avg_compa_ratio: r.avg_compa_ratio.to_f.round(3)
          }
        end

        render json: {
          summary: {
            total_employees: total_employees,
            total_payroll_usd_cents: total_payroll_usd_cents,
            avg_usd_cents: avg_usd_cents,
            avg_compa_ratio: avg_compa_ratio,
            below_band_count: band_distribution["below_band"] || 0,
            in_band_count: band_distribution["in_band"] || 0,
            above_band_count: band_distribution["above_band"] || 0
          },
          by_country: by_country,
          by_department: by_department,
          by_level: by_level
        }
      end
    end
  end
end
