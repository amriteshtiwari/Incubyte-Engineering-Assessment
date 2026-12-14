import { useState } from "react";
import { api, setAuthToken } from "../api/client";
import { Building2, Lock, Mail, ShieldCheck, User, ArrowRight } from "lucide-react";

const DEMO_ACCOUNTS = [
  {
    label: "HR Manager (Full Org Access)",
    name: "Maya Lin • VP People & Compensation (US)",
    email: "maya.lin@acme.io",
    password: "AcmeHR!2026",
    badge: "HR Admin",
    badgeClass: "bg-indigo-100 text-indigo-800",
  },
  {
    label: "Employee (Self-Service Only)",
    name: "Aarav Sharma • Senior Software Engineer (IN)",
    email: "aarav.sharma@acme.io",
    password: "AcmeEmp!2026",
    badge: "Employee",
    badgeClass: "bg-emerald-100 text-emerald-800",
  },
  {
    label: "Employee (Self-Service Only)",
    name: "Elena Weber • Staff Product Manager (DE)",
    email: "elena.weber@acme.io",
    password: "AcmeEmp!2026",
    badge: "Employee",
    badgeClass: "bg-emerald-100 text-emerald-800",
  },
];

export default function LoginView({ onAuthenticated }) {
  const [email, setEmail] = useState("maya.lin@acme.io");
  const [password, setPassword] = useState("AcmeHR!2026");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e?.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await api.login(email, password);
      setAuthToken(res.token);
      onAuthenticated(res.user);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const quickLogin = async (acc) => {
    setEmail(acc.email);
    setPassword(acc.password);
    setError("");
    setLoading(true);
    try {
      const res = await api.login(acc.email, acc.password);
      setAuthToken(res.token);
      onAuthenticated(res.user);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 flex items-center justify-center p-4">
      <div className="w-full max-w-4xl grid grid-cols-1 md:grid-cols-2 bg-white rounded-2xl shadow-2xl overflow-hidden">
        {/* Left: Login Form */}
        <div className="p-8 flex flex-col justify-center">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-slate-900">PayPulse <span className="text-indigo-600 font-semibold text-sm">by ACME</span></h1>
              <p className="text-xs text-slate-500">Global Compensation, Tax & People Platform</p>
            </div>
          </div>

          <h2 className="text-base font-semibold text-slate-800 mb-1">Sign in to your workspace</h2>
          <p className="text-xs text-slate-500 mb-5">
            Role-based access: HR Managers see org-wide controls; Employees see only their own pay.
          </p>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Work Email</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  placeholder="you@acme.io"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Password</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  placeholder="••••••••"
                />
              </div>
            </div>

            {error && (
              <div className="text-xs text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold shadow-xs transition disabled:opacity-50 inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              {loading ? "Signing in..." : "Sign In"}
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        </div>

        {/* Right: Demo Credentials */}
        <div className="bg-slate-50 p-8 border-t md:border-t-0 md:border-l border-slate-200 flex flex-col justify-center">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3">
            <ShieldCheck className="w-4 h-4 text-indigo-600" /> Quick Demo Credentials
          </div>
          <p className="text-xs text-slate-500 mb-4">
            Click any account below to sign in immediately and compare HR vs. Employee views:
          </p>

          <div className="space-y-3">
            {DEMO_ACCOUNTS.map((acc) => (
              <button
                key={acc.email}
                type="button"
                onClick={() => quickLogin(acc)}
                className="w-full text-left bg-white hover:border-indigo-400 border border-slate-200 rounded-xl p-3.5 transition shadow-2xs cursor-pointer group"
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-semibold text-slate-800 flex items-center gap-1.5">
                    <User className="w-3.5 h-3.5 text-slate-400 group-hover:text-indigo-600" />
                    {acc.label}
                  </span>
                  <span className={`px-2 py-0.5 text-[10px] font-bold rounded-full ${acc.badgeClass}`}>
                    {acc.badge}
                  </span>
                </div>
                <div className="text-xs text-slate-600">{acc.name}</div>
                <div className="text-[11px] font-mono text-slate-400 mt-1">
                  {acc.email} / {acc.password}
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
