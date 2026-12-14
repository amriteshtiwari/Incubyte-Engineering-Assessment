module Api
  module V1
    class AiController < ApplicationController
      def ask
        agent_type = params.fetch(:agent_type, "hr")
        question = params.require(:question)
        employee_id = params[:employee_id]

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
