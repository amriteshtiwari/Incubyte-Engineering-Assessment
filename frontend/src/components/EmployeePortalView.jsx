import { useEffect, useState } from "react";
import { api } from "../api/client";
import { bandBadgeClass, bandLabel, formatMoney, formatUsdCompact } from "../utils/format";
import { ShieldCheck, Sparkles, History } from "lucide-react";

export default function EmployeePortalView({ employeeId, onOpenAi }) {
  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!employeeId) return;
    setLoading(true);
    api
      .getEmployee(employeeId)
      .then(setDetail)
      .finally(() => setLoading(false));
  }, [employeeId]);

  if (loading || !detail) return <div className="p-8 text-slate-400">Loading your compensation portal...</div>;

  const { employee: emp, band, revisions } = detail;
  const sym = emp.country.currency_symbol;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="bg-gradient-to-r from-indigo-600 to-blue-600 rounded-2xl p-6 text-white shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="text-xs uppercase tracking-wider text-indigo-100 font-semibold flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4" /> Employee Self-Service Portal
          </div>
          <h1 className="text-2xl font-bold mt-1">Welcome, {emp.full_name}</h1>
          <p className="text-sm text-indigo-100 mt-0.5">
            {emp.job_title} ({emp.job_level}) • {emp.department.name} • {emp.country.name}
          </p>
        </div>
        <button
          onClick={onOpenAi}
          className="px-4 py-2.5 rounded-xl bg-white text-indigo-700 font-semibold text-sm shadow-xs hover:bg-indigo-50 inline-flex items-center gap-2 self-start sm:self-center cursor-pointer"
        >
          <Sparkles className="w-4 h-4" /> Ask My Pay AI
        </button>
      </div>

      {/* Compensation Breakdown */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-5">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900">
            Your Annual Compensation Breakdown ({emp.country.currency_code})
          </h2>
          <span className={`px-3 py-1 text-xs font-semibold rounded-full border ${bandBadgeClass(emp.salary.band_status)}`}>
            {bandLabel(emp.salary.band_status)} • Compa-Ratio {emp.salary.compa_ratio.toFixed(2)}x
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
            <div className="text-xs text-slate-500">Base Salary</div>
            <div className="text-xl font-bold text-slate-900 mt-1">{formatMoney(emp.salary.base_cents, sym)}</div>
          </div>
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
            <div className="text-xs text-slate-500">Target Bonus ({emp.salary.bonus_target_pct}%)</div>
            <div className="text-xl font-bold text-slate-900 mt-1">{formatMoney(emp.salary.bonus_cents, sym)}</div>
          </div>
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
            <div className="text-xs text-slate-500">Spot Bonus & Allowance</div>
            <div className="text-xl font-bold text-slate-900 mt-1">
              {formatMoney((emp.salary.spot_bonus_cents || 0) + emp.salary.allowance_cents, sym)}
            </div>
          </div>
          <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200">
            <div className="text-xs text-emerald-700">
              Est. Net Pay (-{(emp.country.default_tax_rate * 100).toFixed(0)}% tax)
            </div>
            <div className="text-xl font-bold text-emerald-800 mt-1">
              {formatMoney(emp.salary.net_local_cents, sym)}
            </div>
          </div>
        </div>

        <div className="pt-3 border-t border-slate-100 flex flex-wrap justify-between gap-2 text-sm text-slate-600">
          <span>
            Gross Total: <strong>{formatMoney(emp.salary.total_local_cents, sym)}</strong> ({formatUsdCompact(emp.salary.total_usd_cents)} USD)
          </span>
          {band && (
            <span>
              Your {emp.country.code} {emp.job_level} Band:{" "}
              <strong>{formatMoney(band.min_cents, sym)}</strong> –{" "}
              <strong>{formatMoney(band.mid_cents, sym)}</strong> (mid) –{" "}
              <strong>{formatMoney(band.max_cents, sym)}</strong>
            </span>
          )}
        </div>
      </div>

      {/* Personal Revision History */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
        <div className="flex items-center gap-2 text-sm font-bold text-slate-900 mb-3">
          <History className="w-4 h-4 text-slate-500" /> Your Salary History
        </div>
        {revisions.length === 0 ? (
          <p className="text-xs text-slate-400">No salary revisions recorded yet.</p>
        ) : (
          <div className="space-y-2">
            {revisions.map((r) => (
              <div key={r.id} className="flex items-center justify-between text-sm bg-slate-50 rounded-lg px-4 py-3 border border-slate-200">
                <div>
                  <div className="font-medium text-slate-900">
                    {formatMoney(r.previous_base_cents, sym)} &rarr; {formatMoney(r.new_base_cents, sym)}{" "}
                    <span className="text-emerald-700 text-xs font-semibold">(+{r.change_pct}%)</span>
                  </div>
                  <div className="text-xs text-slate-500">{r.reason}</div>
                </div>
                <div className="text-xs text-slate-400">{r.effective_from}</div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
