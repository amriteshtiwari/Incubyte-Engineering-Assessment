import { useEffect, useState } from "react";
import { api } from "../api/client";
import { formatUsdCompact } from "../utils/format";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";
import { Users, DollarSign, TrendingUp, AlertTriangle } from "lucide-react";

export default function AnalyticsView({ onFilterBelowBand }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.getAnalyticsOverview()
      .then(setData)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="p-8 text-slate-500">Loading organization analytics...</div>;
  if (!data) return <div className="p-8 text-red-500">Failed to load analytics.</div>;

  const { summary, by_country, by_department, by_level } = data;
  const countryChartData = by_country.map((c) => ({
    name: c.code,
    spendM: Number((c.total_usd_cents / 100_000_000).toFixed(2)),
    headcount: c.headcount,
  }));

  const deptChartData = by_department.map((d) => ({
    name: d.code,
    spendM: Number((d.total_usd_cents / 100_000_000).toFixed(2)),
    budgetM: Number((d.budget_usd_cents / 100_000_000).toFixed(2)),
  }));

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-sm">
            <span>Total Workforce</span>
            <Users className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900">
            {summary.total_employees.toLocaleString()}
          </div>
          <div className="mt-1 text-xs text-slate-500">Across {by_country.length} countries</div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-sm">
            <span>Annualized Payroll (USD)</span>
            <DollarSign className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900">
            {formatUsdCompact(summary.total_payroll_usd_cents)}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            Avg {formatUsdCompact(summary.avg_usd_cents)} / employee
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-sm">
            <span>Avg Compa-Ratio</span>
            <TrendingUp className="w-4 h-4 text-blue-600" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900">
            {summary.avg_compa_ratio.toFixed(2)}x
          </div>
          <div className="mt-1 text-xs text-slate-500">
            {summary.in_band_count.toLocaleString()} employees in band
          </div>
        </div>

        <button
          onClick={onFilterBelowBand}
          className="text-left bg-amber-50 hover:bg-amber-100/80 transition rounded-xl border border-amber-200 p-5 shadow-xs cursor-pointer"
        >
          <div className="flex items-center justify-between text-amber-800 text-sm font-medium">
            <span>Below Band Alert</span>
            <AlertTriangle className="w-4 h-4 text-amber-600" />
          </div>
          <div className="mt-2 text-2xl font-bold text-amber-900">
            {summary.below_band_count.toLocaleString()}
          </div>
          <div className="mt-1 text-xs text-amber-700">
            Click to view underpaid employees &rarr;
          </div>
        </button>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
          <h3 className="text-sm font-semibold text-slate-800 mb-4">
            Annual Payroll Spend by Country ($M USD)
          </h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={countryChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip formatter={(v) => [`$${v}M`, "Total USD Spend"]} />
                <Bar dataKey="spendM" fill="#4f46e5" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
          <h3 className="text-sm font-semibold text-slate-800 mb-4">
            Department Spend ($M USD)
          </h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={deptChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip formatter={(v) => [`$${v}M`, "Annual Spend"]} />
                <Bar dataKey="spendM" fill="#0ea5e9" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Tables */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs">
          <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50/60">
            <h3 className="text-sm font-semibold text-slate-800">Country Breakdown</h3>
          </div>
          <table className="w-full text-sm">
            <thead className="text-xs text-slate-500 bg-slate-50 border-b border-slate-200">
              <tr>
                <th className="text-left px-4 py-2.5">Country</th>
                <th className="text-right px-4 py-2.5">Headcount</th>
                <th className="text-right px-4 py-2.5">Avg USD</th>
                <th className="text-right px-4 py-2.5">Compa-Ratio</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {by_country.map((c) => (
                <tr key={c.code} className="hover:bg-slate-50">
                  <td className="px-4 py-2.5 font-medium text-slate-800">
                    {c.name} <span className="text-slate-400 text-xs">({c.currency_code})</span>
                  </td>
                  <td className="px-4 py-2.5 text-right">{c.headcount.toLocaleString()}</td>
                  <td className="px-4 py-2.5 text-right">{formatUsdCompact(c.avg_usd_cents)}</td>
                  <td className="px-4 py-2.5 text-right font-mono">{c.avg_compa_ratio.toFixed(2)}x</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs">
          <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50/60">
            <h3 className="text-sm font-semibold text-slate-800">Pay Progression by Level</h3>
          </div>
          <table className="w-full text-sm">
            <thead className="text-xs text-slate-500 bg-slate-50 border-b border-slate-200">
              <tr>
                <th className="text-left px-4 py-2.5">Level</th>
                <th className="text-right px-4 py-2.5">Headcount</th>
                <th className="text-right px-4 py-2.5">Avg Total USD</th>
                <th className="text-right px-4 py-2.5">Avg Compa-Ratio</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {by_level.map((l) => (
                <tr key={l.job_level} className="hover:bg-slate-50">
                  <td className="px-4 py-2.5 font-semibold text-indigo-700">{l.job_level}</td>
                  <td className="px-4 py-2.5 text-right">{l.headcount.toLocaleString()}</td>
                  <td className="px-4 py-2.5 text-right">{formatUsdCompact(l.avg_usd_cents)}</td>
                  <td className="px-4 py-2.5 text-right font-mono">{l.avg_compa_ratio.toFixed(2)}x</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
