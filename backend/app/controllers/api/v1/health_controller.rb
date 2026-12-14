module Api
  module V1
    class HealthController < ApplicationController
      def show
        render json: { status: "ok", employees_count: Employee.count, timestamp: Time.current }
      end
    end
  end
end
