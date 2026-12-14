import { useEffect, useState } from "react";
import { api } from "../api/client";
import { bandBadgeClass, bandLabel, formatMoney, formatUsdCompact } from "../utils/format";
import { X, Calculator, CheckCircle2, History, TrendingUp, Award, ArrowUpRight } from "lucide-react";

const ADJUSTMENT_TYPES = [
  { value: "merit_increment", label: "Merit Increment" },
  { value: "promotion", label: "Promotion / Level Up" },
  { value: "band_alignment", label: "Market / Band Alignment" },
  { value: "bonus_revision", label: "Bonus Target Revision" },
  { value: "spot_bonus", label: "Spot Bonus Award" },
];

const LEVELS = ["L1", "L2", "L3", "L4", "L5", "L6", "L7"];

export default function EmployeeDrawer({ employeeId, onClose, onAdjusted }) {
  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(true);

  // Rich adjustment controls
  const [mode, setMode] = useState("percent"); // "percent" | "amount"
  const [incrementPct, setIncrementPct] = useState("5");
  const [newBaseInput, setNewBaseInput] = useState("");
  const [bonusPctInput, setBonusPctInput] = useState("");
  const [spotBonusInput, setSpotBonusInput] = useState("0");
  const [jobLevelInput, setJobLevelInput] = useState("L3");
  const [adjustmentType, setAdjustmentType] = useState("merit_increment");
  const [effectiveFrom, setEffectiveFrom] = useState(new Date().toISOString().slice(0, 10));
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
        const base = Math.round(res.employee.salary.base_cents / 100);
        setNewBaseInput(String(base));
        setBonusPctInput(String(res.employee.salary.bonus_target_pct));
        setSpotBonusInput(String(Math.round((res.employee.salary.spot_bonus_cents || 0) / 100)));
        setJobLevelInput(res.employee.job_level);
        setSimulation(null);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (employeeId) loadDetail();
  }, [employeeId]);

  if (!employeeId) return null;

  const buildPayload = () => {
    const payload = {
      new_bonus_target_pct: Number(bonusPctInput),
      spot_bonus_cents: Math.round(Number(spotBonusInput || 0) * 100),
      new_job_level: jobLevelInput,
      adjustment_type: adjustmentType,
      effective_from: effectiveFrom,
      reason,
    };
    if (mode === "percent") {
      payload.increment_pct = Number(incrementPct || 0);
    } else {
      payload.new_base_cents = Math.round(Number(newBaseInput) * 100);
    }
    return payload;
  };

  const handleSimulate = async () => {
    setError("");
    setSuccessMsg("");
    try {
      const sim = await api.simulateAdjustment(employeeId, buildPayload());
      setSimulation(sim);
    } catch (e) {
      setError(e.message);
    }
  };

  const handleApply = async () => {
    setError("");
    setSaving(true);
    try {
      await api.adjustSalary(employeeId, buildPayload());
      setSuccessMsg("Compensation updated and immutable audit revision recorded.");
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
      <div className="w-full max-w-2xl bg-white h-full shadow-2xl overflow-y-auto flex flex-col">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between sticky top-0 bg-white z-10">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              {detail ? detail.employee.full_name : "Loading..."}
            </h2>
            {detail && (
              <p className="text-xs text-slate-500">
                {detail.employee.employee_code} • {detail.employee.job_title} ({detail.employee.job_level}) •{" "}
                {detail.employee.department.name} • {detail.employee.country.name}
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
            {/* Current Compensation Breakdown */}
            <div className="bg-slate-50 rounded-xl border border-slate-200 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Current Annual Compensation ({detail.employee.country.currency_code})
                </span>
                <span
                  className={`px-2.5 py-0.5 text-xs font-medium rounded-full border ${bandBadgeClass(
                    detail.employee.salary.band_status
                  )}`}
                >
                  {bandLabel(detail.employee.salary.band_status)} ({detail.employee.salary.compa_ratio.toFixed(2)}x)
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
                <div className="bg-white p-3 rounded-lg border border-slate-200">
                  <div className="text-xs text-slate-500">Base Salary</div>
                  <div className="text-base font-bold text-slate-900">
                    {formatMoney(detail.employee.salary.base_cents, detail.employee.country.currency_symbol)}
                  </div>
                </div>
                <div className="bg-white p-3 rounded-lg border border-slate-200">
                  <div className="text-xs text-slate-500">
                    Bonus ({detail.employee.salary.bonus_target_pct}%)
                  </div>
                  <div className="text-base font-bold text-slate-900">
                    {formatMoney(detail.employee.salary.bonus_cents, detail.employee.country.currency_symbol)}
                  </div>
                </div>
                <div className="bg-white p-3 rounded-lg border border-slate-200">
                  <div className="text-xs text-slate-500">Spot / Allowance</div>
                  <div className="text-base font-bold text-slate-900">
                    {formatMoney(
                      (detail.employee.salary.spot_bonus_cents || 0) + detail.employee.salary.allowance_cents,
                      detail.employee.country.currency_symbol
                    )}
                  </div>
                </div>
                <div className="bg-white p-3 rounded-lg border border-slate-200">
                  <div className="text-xs text-slate-500">Est. Net Pay</div>
                  <div className="text-base font-bold text-emerald-700">
                    {formatMoney(detail.employee.salary.net_local_cents, detail.employee.country.currency_symbol)}
                  </div>
                </div>
              </div>

              <div className="pt-2 border-t border-slate-200 flex items-center justify-between text-xs text-slate-600">
                <span>
                  Pay Band ({detail.employee.country.code} {detail.employee.job_level}):{" "}
                  {detail.band
                    ? `${formatMoney(detail.band.min_cents, detail.employee.country.currency_symbol)} – ${formatMoney(
                        detail.band.mid_cents,
                        detail.employee.country.currency_symbol
                      )} – ${formatMoney(detail.band.max_cents, detail.employee.country.currency_symbol)}`
                    : "N/A"}
                </span>
                <span className="font-bold text-indigo-700 text-sm">
                  {formatUsdCompact(detail.employee.salary.total_usd_cents)} USD
                </span>
              </div>
            </div>

            {/* Rich Salary, Bonus & Promotion Editor */}
            <div className="bg-white rounded-xl border border-indigo-200 p-5 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm font-bold text-indigo-950">
                  <Calculator className="w-4 h-4 text-indigo-600" />
                  Compensation Revision, Increment & Bonus Editor
                </div>
                <div className="inline-flex rounded-lg border border-slate-200 p-0.5 bg-slate-50 text-xs">
                  <button
                    type="button"
                    onClick={() => setMode("percent")}
                    className={`px-2.5 py-1 rounded-md font-medium cursor-pointer ${
                      mode === "percent" ? "bg-indigo-600 text-white" : "text-slate-600"
                    }`}
                  >
                    Increment %
                  </button>
                  <button
                    type="button"
                    onClick={() => setMode("amount")}
                    className={`px-2.5 py-1 rounded-md font-medium cursor-pointer ${
                      mode === "amount" ? "bg-indigo-600 text-white" : "text-slate-600"
                    }`}
                  >
                    Direct Base
                  </button>
                </div>
              </div>

              {/* Quick Increment Pills */}
              {mode === "percent" ? (
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1.5">
                    Base Salary Increment (%)
                  </label>
                  <div className="flex flex-wrap items-center gap-2">
                    {[0, 3, 5, 8, 10, 15].map((pct) => (
                      <button
                        key={pct}
                        type="button"
                        onClick={() => setIncrementPct(String(pct))}
                        className={`px-3 py-1.5 text-xs font-semibold rounded-lg border cursor-pointer ${
                          Number(incrementPct) === pct
                            ? "bg-indigo-50 border-indigo-500 text-indigo-700"
                            : "border-slate-200 text-slate-600 hover:bg-slate-50"
                        }`}
                      >
                        {pct === 0 ? "0% (No Base Change)" : `+${pct}%`}
                      </button>
                    ))}
                    <input
                      type="number"
                      step="0.5"
                      value={incrementPct}
                      onChange={(e) => setIncrementPct(e.target.value)}
                      className="w-24 px-2.5 py-1.5 text-sm border border-slate-200 rounded-lg"
                      placeholder="Custom %"
                    />
                  </div>
                </div>
              ) : (
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    New Base Salary ({detail.employee.country.currency_code})
                  </label>
                  <input
                    type="number"
                    value={newBaseInput}
                    onChange={(e) => setNewBaseInput(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                  />
                </div>
              )}

              {/* Bonus, Spot Bonus, Level Promotion */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1 flex items-center gap-1">
                    <TrendingUp className="w-3 h-3 text-indigo-500" /> Bonus Target (%)
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    value={bonusPctInput}
                    onChange={(e) => setBonusPctInput(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1 flex items-center gap-1">
                    <Award className="w-3 h-3 text-amber-500" /> Spot Bonus ({detail.employee.country.currency_code})
                  </label>
                  <input
                    type="number"
                    value={spotBonusInput}
                    onChange={(e) => setSpotBonusInput(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1 flex items-center gap-1">
                    <ArrowUpRight className="w-3 h-3 text-emerald-600" /> Job Level (Promotion)
                  </label>
                  <select
                    value={jobLevelInput}
                    onChange={(e) => setJobLevelInput(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
                  >
                    {LEVELS.map((lvl) => (
                      <option key={lvl} value={lvl}>
                        {lvl}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Type, Effective Date, Reason */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Revision Type</label>
                  <select
                    value={adjustmentType}
                    onChange={(e) => setAdjustmentType(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
                  >
                    {ADJUSTMENT_TYPES.map((t) => (
                      <option key={t.value} value={t.value}>
                        {t.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Effective Date</label>
                  <input
                    type="date"
                    value={effectiveFrom}
                    onChange={(e) => setEffectiveFrom(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Business Reason</label>
                  <input
                    type="text"
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                  />
                </div>
              </div>

              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleSimulate}
                  className="px-4 py-2 text-xs font-semibold rounded-lg border border-indigo-200 text-indigo-700 hover:bg-indigo-50 cursor-pointer"
                >
                  Preview Before / After
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleApply}
                  className="px-4 py-2 text-xs font-semibold rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-50 cursor-pointer"
                >
                  {saving ? "Applying..." : "Apply Revision & Record Audit"}
                </button>
              </div>

              {error && <div className="text-xs text-red-600">{error}</div>}
              {successMsg && (
                <div className="text-xs text-emerald-700 flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" /> {successMsg}
                </div>
              )}

              {simulation && (
                <div className="bg-indigo-50/80 border border-indigo-200 rounded-xl p-3.5 text-xs space-y-1.5 text-indigo-950">
                  <div className="font-bold text-indigo-900">Before vs. After Simulation</div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      Base:{" "}
                      <strong>{formatMoney(simulation.previous_base_cents, detail.employee.country.currency_symbol)}</strong>{" "}
                      &rarr;{" "}
                      <strong>{formatMoney(simulation.new_base_cents, detail.employee.country.currency_symbol)}</strong>{" "}
                      ({simulation.change_pct >= 0 ? `+${simulation.change_pct}%` : `${simulation.change_pct}%`})
                    </div>
                    <div>
                      Bonus Target: <strong>{simulation.previous_bonus_target_pct}%</strong> &rarr;{" "}
                      <strong>{simulation.new_bonus_target_pct}%</strong>
                    </div>
                    <div>
                      Level: <strong>{simulation.previous_job_level}</strong> &rarr;{" "}
                      <strong>{simulation.new_job_level}</strong>
                    </div>
                    <div>
                      Compa-Ratio: <strong>{Number(simulation.new_compa_ratio).toFixed(2)}x</strong> (
                      {bandLabel(simulation.new_band_status)})
                    </div>
                  </div>
                  <div className="pt-1 border-t border-indigo-200">
                    Annualized USD Budget Impact:{" "}
                    <strong>{formatUsdCompact(simulation.annual_usd_delta_cents)}</strong>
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
                          {rev.change_pct >= 0 ? `+${rev.change_pct}%` : `${rev.change_pct}%`})
                        </span>
                        <span className="text-slate-400">{rev.effective_from}</span>
                      </div>
                      <div className="text-slate-600 mt-1">
                        <span className="uppercase text-[10px] font-semibold px-1.5 py-0.5 rounded bg-slate-200 text-slate-700 mr-1.5">
                          {(rev.adjustment_type || "merit").replace("_", " ")}
                        </span>
                        {rev.reason}
                      </div>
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
