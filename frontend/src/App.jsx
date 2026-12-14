import { useEffect, useState } from "react";
import { api } from "./api/client";
import AnalyticsView from "./components/AnalyticsView";
import EmployeeDirectory from "./components/EmployeeDirectory";
import EmployeeDrawer from "./components/EmployeeDrawer";
import CompensationBandsView from "./components/CompensationBandsView";
import RevisionsView from "./components/RevisionsView";
import KnowledgeBaseView from "./components/KnowledgeBaseView";
import EmployeePortalView from "./components/EmployeePortalView";
import AiCopilotDrawer from "./components/AiCopilotDrawer";
import {
  BarChart3,
  Users,
  Layers,
  History,
  BookOpen,
  Sparkles,
  Building2,
  UserCheck,
} from "lucide-react";

export default function App() {
  const [meta, setMeta] = useState(null);
  const [activePersona, setActivePersona] = useState(null);
  const [tab, setTab] = useState("analytics");
  const [bandFilter, setBandFilter] = useState("");
  const [selectedEmployeeId, setSelectedEmployeeId] = useState(null);
  const [aiOpen, setAiOpen] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    api.getMeta().then((data) => {
      setMeta(data);
      setActivePersona(data.personas[0] || null);
    });
  }, []);

  if (!meta) {
    return (
      <div className="min-h-screen flex items-center justify-center text-slate-500 text-sm">
        Connecting to ACME Compensation Hub...
      </div>
    );
  }

  const isHr = activePersona?.role === "hr_manager";

  const hrTabs = [
    { id: "analytics", label: "Analytics", icon: BarChart3 },
    { id: "directory", label: "Employees (10,000)", icon: Users },
    { id: "bands", label: "Pay Bands", icon: Layers },
    { id: "revisions", label: "Audit Log", icon: History },
    { id: "knowledge", label: "Knowledge Base", icon: BookOpen },
  ];

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Top Navbar */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-xs">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <div className="text-sm font-bold text-slate-900 leading-tight">
                ACME Compensation Hub
              </div>
              <div className="text-[11px] text-slate-500">
                Global Salary Intelligence • 10,000 Employees
              </div>
            </div>
          </div>

          {/* Persona Switcher + AI Copilot Button */}
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 bg-slate-100 rounded-xl px-3 py-1.5 border border-slate-200">
              <UserCheck className="w-4 h-4 text-indigo-600" />
              <select
                value={activePersona?.id || ""}
                onChange={(e) => {
                  const p = meta.personas.find((x) => x.id === Number(e.target.value));
                  setActivePersona(p);
                }}
                className="text-xs font-medium bg-transparent text-slate-800 focus:outline-none cursor-pointer"
              >
                {meta.personas.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.role === "hr_manager" ? "HR Manager: " : "Employee: "}
                    {p.full_name} ({p.country_code})
                  </option>
                ))}
              </select>
            </div>

            <button
              onClick={() => setAiOpen(true)}
              className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-xs font-semibold shadow-xs hover:opacity-95 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              {isHr ? "HR AI Agent" : "My Pay AI"}
            </button>
          </div>
        </div>

        {/* HR Sub-Navigation */}
        {isHr && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 flex gap-1 overflow-x-auto border-t border-slate-100">
            {hrTabs.map((t) => {
              const Icon = t.icon;
              const active = tab === t.id;
              return (
                <button
                  key={t.id}
                  onClick={() => {
                    setTab(t.id);
                    if (t.id !== "directory") setBandFilter("");
                  }}
                  className={`px-3.5 py-2.5 text-xs font-semibold inline-flex items-center gap-1.5 border-b-2 transition cursor-pointer whitespace-nowrap ${
                    active
                      ? "border-indigo-600 text-indigo-700"
                      : "border-transparent text-slate-500 hover:text-slate-800"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {t.label}
                </button>
              );
            })}
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6">
        {!isHr ? (
          <EmployeePortalView
            employeeId={activePersona?.id}
            onOpenAi={() => setAiOpen(true)}
          />
        ) : (
          <>
            {tab === "analytics" && (
              <AnalyticsView
                key={refreshKey}
                onFilterBelowBand={() => {
                  setBandFilter("below_band");
                  setTab("directory");
                }}
              />
            )}
            {tab === "directory" && (
              <EmployeeDirectory
                key={refreshKey}
                meta={meta}
                initialBandStatus={bandFilter}
                onSelectEmployee={(id) => setSelectedEmployeeId(id)}
              />
            )}
            {tab === "bands" && <CompensationBandsView meta={meta} />}
            {tab === "revisions" && (
              <RevisionsView
                key={refreshKey}
                onSelectEmployee={(id) => setSelectedEmployeeId(id)}
              />
            )}
            {tab === "knowledge" && <KnowledgeBaseView />}
          </>
        )}
      </main>

      {/* Employee Detail & Adjustment Drawer */}
      {isHr && selectedEmployeeId && (
        <EmployeeDrawer
          employeeId={selectedEmployeeId}
          onClose={() => setSelectedEmployeeId(null)}
          onAdjusted={() => setRefreshKey((k) => k + 1)}
        />
      )}

      {/* Dual AI Copilot Drawer */}
      <AiCopilotDrawer
        open={aiOpen}
        onClose={() => setAiOpen(false)}
        agentMode={isHr ? "hr" : "employee"}
        activePersona={activePersona}
        onActionExecuted={() => setRefreshKey((k) => k + 1)}
      />
    </div>
  );
}
