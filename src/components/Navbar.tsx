import {
  BookMarked,
  CalendarClock,
  CheckCircle2,
  Clock,
  FileScan,
  Home,
  Lock,
  LogOut,
  Radio,
  ShieldCheck,
} from "lucide-react";
import { AppView } from "../types/exam";

interface NavbarProps {
  currentView: AppView;
  onNavigate: (view: AppView) => void;
  hasActivePass: boolean;
  passLabel: string;
  liveExamCount: number;
  userEmail?: string | null;
  onSignOut?: () => Promise<void>;
  onOpenSubscription: () => void;
}

const SIDEBAR_ITEMS: Array<{
  label: string;
  subLabel: string;
  shortLabel: string;
  view: AppView;
  icon: typeof Home;
  inMobileBar: boolean;
}> = [
  {
    label: "Home",
    subLabel: "सभी परीक्षाएं",
    shortLabel: "Home",
    view: "home",
    icon: Home,
    inMobileBar: true,
  },
  {
    label: "Live Tests",
    subLabel: "लाइव रैंक टेस्ट",
    shortLabel: "Live",
    view: "live-tests",
    icon: Radio,
    inMobileBar: true,
  },
  {
    label: "Daily Schedule",
    subLabel: "रोज़ का टाइमटेबल",
    shortLabel: "Schedule",
    view: "schedule",
    icon: CalendarClock,
    inMobileBar: true,
  },
  {
    label: "Scan Paper",
    subLabel: "फ़ोटो / PDF स्कैन",
    shortLabel: "Scan",
    view: "scanner",
    icon: FileScan,
    inMobileBar: true,
  },
  {
    label: "My Papers",
    subLabel: "सेव्ड पेपर्स",
    shortLabel: "Papers",
    view: "library",
    icon: BookMarked,
    inMobileBar: true,
  },
  {
    label: "Test History",
    subLabel: "पुराने रिज़ल्ट",
    shortLabel: "History",
    view: "history",
    icon: Clock,
    inMobileBar: false,
  },
];

const VIEW_TITLES: Record<AppView, string> = {
  home: "Most Test",
  "live-tests": "Live Rank Tests",
  schedule: "Daily Timetable",
  scanner: "Paper Scanner",
  library: "My Saved Papers",
  history: "Result History",
  "answer-key": "Answer Key",
  result: "Test Scorecard",
  "cbt-exam": "CBT Exam",
};

function BrandLogoMark() {
  return (
    <span
      aria-hidden="true"
      className="w-9 h-9 rounded-xl bg-[#0F172A] text-white flex items-center justify-center shrink-0 shadow-xs"
    >
      <CheckCircle2 className="w-5 h-5 text-[#60A5FA]" strokeWidth={2.4} />
    </span>
  );
}

