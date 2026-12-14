import { useEffect, useState } from "react";
import { api } from "../api/client";
import { formatMoney } from "../utils/format";

export default function RevisionsView({ onSelectEmployee }) {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .getRevisions()
      .then((res) => setRows(res.data))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="p-8 text-slate-400">Loading audit log...</div>;

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
      <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50/60">
        <h3 className="text-sm font-semibold text-slate-800">
          Immutable Salary Revision Audit Log (Latest 50)
        </h3>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500 uppercase">
            <tr>
              <th className="text-left px-4 py-3">Employee</th>
              <th className="text-right px-4 py-3">Previous</th>
              <th className="text-right px-4 py-3">New Base</th>
              <th className="text-right px-4 py-3">Delta</th>
              <th className="text-left px-4 py-3">Reason</th>
              <th className="text-left px-4 py-3">Approved By</th>
              <th className="text-right px-4 py-3">Effective</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((r) => (
              <tr
                key={r.id}
                onClick={() => onSelectEmployee(r.employee_id)}
                className="hover:bg-slate-50 cursor-pointer"
              >
                <td className="px-4 py-3">
                  <div className="font-medium text-slate-900">{r.employee_name}</div>
                  <div className="text-xs font-mono text-slate-400">{r.employee_code}</div>
                </td>
                <td className="px-4 py-3 text-right text-slate-500">
                  {formatMoney(r.previous_base_cents, r.currency_symbol)}
                </td>
                <td className="px-4 py-3 text-right font-semibold text-slate-900">
                  {formatMoney(r.new_base_cents, r.currency_symbol)}
                </td>
                <td className="px-4 py-3 text-right">
                  <span
                    className={`px-2 py-0.5 text-xs font-semibold rounded-full ${
                      r.change_pct >= 0 ? "bg-emerald-100 text-emerald-800" : "bg-red-100 text-red-800"
                    }`}
                  >
                    {r.change_pct >= 0 ? `+${r.change_pct}%` : `${r.change_pct}%`}
                  </span>
                </td>
                <td className="px-4 py-3 text-slate-700">{r.reason}</td>
                <td className="px-4 py-3 text-xs text-slate-500">{r.changed_by}</td>
                <td className="px-4 py-3 text-right text-xs text-slate-500">{r.effective_from}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
