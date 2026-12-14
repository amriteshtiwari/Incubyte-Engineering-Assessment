import { useEffect, useState } from "react";
import { api, getAuthToken, setAuthToken } from "./api/client";
import LoginView from "./components/LoginView";
import AnalyticsView from "./components/AnalyticsView";
import EmployeeDirectory from "./components/EmployeeDirectory";
import EmployeeDrawer from "./components/EmployeeDrawer";
import CompensationBandsView from "./components/CompensationBandsView";
import RevisionsView from "./components/RevisionsView";
import KnowledgeBaseView from "./components/KnowledgeBaseView";
import TicketsView from "./components/TicketsView";
import EmployeePortalView from "./components/EmployeePortalView";
import AiCopilotDrawer from "./components/AiCopilotDrawer";
import {
  BarChart3,
  Users,
  Layers,
  History,
  BookOpen,
  MessageSquare,
  Sparkles,
  Building2,
  LogOut,
  ShieldCheck,
} from "lucide-react";

export default function App() {
  const [user, setUser] = useState(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [meta, setMeta] = useState(null);
  const [tab, setTab] = useState("analytics");
  const [bandFilter, setBandFilter] = useState("");
  const [selectedEmployeeId, setSelectedEmployeeId] = useState(null);
  const [aiOpen, setAiOpen] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    const token = getAuthToken();
    if (!token) {
      setAuthChecked(true);
      return;
    }
    api
      .me()
      .then((res) => setUser(res.user))
      .catch(() => setAuthToken(null))
      .finally(() => setAuthChecked(true));
  }, []);

  useEffect(() => {
    if (!user) return;
    api.getMeta().then(setMeta);
  }, [user]);

  const handleLogout = () => {
    setAuthToken(null);
    setUser(null);
    setMeta(null);
    setAiOpen(false);
    setSelectedEmployeeId(null);
  };

  if (!authChecked) {
    return (
      <div className="min-h-screen flex items-center justify-center text-slate-500 text-sm">
        Checking session...
      </div>
    );
  }

  if (!user) {
    return <LoginView onAuthenticated={(u) => setUser(u)} />;
  }

  if (!meta) {
    return (
      <div className="min-h-screen flex items-center justify-center text-slate-500 text-sm">
        Loading ACME Compensation Hub...
      </div>
    );
  }

  const isHr = user.role === "hr_manager";

  const hrTabs = [
    { id: "analytics", label: "Overview", icon: BarChart3 },
    { id: "directory", label: "People Directory", icon: Users },
    { id: "bands", label: "Pay Bands", icon: Layers },
    { id: "revisions", label: "Audit Log", icon: History },
    { id: "tickets", label: "HR Helpdesk", icon: MessageSquare },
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
                PayPulse <span className="text-indigo-600 font-semibold text-xs">by ACME</span>
              </div>
              <div className="text-[11px] text-slate-500">
                Global People, Compensation & Tax Platform
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden sm:flex items-center gap-2 bg-slate-100 rounded-xl px-3 py-1.5 border border-slate-200">
              <ShieldCheck className="w-4 h-4 text-indigo-600" />
              <div className="text-xs">
                <span className="font-semibold text-slate-800">{user.full_name}</span>
                <span className="ml-1.5 px-1.5 py-0.5 text-[10px] font-bold rounded bg-indigo-100 text-indigo-700 uppercase">
                  {isHr ? "HR Manager" : "Employee"}
                </span>
              </div>
            </div>

            <button
              onClick={() => setAiOpen(true)}
              className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-xs font-semibold shadow-xs hover:opacity-95 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              {isHr ? "HR AI Agent" : "My Pay AI"}
            </button>

            <button
              onClick={handleLogout}
              title="Sign Out"
              className="p-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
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
            employeeId={user.id}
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
            {tab === "tickets" && <TicketsView />}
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
        activePersona={user}
        onActionExecuted={() => setRefreshKey((k) => k + 1)}
      />
    </div>
  );
}
