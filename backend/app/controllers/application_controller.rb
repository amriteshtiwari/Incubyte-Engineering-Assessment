class ApplicationController < ActionController::API
  attr_reader :current_user

  private

  def authenticate_user!
    token = request.headers["Authorization"]&.delete_prefix("Bearer ")&.strip
    payload = AuthToken.decode(token)
    @current_user = Employee.includes(:country, :department, :salary).find_by(id: payload["sub"]) if payload

    render json: { error: "Unauthorized. Please log in." }, status: :unauthorized unless @current_user
  end

  def require_hr_manager!
    return if @current_user&.hr_manager?

    render json: { error: "Forbidden. HR Manager access required." }, status: :forbidden
  end
end
