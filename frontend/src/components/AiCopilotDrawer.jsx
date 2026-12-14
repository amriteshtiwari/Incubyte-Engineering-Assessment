import { useState } from "react";
import { api } from "../api/client";
import { Sparkles, Send, X, Bot, BookOpen, Zap } from "lucide-react";

const HR_PROMPTS = [
  "How much do we spend on Engineering in Germany?",
  "How many employees are below band?",
  "How is bonus and compa-ratio calculated?",
  "Simulate a 5% raise for ACME-00002",
  "Apply a 5% raise for ACME-00002 reason Market alignment",
];

const EMP_PROMPTS = [
  "What is my current salary breakdown?",
  "How is my salary and net pay calculated?",
  "Where am I in my pay band?",
  "What is my bonus target?",
];

export default function AiCopilotDrawer({ open, onClose, agentMode, activePersona, onActionExecuted }) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);

  if (!open) return null;

  const isHr = agentMode === "hr";
  const prompts = isHr ? HR_PROMPTS : EMP_PROMPTS;

  const sendQuery = async (text) => {
    const query = (text || input).trim();
    if (!query || loading) return;
    setInput("");

    const userMsg = { role: "user", text: query };
    setMessages((prev) => [...prev, userMsg]);
    setLoading(true);

    try {
      const res = await api.askAi({
        agent_type: agentMode,
        employee_id: activePersona?.id,
        question: query,
      });

      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          text: res.answer,
          citations: res.citations || [],
          action: res.action || null,
        },
      ]);

      if (res.action?.executed) {
        onActionExecuted?.();
      }
    } catch (e) {
      setMessages((prev) => [
        ...prev,
        { role: "assistant", text: `Error: ${e.message}`, citations: [] },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-y-0 right-0 z-50 w-full max-w-md bg-white border-l border-slate-200 shadow-2xl flex flex-col">
      {/* Header */}
      <div className="px-5 py-4 border-b border-slate-200 bg-gradient-to-r from-indigo-600 to-violet-600 text-white flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-lg bg-white/15">
            <Bot className="w-5 h-5" />
          </div>
          <div>
            <div className="text-sm font-bold flex items-center gap-1.5">
              {isHr ? "HR Compensation AI Agent" : "My Pay AI Assistant"}
              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
            </div>
            <div className="text-[11px] text-indigo-100">
              {isHr
                ? "Org-wide analytics, Knowledge Base & Actions"
                : `Scoped to ${activePersona?.full_name || "Employee"}`}
            </div>
          </div>
        </div>
        <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-white/15">
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50">
        {messages.length === 0 && (
          <div className="space-y-3">
            <div className="text-xs text-slate-500 bg-white border border-slate-200 rounded-xl p-3.5">
              {isHr
                ? "Ask me anything about ACME's 10,000-employee payroll, pay bands, country rules, or ask me to simulate/apply salary adjustments."
                : "Ask me about your salary breakdown, how your bonus and taxes are calculated, or where you sit in your pay band."}
            </div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 px-1">
              Try asking:
            </div>
            <div className="flex flex-wrap gap-2">
              {prompts.map((p) => (
                <button
                  key={p}
                  onClick={() => sendQuery(p)}
                  className="text-left text-xs px-3 py-2 rounded-lg bg-white border border-indigo-200 text-indigo-700 hover:bg-indigo-50 transition cursor-pointer"
                >
                  {p}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((m, idx) => (
          <div key={idx} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
            <div
              className={`max-w-[88%] rounded-2xl px-4 py-3 text-sm whitespace-pre-line ${
                m.role === "user"
                  ? "bg-indigo-600 text-white rounded-br-xs"
                  : "bg-white border border-slate-200 text-slate-800 rounded-bl-xs shadow-xs"
              }`}
            >
              {m.text}

              {m.action && (
                <div className="mt-2.5 p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex items-start gap-2">
                  <Zap className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <div>
                    <div className="font-semibold">{m.action.title}</div>
                    <div className="text-emerald-700 mt-0.5">{m.action.detail}</div>
                  </div>
                </div>
              )}

              {m.citations && m.citations.length > 0 && (
                <div className="mt-2.5 pt-2 border-t border-slate-100 space-y-1">
                  <div className="text-[10px] font-semibold uppercase text-slate-400 flex items-center gap-1">
                    <BookOpen className="w-3 h-3" /> Knowledge Sources
                  </div>
                  {m.citations.map((c) => (
                    <div key={c.slug} className="text-[11px] text-indigo-600">
                      • {c.title}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        ))}

        {loading && (
          <div className="text-xs text-slate-400 italic px-2">Thinking & querying live data...</div>
        )}
      </div>

      {/* Input */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendQuery();
        }}
        className="p-3 border-t border-slate-200 bg-white flex gap-2"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={isHr ? "Ask HR Agent or run an action..." : "Ask about your salary..."}
          className="flex-1 px-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          className="px-3.5 py-2 rounded-xl bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-40"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
}
