module Api
  module V1
    class AuthController < ApplicationController
      def login
        email = params.require(:email).to_s.strip.downcase
        password = params.require(:password).to_s

        user = Employee.includes(:country, :department, :salary).find_by("LOWER(email) = ?", email)
        if user&.authenticate(password)
          token = AuthToken.encode({ sub: user.id, role: user.role })
          render json: {
            token: token,
            user: serialize_user(user)
          }
        else
          render json: { error: "Invalid email or password." }, status: :unauthorized
        end
      end

      def me
        authenticate_user!
        return if performed?

        render json: { user: serialize_user(@current_user) }
      end

      private

      def serialize_user(u)
        {
          id: u.id,
          employee_code: u.employee_code,
          full_name: u.full_name,
          email: u.email,
          job_title: u.job_title,
          job_level: u.job_level,
          role: u.role,
          country_code: u.country.code,
          department_name: u.department.name
        }
      end
    end
  end
end
