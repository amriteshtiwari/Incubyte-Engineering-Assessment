import { useEffect, useState } from "react";
import { api } from "../api/client";
import { bandBadgeClass, bandLabel, formatMoney, formatUsdCompact } from "../utils/format";
import { X, Calculator, CheckCircle2, History } from "lucide-react";

export default function EmployeeDrawer({ employeeId, onClose, onAdjusted }) {
  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [newBaseInput, setNewBaseInput] = useState("");
  const [reason, setReason] = useState("Annual Merit & Band Alignment");
  const [simulation, setSimulation] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  const loadDetail = () => {
    setLoading(true);
    api
      .getEmployee(employeeId)
      .then((res) => {
        setDetail(res);
        setNewBaseInput(String(Math.round(res.employee.salary.base_cents / 100)));
        setSimulation(null);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (employeeId) loadDetail();
  }, [employeeId]);

  if (!employeeId) return null;

  const handleSimulate = async () => {
    setError("");
    setSuccessMsg("");
    const cents = Math.round(Number(newBaseInput) * 100);
    if (!cents || cents <= 0) return setError("Enter a valid positive base salary.");
    try {
      const sim = await api.simulateAdjustment(employeeId, cents);
      setSimulation(sim);
    } catch (e) {
      setError(e.message);
    }
  };

  const handleApply = async () => {
    setError("");
    setSaving(true);
    const cents = Math.round(Number(newBaseInput) * 100);
    try {
      await api.adjustSalary(employeeId, {
        new_base_cents: cents,
        reason,
        changed_by: "Maya Lin (ACME-00001)",
      });
      setSuccessMsg("Salary updated and audit revision recorded.");
      loadDetail();
      onAdjusted?.();
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/40 backdrop-blur-xs">
      <div className="w-full max-w-xl bg-white h-full shadow-2xl overflow-y-auto flex flex-col">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between sticky top-0 bg-white z-10">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              {detail ? detail.employee.full_name : "Loading..."}
            </h2>
            {detail && (
              <p className="text-xs text-slate-500">
                {detail.employee.employee_code} • {detail.employee.job_title} ({detail.employee.job_level}) •{" "}
                {detail.employee.country.name}
              </p>
            )}
          </div>
          <button onClick={onClose} className="p-2 rounded-lg hover:bg-slate-100 text-slate-500">
            <X className="w-5 h-5" />
          </button>
        </div>

        {loading || !detail ? (
          <div className="p-8 text-slate-400">Loading compensation profile...</div>
        ) : (
          <div className="p-6 space-y-6">
            {/* Compensation Breakdown */}
            <div className="bg-slate-50 rounded-xl border border-slate-200 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Annual Compensation Breakdown ({detail.employee.country.currency_code})
                </span>
                <span
                  className={`px-2.5 py-0.5 text-xs font-medium rounded-full border ${bandBadgeClass(
                    detail.employee.salary.band_status
                  )}`}
                >
                  {bandLabel(detail.employee.salary.band_status)} ({detail.employee.salary.compa_ratio.toFixed(2)}x)
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 text-sm">
                <div className="bg-white p-3 rounded-lg border border-slate-200">
                  <div className="text-xs text-slate-500">Base Salary</div>
                  <div className="text-base font-bold text-slate-900">
                    {formatMoney(detail.employee.salary.base_cents, detail.employee.country.currency_symbol)}
                  </div>
                </div>
                <div className="bg-white p-3 rounded-lg border border-slate-200">
                  <div className="text-xs text-slate-500">
                    Target Bonus ({detail.employee.salary.bonus_target_pct}%)
                  </div>
                  <div className="text-base font-bold text-slate-900">
                    {formatMoney(detail.employee.salary.bonus_cents, detail.employee.country.currency_symbol)}
                  </div>
                </div>
                <div className="bg-white p-3 rounded-lg border border-slate-200">
                  <div className="text-xs text-slate-500">Regional Allowance</div>
                  <div className="text-base font-bold text-slate-900">
                    {formatMoney(detail.employee.salary.allowance_cents, detail.employee.country.currency_symbol)}
                  </div>
                </div>
                <div className="bg-white p-3 rounded-lg border border-slate-200">
                  <div className="text-xs text-slate-500">
                    Est. Net Pay (after {(detail.employee.country.default_tax_rate * 100).toFixed(0)}% tax)
                  </div>
                  <div className="text-base font-bold text-emerald-700">
                    {formatMoney(detail.employee.salary.net_local_cents, detail.employee.country.currency_symbol)}
                  </div>
                </div>
              </div>

              <div className="pt-2 border-t border-slate-200 flex items-center justify-between text-sm">
                <span className="text-slate-600">Normalized Total Cost (USD)</span>
                <span className="font-bold text-indigo-700">
                  {formatUsdCompact(detail.employee.salary.total_usd_cents)}
                </span>
              </div>

              {detail.band && (
                <div className="text-xs text-slate-500 pt-1">
                  Pay Band ({detail.employee.country.code} {detail.employee.job_level}):{" "}
                  <strong>{formatMoney(detail.band.min_cents, detail.employee.country.currency_symbol)}</strong> –{" "}
                  <strong>{formatMoney(detail.band.mid_cents, detail.employee.country.currency_symbol)}</strong> (mid) –{" "}
                  <strong>{formatMoney(detail.band.max_cents, detail.employee.country.currency_symbol)}</strong>
                </div>
              )}
            </div>

            {/* Salary Adjustment Simulator */}
            <div className="bg-white rounded-xl border border-indigo-200 p-4 space-y-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-indigo-900">
                <Calculator className="w-4 h-4 text-indigo-600" />
                Salary Adjustment & Simulation
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-600 mb-1">
                    New Base ({detail.employee.country.currency_code})
                  </label>
                  <input
                    type="number"
                    value={newBaseInput}
                    onChange={(e) => setNewBaseInput(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-600 mb-1">Business Reason</label>
                  <input
                    type="text"
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                  />
                </div>
              </div>

              <div className="flex gap-2">
                <button
                  onClick={handleSimulate}
                  className="px-3.5 py-2 text-xs font-semibold rounded-lg border border-indigo-200 text-indigo-700 hover:bg-indigo-50"
                >
                  Simulate Impact
                </button>
                <button
                  disabled={saving}
                  onClick={handleApply}
                  className="px-3.5 py-2 text-xs font-semibold rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-50"
                >
                  {saving ? "Applying..." : "Apply & Record Audit"}
                </button>
              </div>

              {error && <div className="text-xs text-red-600">{error}</div>}
              {successMsg && (
                <div className="text-xs text-emerald-700 flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" /> {successMsg}
                </div>
              )}

              {simulation && (
                <div className="bg-indigo-50/70 rounded-lg p-3 text-xs space-y-1 text-indigo-950">
                  <div>
                    Change: <strong>{simulation.change_pct > 0 ? `+${simulation.change_pct}%` : `${simulation.change_pct}%`}</strong>{" "}
                    (Annualized USD Impact: <strong>{formatUsdCompact(simulation.annual_usd_delta_cents)}</strong>)
                  </div>
                  <div>
                    New Compa-Ratio: <strong>{Number(simulation.new_compa_ratio).toFixed(2)}x</strong> (
                    {bandLabel(simulation.new_band_status)})
                  </div>
                </div>
              )}
            </div>

            {/* Revision History */}
            <div>
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-800 mb-2">
                <History className="w-4 h-4 text-slate-500" />
                Audit Revision History
              </div>
              {detail.revisions.length === 0 ? (
                <p className="text-xs text-slate-400">No revisions recorded yet.</p>
              ) : (
                <div className="space-y-2">
                  {detail.revisions.map((rev) => (
                    <div key={rev.id} className="text-xs bg-slate-50 border border-slate-200 rounded-lg p-3">
                      <div className="flex justify-between font-medium text-slate-800">
                        <span>
                          {formatMoney(rev.previous_base_cents, detail.employee.country.currency_symbol)} &rarr;{" "}
                          {formatMoney(rev.new_base_cents, detail.employee.country.currency_symbol)} (
                          {rev.change_pct > 0 ? `+${rev.change_pct}%` : `${rev.change_pct}%`})
                        </span>
                        <span className="text-slate-400">{rev.effective_from}</span>
                      </div>
                      <div className="text-slate-600 mt-1">{rev.reason}</div>
                      <div className="text-slate-400 mt-0.5">Approved by {rev.changed_by}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
