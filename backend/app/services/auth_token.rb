require "openssl"
require "base64"
require "json"

class AuthToken
  SECRET = Rails.application.secret_key_base

  def self.encode(payload, exp: 24.hours.from_now.to_i)
    data = payload.merge(exp: exp).to_json
    encoded = Base64.urlsafe_encode64(data, padding: false)
    sig = sign(encoded)
    "#{encoded}.#{sig}"
  end

  def self.decode(token)
    return nil if token.blank?

    encoded, sig = token.to_s.split(".", 2)
    return nil if encoded.blank? || sig.blank?
    return nil unless ActiveSupport::SecurityUtils.secure_compare(sign(encoded), sig)

    payload = JSON.parse(Base64.urlsafe_decode64(encoded))
    return nil if payload["exp"].to_i < Time.current.to_i

    payload
  rescue StandardError
    nil
  end

  def self.sign(data)
    OpenSSL::HMAC.hexdigest("SHA256", SECRET, data)
  end
end
