module Api
  module V1
    class TicketsController < ApplicationController
      before_action :authenticate_user!

      def index
        scope = if @current_user.hr_manager?
                  Ticket.includes(employee: %i[country department]).order(created_at: :desc)
                else
                  @current_user.tickets.includes(employee: %i[country department]).order(created_at: :desc)
                end

        scope = scope.where(status: params[:status]) if params[:status].present?

        render json: {
          data: scope.limit(100).map { |t| serialize_ticket(t) }
        }
      end

      def create
        ticket = @current_user.tickets.build(
          category: params.fetch(:category, "salary_question"),
          subject: params.require(:subject),
          message: params.require(:message),
          status: "open"
        )

        if ticket.save
          render json: { ticket: serialize_ticket(ticket) }, status: :created
        else
          render json: { errors: ticket.errors.full_messages }, status: :unprocessable_entity
        end
      end

      def reply
        require_hr_manager!
        return if performed?

        ticket = Ticket.find(params[:id])
        ticket.update!(
          hr_reply: params.require(:hr_reply),
          replied_by: "#{@current_user.full_name} (#{@current_user.employee_code})",
          replied_at: Time.current,
          status: "answered"
        )

        render json: { ticket: serialize_ticket(ticket) }
      end

      private

      def serialize_ticket(t)
        {
          id: t.id,
          employee_id: t.employee_id,
          employee_code: t.employee.employee_code,
          employee_name: t.employee.full_name,
          department_name: t.employee.department.name,
          country_code: t.employee.country.code,
          category: t.category,
          subject: t.subject,
          message: t.message,
          status: t.status,
          hr_reply: t.hr_reply,
          replied_by: t.replied_by,
          replied_at: t.replied_at,
          created_at: t.created_at
        }
      end
    end
  end
end
