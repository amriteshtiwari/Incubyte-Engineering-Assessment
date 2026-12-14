import { useEffect, useState } from "react";
import { api } from "../api/client";
import { formatMoney } from "../utils/format";
import { Pencil, Check, X } from "lucide-react";

export default function CompensationBandsView({ meta }) {
  const [countryId, setCountryId] = useState(meta.countries[0]?.id || "");
  const [bands, setBands] = useState([]);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({});
  const [loading, setLoading] = useState(true);

  const loadBands = (cid) => {
    setLoading(true);
    api
      .getBands(cid)
      .then((res) => setBands(res.data))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadBands(countryId);
  }, [countryId]);

  const startEdit = (b) => {
    setEditingId(b.id);
    setForm({
      min: Math.round(b.min_cents / 100),
      mid: Math.round(b.mid_cents / 100),
      max: Math.round(b.max_cents / 100),
      bonus_target_pct: b.bonus_target_pct,
    });
  };

  const saveEdit = async (id) => {
    await api.updateBand(id, {
      min_cents: Math.round(Number(form.min) * 100),
      mid_cents: Math.round(Number(form.mid) * 100),
      max_cents: Math.round(Number(form.max) * 100),
      bonus_target_pct: Number(form.bonus_target_pct),
    });
    setEditingId(null);
    loadBands(countryId);
  };

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs flex items-center justify-between">
        <div>
          <h2 className="text-sm font-semibold text-slate-800">Global Compensation Bands (L1–L7)</h2>
          <p className="text-xs text-slate-500">
            Updating any band automatically syncs the AI Knowledge Base.
          </p>
        </div>
        <select
          value={countryId}
          onChange={(e) => setCountryId(e.target.value)}
          className="px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
        >
          <option value="">All Countries</option>
          {meta.countries.map((c) => (
            <option key={c.id} value={c.id}>
              {c.code} - {c.name} ({c.currency_code})
            </option>
          ))}
        </select>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500 uppercase">
            <tr>
              <th className="text-left px-4 py-3">Country</th>
              <th className="text-left px-4 py-3">Level</th>
              <th className="text-right px-4 py-3">Min</th>
              <th className="text-right px-4 py-3">Midpoint</th>
              <th className="text-right px-4 py-3">Max</th>
              <th className="text-right px-4 py-3">Bonus Target</th>
              <th className="text-right px-4 py-3">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr>
                <td colSpan={7} className="text-center py-8 text-slate-400">
                  Loading bands...
                </td>
              </tr>
            ) : (
              bands.map((b) => {
                const isEditing = editingId === b.id;
                return (
                  <tr key={b.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-medium">
                      {b.country_code} <span className="text-xs text-slate-400">({b.currency_code})</span>
                    </td>
                    <td className="px-4 py-3 font-semibold text-indigo-700">{b.job_level}</td>
                    <td className="px-4 py-3 text-right">
                      {isEditing ? (
                        <input
                          type="number"
                          value={form.min}
                          onChange={(e) => setForm({ ...form, min: e.target.value })}
                          className="w-28 px-2 py-1 border rounded text-right"
                        />
                      ) : (
                        formatMoney(b.min_cents, b.currency_symbol)
                      )}
                    </td>
                    <td className="px-4 py-3 text-right font-semibold">
                      {isEditing ? (
                        <input
                          type="number"
                          value={form.mid}
                          onChange={(e) => setForm({ ...form, mid: e.target.value })}
                          className="w-28 px-2 py-1 border rounded text-right"
                        />
                      ) : (
                        formatMoney(b.mid_cents, b.currency_symbol)
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      {isEditing ? (
                        <input
                          type="number"
                          value={form.max}
                          onChange={(e) => setForm({ ...form, max: e.target.value })}
                          className="w-28 px-2 py-1 border rounded text-right"
                        />
                      ) : (
                        formatMoney(b.max_cents, b.currency_symbol)
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      {isEditing ? (
                        <input
                          type="number"
                          step="0.5"
                          value={form.bonus_target_pct}
                          onChange={(e) => setForm({ ...form, bonus_target_pct: e.target.value })}
                          className="w-20 px-2 py-1 border rounded text-right"
                        />
                      ) : (
                        `${b.bonus_target_pct}%`
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      {isEditing ? (
                        <div className="inline-flex gap-1">
                          <button
                            onClick={() => saveEdit(b.id)}
                            className="p-1.5 rounded bg-emerald-600 text-white hover:bg-emerald-700"
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => setEditingId(null)}
                            className="p-1.5 rounded bg-slate-200 text-slate-700 hover:bg-slate-300"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => startEdit(b)}
                          className="p-1.5 rounded hover:bg-slate-100 text-slate-500"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
