Rails.application.routes.draw do
  get "up" => "rails/health#show", as: :rails_health_check

  namespace :api do
    namespace :v1 do
      get "health", to: "health#show"
      get "meta", to: "meta#index"
      post "auth/login", to: "auth#login"
      get "auth/me", to: "auth#me"

      resources :employees, only: %i[index show] do
        member do
          get :payslip
          post :simulate_adjustment
          post :adjust_salary
        end
      end

      resources :tickets, only: %i[index create] do
        member do
          post :reply
        end
      end

      resources :compensation_bands, only: %i[index update]
      resources :revisions, only: %i[index]
      resources :knowledge, only: %i[index]

      get "analytics/overview", to: "analytics#overview"
      post "ai/ask", to: "ai#ask"
    end
  end
end
