import { useEffect, useState } from "react";
import { api } from "../api/client";
import { MessageSquare, Send, CheckCircle2, Clock } from "lucide-react";

export default function TicketsView() {
  const [tickets, setTickets] = useState([]);
  const [statusFilter, setStatusFilter] = useState("");
  const [replyDrafts, setReplyDrafts] = useState({});
  const [loading, setLoading] = useState(true);

  const load = (st = statusFilter) => {
    setLoading(true);
    api
      .getTickets(st)
      .then((res) => setTickets(res.data))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load(statusFilter);
  }, [statusFilter]);

  const sendReply = async (id) => {
    const text = (replyDrafts[id] || "").trim();
    if (!text) return;
    await api.replyTicket(id, text);
    setReplyDrafts((prev) => ({ ...prev, [id]: "" }));
    load(statusFilter);
  };

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs flex items-center justify-between">
        <div className="flex items-center gap-2">
          <MessageSquare className="w-5 h-5 text-indigo-600" />
          <div>
            <h2 className="text-sm font-semibold text-slate-900">Employee Compensation & Tax Helpdesk</h2>
            <p className="text-xs text-slate-500">
              Review questions raised by employees and send official HR responses.
            </p>
          </div>
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
        >
          <option value="">All Tickets</option>
          <option value="open">Open</option>
          <option value="answered">Answered</option>
        </select>
      </div>

      {loading ? (
        <div className="p-8 text-slate-400">Loading employee tickets...</div>
      ) : tickets.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-sm text-slate-400">
          No tickets found. Employees can raise compensation, tax, or document requests from their portal.
        </div>
      ) : (
        <div className="space-y-3">
          {tickets.map((t) => (
            <div key={t.id} className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-slate-900 text-sm">{t.subject}</span>
                    <span className="px-2 py-0.5 text-[10px] font-semibold uppercase rounded bg-slate-100 text-slate-600">
                      {t.category.replace("_", " ")}
                    </span>
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5">
                    From <strong>{t.employee_name}</strong> ({t.employee_code}) • {t.department_name} ({t.country_code})
                  </div>
                </div>
                <span
                  className={`px-2.5 py-0.5 text-xs font-semibold rounded-full inline-flex items-center gap-1 ${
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

              <p className="text-sm text-slate-700 bg-slate-50 rounded-lg p-3 border border-slate-100">
                {t.message}
              </p>

              {t.hr_reply ? (
                <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-3 text-sm text-emerald-950">
                  <div className="text-xs font-semibold text-emerald-800 mb-1">
                    HR Response ({t.replied_by})
                  </div>
                  {t.hr_reply}
                </div>
              ) : (
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={replyDrafts[t.id] || ""}
                    onChange={(e) => setReplyDrafts((prev) => ({ ...prev, [t.id]: e.target.value }))}
                    placeholder="Write official HR response..."
                    className="flex-1 px-3 py-2 text-sm border border-slate-200 rounded-lg"
                  />
                  <button
                    onClick={() => sendReply(t.id)}
                    className="px-4 py-2 rounded-lg bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" /> Reply & Resolve
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
