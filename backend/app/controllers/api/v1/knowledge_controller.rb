module Api
  module V1
    class KnowledgeController < ApplicationController
      before_action :authenticate_user!

      def index
        entries = KnowledgeEntry.search_relevant(params[:q])
        entries = entries.where(category: params[:category]) if params[:category].present?

        render json: {
          data: entries.as_json(only: %i[id slug category title content metadata updated_at])
        }
      end
    end
  end
end
