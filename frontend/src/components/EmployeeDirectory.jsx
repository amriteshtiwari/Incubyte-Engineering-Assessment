import { useEffect, useState } from "react";
import { api } from "../api/client";
import { bandBadgeClass, bandLabel, formatMoney, formatUsdCompact } from "../utils/format";
import { Search, ChevronLeft, ChevronRight, ArrowUpDown } from "lucide-react";

export default function EmployeeDirectory({ meta, initialBandStatus = "", onSelectEmployee }) {
  const [q, setQ] = useState("");
  const [countryId, setCountryId] = useState("");
  const [departmentId, setDepartmentId] = useState("");
  const [jobLevel, setJobLevel] = useState("");
  const [bandStatus, setBandStatus] = useState(initialBandStatus);
  const [sortBy, setSortBy] = useState("employee_code");
  const [sortDir, setSortDir] = useState("asc");
  const [page, setPage] = useState(1);

  const [rows, setRows] = useState([]);
  const [pageMeta, setPageMeta] = useState({ total_count: 0, total_pages: 1, page: 1 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setBandStatus(initialBandStatus);
    setPage(1);
  }, [initialBandStatus]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    const timer = setTimeout(() => {
      api
        .getEmployees({
          q,
          country_id: countryId,
          department_id: departmentId,
          job_level: jobLevel,
          band_status: bandStatus,
          sort_by: sortBy,
          sort_dir: sortDir,
          page,
          per_page: 25,
        })
        .then((res) => {
          if (!active) return;
          setRows(res.data);
          setPageMeta(res.meta);
        })
        .finally(() => active && setLoading(false));
    }, 150);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [q, countryId, departmentId, jobLevel, bandStatus, sortBy, sortDir, page]);

  const toggleSort = (col) => {
    if (sortBy === col) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortBy(col);
      setSortDir("asc");
    }
    setPage(1);
  };

  return (
    <div className="space-y-4">
      {/* Filters */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs flex flex-wrap gap-3 items-center">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPage(1);
            }}
            placeholder="Search 10,000 employees by name, code, email, or title..."
            className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        <select
          value={countryId}
          onChange={(e) => {
            setCountryId(e.target.value);
            setPage(1);
          }}
          className="px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
        >
          <option value="">All Countries</option>
          {meta.countries.map((c) => (
            <option key={c.id} value={c.id}>
              {c.code} - {c.name}
            </option>
          ))}
        </select>

        <select
          value={departmentId}
          onChange={(e) => {
            setDepartmentId(e.target.value);
            setPage(1);
          }}
          className="px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
        >
          <option value="">All Departments</option>
          {meta.departments.map((d) => (
            <option key={d.id} value={d.id}>
              {d.name}
            </option>
          ))}
        </select>

        <select
          value={jobLevel}
          onChange={(e) => {
            setJobLevel(e.target.value);
            setPage(1);
          }}
          className="px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
        >
          <option value="">All Levels</option>
          {meta.job_levels.map((lvl) => (
            <option key={lvl} value={lvl}>
              {lvl}
            </option>
          ))}
        </select>

        <select
          value={bandStatus}
          onChange={(e) => {
            setBandStatus(e.target.value);
            setPage(1);
          }}
          className="px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
        >
          <option value="">All Band Statuses</option>
          <option value="below_band">Below Band</option>
          <option value="in_band">In Band</option>
          <option value="above_band">Above Band</option>
        </select>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500 uppercase">
              <tr>
                <th className="text-left px-4 py-3 cursor-pointer" onClick={() => toggleSort("employee_code")}>
                  <span className="inline-flex items-center gap-1">
                    Code <ArrowUpDown className="w-3 h-3" />
                  </span>
                </th>
                <th className="text-left px-4 py-3 cursor-pointer" onClick={() => toggleSort("name")}>
                  <span className="inline-flex items-center gap-1">
                    Employee <ArrowUpDown className="w-3 h-3" />
                  </span>
                </th>
                <th className="text-left px-4 py-3">Dept / Country</th>
                <th className="text-left px-4 py-3 cursor-pointer" onClick={() => toggleSort("level")}>
                  <span className="inline-flex items-center gap-1">
                    Level <ArrowUpDown className="w-3 h-3" />
                  </span>
                </th>
                <th className="text-right px-4 py-3">Base (Local)</th>
                <th className="text-right px-4 py-3 cursor-pointer" onClick={() => toggleSort("total_usd")}>
                  <span className="inline-flex items-center gap-1 justify-end">
                    Total USD <ArrowUpDown className="w-3 h-3" />
                  </span>
                </th>
                <th className="text-right px-4 py-3 cursor-pointer" onClick={() => toggleSort("compa_ratio")}>
                  <span className="inline-flex items-center gap-1 justify-end">
                    Compa-Ratio <ArrowUpDown className="w-3 h-3" />
                  </span>
                </th>
                <th className="text-center px-4 py-3">Band Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={8} className="text-center py-10 text-slate-400">
                    Searching directory...
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={8} className="text-center py-10 text-slate-400">
                    No matching employees found.
                  </td>
                </tr>
              ) : (
                rows.map((emp) => (
                  <tr
                    key={emp.id}
                    onClick={() => onSelectEmployee(emp.id)}
                    className="hover:bg-indigo-50/40 cursor-pointer transition"
                  >
                    <td className="px-4 py-3 font-mono text-xs text-slate-600">{emp.employee_code}</td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-900">{emp.full_name}</div>
                      <div className="text-xs text-slate-500">{emp.job_title}</div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="text-slate-800">{emp.department.name}</div>
                      <div className="text-xs text-slate-500">
                        {emp.country.name} ({emp.country.currency_code})
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className="px-2 py-0.5 text-xs font-semibold rounded bg-slate-100 text-slate-700">
                        {emp.job_level}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right font-medium">
                      {formatMoney(emp.salary.base_cents, emp.country.currency_symbol)}
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-slate-900">
                      {formatUsdCompact(emp.salary.total_usd_cents)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-xs">
                      {emp.salary.compa_ratio.toFixed(2)}x
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span
                        className={`inline-block px-2 py-0.5 text-xs font-medium rounded-full border ${bandBadgeClass(
                          emp.salary.band_status
                        )}`}
                      >
                        {bandLabel(emp.salary.band_status)}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="px-4 py-3 border-t border-slate-200 bg-slate-50 flex items-center justify-between text-xs text-slate-600">
          <span>
            Showing page <strong>{pageMeta.page}</strong> of{" "}
            <strong>{pageMeta.total_pages}</strong> ({pageMeta.total_count.toLocaleString()} employees)
          </span>
          <div className="flex items-center gap-2">
            <button
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="px-2.5 py-1.5 rounded border border-slate-200 bg-white disabled:opacity-40 hover:bg-slate-100 inline-flex items-center gap-1"
            >
              <ChevronLeft className="w-3.5 h-3.5" /> Prev
            </button>
            <button
              disabled={page >= pageMeta.total_pages}
              onClick={() => setPage((p) => p + 1)}
              className="px-2.5 py-1.5 rounded border border-slate-200 bg-white disabled:opacity-40 hover:bg-slate-100 inline-flex items-center gap-1"
            >
              Next <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