export function Navbar({
  currentView,
  onNavigate,
  hasActivePass,
  passLabel,
  liveExamCount,
  userEmail,
  onSignOut,
  onOpenSubscription,
}: NavbarProps) {
  const mobileItems = SIDEBAR_ITEMS.filter((item) => item.inMobileBar);
  const currentTitle = VIEW_TITLES[currentView] || "Most Test";

  return (
    <>
      {/* Desktop Left App Sidebar Rail (lg+) */}
      <aside
        aria-label="App Navigation"
        className="hidden lg:flex lg:flex-col lg:fixed lg:inset-y-0 lg:left-0 lg:w-[252px] z-40 bg-white border-r border-slate-200/90 no-print"
      >
        {/* App Brand Header */}
        <div className="h-16 px-5 flex items-center border-b border-slate-100">
          <button
            type="button"
            onClick={() => onNavigate("home")}
            className="flex items-center gap-3 text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] rounded-xl"
          >
            <BrandLogoMark />
            <span className="font-display text-xl font-bold tracking-tight text-slate-950 whitespace-nowrap">
              Most Test
            </span>
          </button>
        </div>

        {/* App Navigation Items */}
        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {SIDEBAR_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = currentView === item.view;
            return (
              <button
                key={item.view}
                type="button"
                onClick={() => onNavigate(item.view)}
                aria-current={active ? "page" : undefined}
                className={`pressable w-full flex items-center justify-between gap-3 px-3.5 py-3 rounded-xl text-left transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] ${
                  active
                    ? "bg-[#0F172A] text-white shadow-xs"
                    : "text-slate-700 hover:bg-slate-100 hover:text-slate-950"
                }`}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <Icon
                    className={`w-[19px] h-[19px] shrink-0 ${
                      active ? "text-[#60A5FA]" : "text-slate-500"
                    }`}
                    strokeWidth={active ? 2.25 : 1.9}
                  />
                  <span className="min-w-0">
                    <span className="block text-sm font-semibold leading-tight truncate">
                      {item.label}
                    </span>
                    <span
                      className={`block text-[11px] leading-tight mt-0.5 truncate ${
                        active ? "text-slate-300" : "text-slate-400"
                      }`}
                    >
                      {item.subLabel}
                    </span>
                  </span>
                </span>

                {item.view === "live-tests" && liveExamCount > 0 && (
                  <span
                    className={`font-mono text-xs font-bold tabular-nums shrink-0 ${
                      active ? "text-emerald-300" : "text-[#059669]"
                    }`}
                  >
                    {liveExamCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Bottom Pass Status & Signed-In Account Card */}
        <div className="p-4 border-t border-slate-100 space-y-2.5">
          <div
            className={`p-4 rounded-2xl border space-y-3 ${
              hasActivePass
                ? "bg-emerald-50/70 border-emerald-200"
                : "bg-[#F4F6FA] border-slate-200"
            }`}
          >
            <div className="flex items-center gap-2.5">
              {hasActivePass ? (
                <ShieldCheck className="w-5 h-5 text-[#059669] shrink-0" />
              ) : (
                <Lock className="w-5 h-5 text-[#2563EB] shrink-0" />
              )}
              <div className="min-w-0">
                <p className="text-xs font-bold text-slate-950 truncate">
                  {hasActivePass ? passLabel : "All-Exam Pass"}
                </p>
                <p className="text-[11px] text-slate-500 truncate">
                  {hasActivePass ? "All tests unlocked" : "₹51/mo · ₹599/yr · ₹1 Autopay"}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onOpenSubscription}
              className={`pressable w-full min-h-[40px] px-3 text-xs font-semibold rounded-xl whitespace-nowrap cursor-pointer ${
                hasActivePass
                  ? "bg-white text-slate-900 border border-emerald-200 hover:bg-emerald-100/50"
                  : "bg-[#2563EB] hover:bg-[#1D4ED8] text-white shadow-xs"
              }`}
            >
              {hasActivePass ? "Manage Pass" : "Unlock All Tests"}
            </button>
          </div>

          {userEmail && onSignOut && (
            <div className="px-2.5 py-2 flex items-center justify-between gap-2 text-xs text-slate-600">
              <span className="truncate font-medium" title={userEmail}>
                {userEmail}
              </span>
              <button
                type="button"
                onClick={() => void onSignOut()}
                className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-slate-950 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign Out
              </button>
            </div>
          )}
        </div>
      </aside>

      {/* Mobile Native App Top Bar (< lg) — Compact 56px */}
      <header className="lg:hidden sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/90 no-print">
        <div className="px-4 h-14 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => onNavigate("home")}
            className="flex items-center gap-2.5 min-w-0 cursor-pointer"
          >
            <BrandLogoMark />
            <span className="font-display text-lg font-bold tracking-tight text-slate-950 truncate">
              {currentTitle}
            </span>
          </button>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onOpenSubscription}
              className={`pressable inline-flex items-center justify-center gap-1.5 px-3.5 min-h-[38px] text-xs font-semibold rounded-xl whitespace-nowrap shrink-0 cursor-pointer ${
                hasActivePass
                  ? "text-[#059669] bg-emerald-50 border border-emerald-200"
                  : "text-white bg-[#2563EB] hover:bg-[#1D4ED8] shadow-xs"
              }`}
            >
              {hasActivePass ? (
                <ShieldCheck className="w-3.5 h-3.5" />
              ) : (
                <Lock className="w-3.5 h-3.5" />
              )}
              {passLabel}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Native App Bottom Tab Bar (< lg) — 56px (Total Sticky 112px < 15% cap) */}
      <nav
        aria-label="Mobile Navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 shadow-[0_-4px_20px_rgba(15,23,42,0.06)] no-print"
      >
        <div className="grid grid-cols-5 h-14 max-w-lg mx-auto px-1">
          {mobileItems.map((item) => {
            const Icon = item.icon;
            const active = currentView === item.view;
            return (
              <button
                key={item.view}
                type="button"
                onClick={() => onNavigate(item.view)}
                aria-current={active ? "page" : undefined}
                className={`pressable relative flex flex-col items-center justify-center gap-1 text-[11px] font-medium cursor-pointer ${
                  active ? "text-[#2563EB] font-semibold" : "text-slate-500 hover:text-slate-900"
                }`}
              >
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute top-0 w-9 h-[3px] rounded-b-full bg-[#2563EB]"
                  />
                )}
                <Icon className="w-[19px] h-[19px]" strokeWidth={active ? 2.3 : 1.9} />
                <span className="leading-none whitespace-nowrap">{item.shortLabel}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
}
