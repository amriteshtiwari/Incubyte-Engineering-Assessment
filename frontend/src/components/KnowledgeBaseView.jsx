import { useEffect, useState } from "react";
import { api } from "../api/client";
import { BookOpen, Search } from "lucide-react";

export default function KnowledgeBaseView() {
  const [q, setQ] = useState("");
  const [category, setCategory] = useState("");
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    const t = setTimeout(() => {
      api
        .getKnowledge(q, category)
        .then((res) => setEntries(res.data))
        .finally(() => setLoading(false));
    }, 150);
    return () => clearTimeout(t);
  }, [q, category]);

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs flex flex-wrap gap-3 items-center justify-between">
        <div className="flex items-center gap-2">
          <BookOpen className="w-5 h-5 text-indigo-600" />
          <div>
            <h2 className="text-sm font-semibold text-slate-900">Living Compensation Knowledge Base</h2>
            <p className="text-xs text-slate-500">
              Auto-indexed from formulas, policies, country tax/FX rules, and pay bands. Used by both AI Agents.
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search knowledge..."
              className="pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-lg"
            />
          </div>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
          >
            <option value="">All Categories</option>
            <option value="formula">Formulas</option>
            <option value="policy">Policies</option>
            <option value="country_rule">Country Rules</option>
            <option value="band">Pay Bands</option>
          </select>
        </div>
      </div>

      {loading ? (
        <div className="p-8 text-slate-400">Searching knowledge base...</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {entries.map((entry) => (
            <div key={entry.id} className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-2">
              <div className="flex items-center justify-between">
                <span className="px-2 py-0.5 text-[11px] font-semibold uppercase rounded bg-indigo-50 text-indigo-700">
                  {entry.category.replace("_", " ")}
                </span>
                <span className="text-[11px] font-mono text-slate-400">{entry.slug}</span>
              </div>
              <h3 className="text-sm font-bold text-slate-900">{entry.title}</h3>
              <p className="text-xs text-slate-600 leading-relaxed">{entry.content}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
