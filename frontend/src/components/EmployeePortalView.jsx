import { useEffect, useState } from "react";
import { api } from "../api/client";
import { bandBadgeClass, bandLabel, formatMoney, formatUsdCompact } from "../utils/format";
import PayslipModal from "./PayslipModal";
import {
  ShieldCheck,
  Sparkles,
  History,
  FileText,
  Download,
  Receipt,
  MessageSquarePlus,
  CheckCircle2,
  Clock,
} from "lucide-react";

const TICKET_CATEGORIES = [
  { value: "salary_question", label: "Salary & Increment" },
  { value: "tax_deductions", label: "Tax & Statutory Deductions" },
  { value: "bonus_incentive", label: "Bonus & Incentives" },
  { value: "payslip_document", label: "Payslip / Document Request" },
  { value: "general_hr", label: "General HR Inquiry" },
];

export default function EmployeePortalView({ employeeId, onOpenAi }) {
  const [detail, setDetail] = useState(null);
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [payslipOpen, setPayslipOpen] = useState(false);

  // Ticket form
  const [category, setCategory] = useState("salary_question");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [ticketSuccess, setTicketSuccess] = useState("");

  const loadData = () => {
    if (!employeeId) return;
    setLoading(true);
    Promise.all([api.getEmployee(employeeId), api.getTickets()])
      .then(([empRes, tktRes]) => {
        setDetail(empRes);
        setTickets(tktRes.data || []);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadData();
  }, [employeeId]);

  const handleRaiseTicket = async (e) => {
    e.preventDefault();
    if (!subject.trim() || !message.trim()) return;
    setSubmitting(true);
    setTicketSuccess("");
    try {
      await api.createTicket({ category, subject, message });
      setSubject("");
      setMessage("");
      setTicketSuccess("Ticket sent to HR Management.");
      const tktRes = await api.getTickets();
      setTickets(tktRes.data || []);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading || !detail) return <div className="p-8 text-slate-400">Loading your compensation portal...</div>;

  const { employee: emp, band, revisions } = detail;
  const sym = emp.country.currency_symbol;
  const taxRatePct = (emp.country.default_tax_rate * 100).toFixed(1);

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Hero Banner */}
      <div className="bg-gradient-to-r from-indigo-600 to-blue-600 rounded-2xl p-6 text-white shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="text-xs uppercase tracking-wider text-indigo-100 font-semibold flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4" /> Employee Self-Service • Compensation, Tax & HR Desk
          </div>
          <h1 className="text-2xl font-bold mt-1">Welcome, {emp.full_name}</h1>
          <p className="text-sm text-indigo-100 mt-0.5">
            {emp.job_title} ({emp.job_level}) • {emp.department.name} • {emp.country.name}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setPayslipOpen(true)}
            className="px-4 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/25 font-semibold text-sm inline-flex items-center gap-2 cursor-pointer"
          >
            <Download className="w-4 h-4" /> Download Salary Slip
          </button>
          <button
            onClick={onOpenAi}
            className="px-4 py-2.5 rounded-xl bg-white text-indigo-700 font-semibold text-sm shadow-xs hover:bg-indigo-50 inline-flex items-center gap-2 cursor-pointer"
          >
            <Sparkles className="w-4 h-4" /> Ask My Pay AI
          </button>
        </div>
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
            <div className="text-xs text-emerald-700">Est. Net Pay (-{taxRatePct}% tax)</div>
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

      {/* Tax Breakdown & Employee Documents */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <Receipt className="w-4 h-4 text-indigo-600" /> Tax & Statutory Deductions ({emp.country.name})
          </div>
          <div className="space-y-2.5 text-sm">
            <div className="flex justify-between text-slate-600">
              <span>Effective Statutory Tax Rate</span>
              <span className="font-semibold text-slate-900">{taxRatePct}%</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>Annual Estimated Tax Withheld</span>
              <span className="font-semibold text-red-700">
                -{formatMoney(emp.salary.estimated_tax_cents, sym)}
              </span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>Monthly Tax Withholding (Est.)</span>
              <span className="font-semibold text-red-700">
                -{formatMoney(Math.round(emp.salary.estimated_tax_cents / 12), sym)}
              </span>
            </div>
            <div className="pt-2 border-t border-slate-100 flex justify-between font-bold text-emerald-700">
              <span>Monthly Net Take-Home (Est.)</span>
              <span>{formatMoney(Math.round(emp.salary.net_local_cents / 12), sym)}</span>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <FileText className="w-4 h-4 text-indigo-600" /> Employee Documents & Statements
          </div>
          <div className="space-y-2.5">
            <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-200">
              <div>
                <div className="text-sm font-medium text-slate-900">Current Monthly Salary Slip</div>
                <div className="text-xs text-slate-500">Includes earnings, tax withholdings & net pay</div>
              </div>
              <button
                onClick={() => setPayslipOpen(true)}
                className="px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 inline-flex items-center gap-1 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" /> View / Download
              </button>
            </div>
            <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-200">
              <div>
                <div className="text-sm font-medium text-slate-900">Annual Tax & Compensation Summary</div>
                <div className="text-xs text-slate-500">FY {new Date().getFullYear()} • {emp.country.currency_code}</div>
              </div>
              <button
                onClick={() => setPayslipOpen(true)}
                className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-100 inline-flex items-center gap-1 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" /> Statement
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Raise a Ticket to HR Management */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <MessageSquarePlus className="w-4 h-4 text-indigo-600" /> Raise a Ticket to HR Management
          </div>
          <form onSubmit={handleRaiseTicket} className="space-y-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
              >
                {TICKET_CATEGORIES.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Subject</label>
              <input
                type="text"
                required
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="e.g., Question about my Q4 tax withholding"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Message</label>
              <textarea
                rows={3}
                required
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Describe your question for HR Management..."
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
              />
            </div>
            {ticketSuccess && <div className="text-xs text-emerald-700 font-medium">{ticketSuccess}</div>}
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 rounded-lg bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 disabled:opacity-50 cursor-pointer"
            >
              {submitting ? "Submitting..." : "Submit Ticket to HR"}
            </button>
          </form>
        </div>

        {/* My Tickets Thread */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
          <div className="text-sm font-bold text-slate-900">Your HR Tickets & Responses</div>
          {tickets.length === 0 ? (
            <p className="text-xs text-slate-400">You haven't raised any tickets yet.</p>
          ) : (
            <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
              {tickets.map((t) => (
                <div key={t.id} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-900">{t.subject}</span>
                    <span
                      className={`px-2 py-0.5 rounded-full font-semibold inline-flex items-center gap-1 ${
                        t.status === "answered"
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-amber-100 text-amber-800"
                      }`}
                    >
                      {t.status === "answered" ? (
                        <>
                          <CheckCircle2 className="w-3 h-3" /> Answered
                        </>
                      ) : (
                        <>
                          <Clock className="w-3 h-3" /> Open
                        </>
                      )}
                    </span>
                  </div>
                  <div className="text-slate-600">{t.message}</div>
                  {t.hr_reply && (
                    <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-2.5 text-emerald-950">
                      <div className="font-semibold text-emerald-800 mb-0.5">HR Reply ({t.replied_by}):</div>
                      {t.hr_reply}
                    </div>
                  )}
                </div>
              ))}
            </div>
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

      {payslipOpen && <PayslipModal employeeId={employeeId} onClose={() => setPayslipOpen(false)} />}
    </div>
  );
}
