module Api
  module V1
    class AiController < ApplicationController
      before_action :authenticate_user!

      def ask
        question = params.require(:question)

        if @current_user.hr_manager?
          agent_type = params.fetch(:agent_type, "hr")
          employee_id = params[:employee_id] || @current_user.id
        else
          # Employees are strictly scoped to their own data and Employee AI Assistant
          agent_type = "employee"
          employee_id = @current_user.id
        end

        result = Ai::AgentService.ask(
          agent_type: agent_type,
          question: question,
          employee_id: employee_id
        )

        render json: result
      end
    end
  end
end
