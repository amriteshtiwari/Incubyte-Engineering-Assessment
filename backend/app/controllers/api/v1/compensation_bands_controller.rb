module Api
  module V1
    class CompensationBandsController < ApplicationController
      before_action :authenticate_user!
      before_action :require_hr_manager!

      def index
        bands = CompensationBand.includes(:country).order("countries.code ASC, compensation_bands.job_level ASC")
        bands = bands.where(country_id: params[:country_id]) if params[:country_id].present?

        render json: {
          data: bands.map do |b|
            {
              id: b.id,
              country_id: b.country_id,
              country_code: b.country.code,
              country_name: b.country.name,
              currency_code: b.country.currency_code,
              currency_symbol: b.country.currency_symbol,
              job_level: b.job_level,
              min_cents: b.min_cents,
              mid_cents: b.mid_cents,
              max_cents: b.max_cents,
              bonus_target_pct: b.bonus_target_pct.to_f
            }
          end
        }
      end

      def update
        band = CompensationBand.find(params[:id])
        if band.update(band_params)
          render json: { band: band }
        else
          render json: { errors: band.errors.full_messages }, status: :unprocessable_entity
        end
      end

      private

      def band_params
        params.require(:compensation_band).permit(:min_cents, :mid_cents, :max_cents, :bonus_target_pct)
      end
    end
  end
end
