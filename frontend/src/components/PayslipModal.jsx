import { useEffect, useState } from "react";
import { api } from "../api/client";
import { formatMoney } from "../utils/format";
import { X, Download, Printer, FileText } from "lucide-react";

export default function PayslipModal({ employeeId, initialMonth, onClose }) {
  const [selectedMonth, setSelectedMonth] = useState(
    initialMonth || new Date().toISOString().slice(0, 7)
  );
  const [slip, setSlip] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!employeeId) return;
    setLoading(true);
    setError("");
    api
      .getPayslip(employeeId, selectedMonth)
      .then((res) => setSlip(res.payslip))
      .catch((err) => {
        setSlip(null);
        setError(err.message);
      })
      .finally(() => setLoading(false));
  }, [employeeId, selectedMonth]);

  if (!employeeId) return null;

  const downloadHtmlPayslip = () => {
    if (!slip) return;
    const sym = slip.currency_symbol;
    const html = `<!doctype html>
<html>
<head><meta charset="utf-8"><title>Payslip - ${slip.full_name} - ${slip.period}</title>
<style>
  body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #0f172a; max-width: 720px; margin: 40px auto; padding: 24px; }
  .header { display: flex; justify-content: space-between; border-bottom: 2px solid #4f46e5; padding-bottom: 16px; margin-bottom: 24px; }
  .brand { font-size: 20px; font-weight: 800; color: #4f46e5; }
  table { width: 100%; border-collapse: collapse; margin: 16px 0; }
  th, td { padding: 10px 12px; border-bottom: 1px solid #e2e8f0; text-align: left; font-size: 14px; }
  th { background: #f8fafc; color: #475569; font-size: 12px; text-transform: uppercase; }
  .right { text-align: right; }
  .total { font-weight: 700; background: #eef2ff; }
  .net { font-weight: 800; font-size: 16px; background: #ecfdf5; color: #065f46; }
</style>
</head>
<body>
  <div class="header">
    <div><div class="brand">PayPulse by ACME</div><div>Official Monthly Compensation & Tax Statement</div></div>
    <div style="text-align:right"><strong>Period:</strong> ${slip.period}<br/><strong>Code:</strong> ${slip.employee_code}</div>
  </div>
  <p><strong>Employee:</strong> ${slip.full_name} (${slip.job_title}, ${slip.job_level})<br/>
     <strong>Department:</strong> ${slip.department} &bull; <strong>Country:</strong> ${slip.country} (${slip.currency_code})</p>
  <table>
    <thead><tr><th>Earnings (Monthly)</th><th class="right">Amount (${slip.currency_code})</th></tr></thead>
    <tbody>
      <tr><td>Basic Salary</td><td class="right">${formatMoney(slip.monthly.base_cents, sym)}</td></tr>
      <tr><td>Performance Bonus Accrual</td><td class="right">${formatMoney(slip.monthly.bonus_accrual_cents, sym)}</td></tr>
      <tr><td>Regional Allowance</td><td class="right">${formatMoney(slip.monthly.allowance_cents, sym)}</td></tr>
      <tr><td>Spot Bonus</td><td class="right">${formatMoney(slip.monthly.spot_bonus_cents, sym)}</td></tr>
      <tr class="total"><td>Gross Monthly Earnings</td><td class="right">${formatMoney(slip.monthly.gross_cents, sym)}</td></tr>
    </tbody>
  </table>
  <table>
    <thead><tr><th>Taxes & Statutory Deductions (${slip.annual.effective_tax_rate_pct}% Effective)</th><th class="right">Amount (${slip.currency_code})</th></tr></thead>
    <tbody>
      <tr><td>Income Tax Withholding</td><td class="right">-${formatMoney(slip.monthly.income_tax_cents, sym)}</td></tr>
      <tr><td>Social Security / Statutory Contribution</td><td class="right">-${formatMoney(slip.monthly.social_security_cents, sym)}</td></tr>
      <tr class="net"><td>Net Take-Home Pay (Monthly)</td><td class="right">${formatMoney(slip.monthly.net_pay_cents, sym)}</td></tr>
    </tbody>
  </table>
  <p style="font-size:12px;color:#64748b;margin-top:24px;">Annualized Gross: ${formatMoney(slip.annual.gross_cents, sym)} | Annualized Tax: ${formatMoney(slip.annual.total_tax_cents, sym)} | Annualized Net: ${formatMoney(slip.annual.net_pay_cents, sym)}</p>
</body>
</html>`;

    const blob = new Blob([html], { type: "text/html" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `ACME-Payslip-${slip.employee_code}-${slip.period.replace(/\s+/g, "-")}.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <div className="flex items-center gap-2">
            <FileText className="w-5 h-5 text-indigo-600" />
            <div>
              <h3 className="text-sm font-bold text-slate-900">Official Salary Slip & Tax Statement</h3>
              {slip && <p className="text-xs text-slate-500">Pay Period: {slip.period}</p>}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="month"
              value={selectedMonth}
              max={new Date().toISOString().slice(0, 7)}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-700"
            />
            {slip && (
              <>
                <button
                  onClick={downloadHtmlPayslip}
                  className="px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" /> Download Slip
                </button>
                <button
                  onClick={() => window.print()}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-100 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" /> Print / PDF
                </button>
              </>
            )}
            <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-slate-200 text-slate-500">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {loading ? (
          <div className="p-8 text-center text-slate-400 text-sm">Generating payslip...</div>
        ) : error ? (
          <div className="p-8 text-center text-red-600 text-sm">{error}</div>
        ) : !slip ? (
          <div className="p-8 text-center text-slate-400 text-sm">No payslip data.</div>
        ) : (
          <div className="p-6 space-y-5 text-sm">
            <div className="flex flex-wrap justify-between gap-2 pb-4 border-b border-slate-200">
              <div>
                <div className="font-bold text-slate-900">{slip.full_name}</div>
                <div className="text-xs text-slate-500">
                  {slip.employee_code} • {slip.job_title} ({slip.job_level})
                </div>
              </div>
              <div className="text-right text-xs text-slate-600">
                <div>{slip.department}</div>
                <div>
                  {slip.country} ({slip.currency_code})
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="border border-slate-200 rounded-xl p-4 space-y-2">
                <div className="text-xs font-bold uppercase text-slate-500">Monthly Earnings</div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Basic Salary</span>
                  <span className="font-medium">{formatMoney(slip.monthly.base_cents, slip.currency_symbol)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Bonus Accrual</span>
                  <span className="font-medium">
                    {formatMoney(slip.monthly.bonus_accrual_cents, slip.currency_symbol)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Regional Allowance</span>
                  <span className="font-medium">{formatMoney(slip.monthly.allowance_cents, slip.currency_symbol)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Spot Bonus</span>
                  <span className="font-medium">{formatMoney(slip.monthly.spot_bonus_cents, slip.currency_symbol)}</span>
                </div>
                <div className="pt-2 border-t border-slate-200 flex justify-between font-bold text-slate-900">
                  <span>Gross Monthly</span>
                  <span>{formatMoney(slip.monthly.gross_cents, slip.currency_symbol)}</span>
                </div>
              </div>

              <div className="border border-slate-200 rounded-xl p-4 space-y-2">
                <div className="text-xs font-bold uppercase text-slate-500">
                  Taxes & Deductions ({slip.annual.effective_tax_rate_pct}%)
                </div>
                <div className="flex justify-between text-red-700">
                  <span>Income Tax</span>
                  <span>-{formatMoney(slip.monthly.income_tax_cents, slip.currency_symbol)}</span>
                </div>
                <div className="flex justify-between text-red-700">
                  <span>Social Security / Statutory</span>
                  <span>-{formatMoney(slip.monthly.social_security_cents, slip.currency_symbol)}</span>
                </div>
                <div className="flex justify-between text-slate-600 pt-1">
                  <span>Total Tax Withheld</span>
                  <span>-{formatMoney(slip.monthly.total_tax_cents, slip.currency_symbol)}</span>
                </div>
                <div className="pt-2 border-t border-slate-200 flex justify-between font-bold text-emerald-700 text-base">
                  <span>Net Take-Home</span>
                  <span>{formatMoney(slip.monthly.net_pay_cents, slip.currency_symbol)}</span>
                </div>
              </div>
            </div>

            <div className="bg-slate-50 rounded-xl p-3 text-xs text-slate-600 flex flex-wrap justify-between gap-2">
              <span>
                Annual Gross: <strong>{formatMoney(slip.annual.gross_cents, slip.currency_symbol)}</strong>
              </span>
              <span>
                Annual Tax: <strong>{formatMoney(slip.annual.total_tax_cents, slip.currency_symbol)}</strong>
              </span>
              <span>
                Annual Net: <strong>{formatMoney(slip.annual.net_pay_cents, slip.currency_symbol)}</strong>
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
