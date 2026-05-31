/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback } from "react";
import { User, FootballPlayer, NationalTeam } from "./types";
import { PitchView } from "./components/PitchView";
import { TeamBuilder } from "./components/TeamBuilder";
import { DevDashboard } from "./components/DevDashboard";
import {
  Users,
  Award,
  Crown,
  Key,
  LogOut,
  ChevronLeft,
  Settings,
  RefreshCw,
  PlusCircle,
  TrendingUp,
  UserPlus,
  LogIn,
  Shirt,
  Eye,
  X
} from "lucide-react";

export default function App() {
  // DB State populated from server
  const [dbState, setDbState] = useState<{
    currentRound: string;
    roundHistory: string[];
    teams: NationalTeam[];
    players: FootballPlayer[];
    rankings: Array<{ username: string; totalPoints: number; team: string[] }>;
    allowUserEdits?: boolean;
  } | null>(null);

  const [loadingDb, setLoadingDb] = useState(true);

  // Viewed user squad overlay state
  const [viewedUserSquad, setViewedUserSquad] = useState<{ username: string; totalPoints: number; team: string[] } | null>(null);

  // Authentication states
  const [user, setUser] = useState<{ username: string; token: string } | null>(null);
  const [authMode, setAuthMode] = useState<"login" | "register">("login");
  const [authFormName, setAuthFormName] = useState("");
  const [authFormPass, setAuthFormPass] = useState("");
  const [authError, setAuthError] = useState("");
  const [authLoading, setAuthLoading] = useState(false);

  // Nav Tabs:"my-team" | "rankings" | "dev"
  const [activeTab, setActiveTab] = useState<"my-team" | "rankings" | "dev">("my-team");
  
  // Custom edit team mode trigger
  const [isEditingTeam, setIsEditingTeam] = useState(false);

  // Nice modern feedback toast
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" | null }>({
    message: "",
    type: null
  });

  const showToast = useCallback((message: string, type: "success" | "error") => {
    setToast({ message, type });
    const timer = setTimeout(() => {
      setToast({ message: "", type: null });
    }, 5000);
    return () => clearTimeout(timer);
  }, []);

  // Fetch full DB state from the API
  const fetchDbState = useCallback(async () => {
    try {
      setLoadingDb(true);
      const response = await fetch("/api/db");
      if (response.ok) {
        const data = await response.json();
        setDbState(data);
      }
    } catch (err) {
      console.error("Error fetching db state", err);
    } finally {
      setLoadingDb(false);
    }
  }, []);

  // Sync state and check localStorage auth on mount
  useEffect(() => {
    fetchDbState();

    const savedUser = localStorage.getItem("arab_team_user_session");
    if (savedUser) {
      try {
        setUser(JSON.parse(savedUser));
      } catch (e) {
        localStorage.removeItem("arab_team_user_session");
      }
    }
  }, [fetchDbState]);

  // Derived user details from current DB ranking state
  const syncedUserStats = dbState?.rankings.find(
    (item) => item.username.toLowerCase() === user?.username.toLowerCase()
  );

  // Handle Authentication submit
  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError("");
    setAuthLoading(true);

    if (!authFormName || !authFormPass) {
      setAuthError("يرجى ملء جميع الحقول المطلوبة.");
      setAuthLoading(false);
      return;
    }

    const endpoint = authMode === "login" ? "/api/login" : "/api/register";

    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: authFormName,
          password: authFormPass
        })
      });

      const data = await res.json();
      if (data.success) {
        // Simple token mock using the password for ongoing API verifs
        const userSession = {
          username: data.user.username,
          token: authFormPass
        };
        localStorage.setItem("arab_team_user_session", JSON.stringify(userSession));
        setUser(userSession);
        setAuthFormName("");
        setAuthFormPass("");
        fetchDbState();
      } else {
        setAuthError(data.message || "حدث خطأ غير متوقع.");
      }
    } catch {
      setAuthError("فشل في الاتصال بالخادم. يرجى المحاولة لاحقاً.");
    } finally {
      setAuthLoading(false);
    }
  };

  // Log out handler
  const handleLogout = () => {
    localStorage.removeItem("arab_team_user_session");
    setUser(null);
    setIsEditingTeam(false);
    setActiveTab("my-team");
  };

  // Draft team save handler
  const handleSaveTeam = async (teamIds: string[]) => {
    if (!user) return;
    setAuthLoading(true);

    try {
      const res = await fetch("/api/save-team", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: user.username,
          password: user.token,
          team: teamIds
        })
      });

      const data = await res.json();
      if (data.success) {
        showToast("تم حفظ واعتماد تشكيلتك الرياضية بنجاح! ⚽🔥", "success");
        setIsEditingTeam(false);
        fetchDbState();
      } else {
        showToast("خطأ: " + data.message, "error");
      }
    } catch {
      showToast("حدث خطأ ما في الشبكة أثناء محاولة حفظ تشكيلتك.", "error");
    } finally {
      setAuthLoading(false);
    }
  };

  const renderTeamNameAndFlag = (teamId: string) => {
    if (!dbState) return null;
    const t = dbState.teams.find((item) => item.id === teamId);
    if (!t) return <span className="text-zinc-500">منتخب</span>;
    const isUrl = t.flag.startsWith("http://") || t.flag.startsWith("https://") || t.flag.includes("/");
    return (
      <span className="inline-flex items-center gap-1 align-middle">
        {isUrl ? (
          <img
            src={t.flag}
            alt={t.name}
            referrerPolicy="no-referrer"
            className="w-4 h-3 object-cover rounded-xs shadow-xs"
            onError={(e) => {
              (e.target as HTMLElement).style.display = "none";
            }}
          />
        ) : (
          <span>{t.flag}</span>
        )}
        <span>{t.name}</span>
      </span>
    );
  };

  // Loading Screen
  if (loadingDb && !dbState) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-[#051A10] p-4 text-center" dir="rtl">
        <div className="animate-spin h-10 w-10 border-4 border-cyan-400 border-t-transparent rounded-full mb-4"></div>
        <p className="text-zinc-300 font-semibold text-sm">جاري رصد ملاعب وملفات "فريق العرب"... ⚽</p>
      </div>
    );
  }

  // Connection Failure Screen (if loading is done but no dbState is retrieved)
  if (!dbState) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-[#051A10] p-6 text-center" dir="rtl">
        <div className="bg-[#0B2E1D]/50 border-2 border-emerald-800 rounded-3xl p-8 max-w-md w-full shadow-2xl space-y-4">
          <div className="h-14 w-14 rounded-full bg-rose-500/10 border border-rose-500/20 flex items-center justify-center mx-auto text-rose-450 text-xl animate-bounce">
            ⚠️
          </div>
          <h2 className="text-lg font-black text-white">فشل الاتصال بالخادم</h2>
          <p className="text-xs text-zinc-400 leading-relaxed">
            لم نتمكن من الاتصال بقاعدة بيانات اللعبة وجلب اللاعبين والترتيب في هذه اللحظة. قد يكون الخادم في طور إعادة التشغيل أو هناك خلل مؤقت بالاتصال.
          </p>
          <button
            onClick={() => {
              setLoadingDb(true);
              fetchDbState();
            }}
            className="w-full py-2.5 rounded-xl bg-cyan-500 text-emerald-950 font-black text-xs hover:bg-cyan-400 active:scale-98 transition-all cursor-pointer shadow-md"
          >
            إعادة محاولة الاتصال الآن 🔄
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#051A10] text-[#F8FAFC] font-sans pb-16 flex flex-col justify-between" dir="rtl" id="arab-team-app-root">
      
      {/* Toast Notification Container */}
      {toast.message && (
        <div className={`fixed top-6 left-6 z-50 p-4 rounded-2xl shadow-2xl border text-xs max-w-sm flex items-center gap-3 transition-all duration-300 animate-pulse ${
          toast.type === "success" 
            ? "bg-[#0B2E1D] border-emerald-500 text-emerald-300" 
            : "bg-rose-950/90 border-rose-500 text-rose-300"
        }`}>
          <span>{toast.type === "success" ? "✅" : "⚠️"}</span>
          <span className="font-extrabold">{toast.message}</span>
        </div>
      )}

      {/* 1. MASTER HEADER */}
      <header className="sticky top-0 z-50 bg-[#0B2E1D]/90 border-b border-emerald-800 backdrop-blur-md shadow-lg py-4 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          
          {/* Logo Name */}
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 sm:h-12 sm:w-12 rounded-2xl bg-gradient-to-tr from-emerald-500 via-cyan-500 to-white p-0.5 shadow-xl shrink-0 flex items-center justify-center">
              <div className="h-full w-full bg-[#051A10] rounded-2xl flex items-center justify-center font-black text-emerald-400 text-sm sm:text-base">
                عرب
              </div>
            </div>
            <div>
              <h1 className="text-base sm:text-lg font-black tracking-wider text-white">فريق العرب 🏆</h1>
              <p className="text-[10px] text-cyan-300">ابني فريق احلامك واربح المكافأة</p>
            </div>
          </div>

          {/* Active Navigation tabs */}
          {user && activeTab !== "dev" && (
            <nav className="flex items-center bg-[#051A10] border border-emerald-850 p-1 rounded-xl">
              <button
                onClick={() => {
                  setActiveTab("my-team");
                  setIsEditingTeam(false);
                }}
                className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  activeTab === "my-team"
                    ? "bg-emerald-600 text-white shadow-md"
                    : "text-zinc-400 hover:text-white"
                }`}
              >
                فريقي ⚽
              </button>
              <button
                onClick={() => {
                  setActiveTab("rankings");
                  setIsEditingTeam(false);
                }}
                className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  activeTab === "rankings"
                    ? "bg-emerald-600 text-white shadow-md"
                    : "text-zinc-400 hover:text-white"
                }`}
              >
                الترتيب والنتائج 📈
              </button>
            </nav>
          )}

          {/* User Widget / Status */}
          <div className="flex items-center gap-2">
            {user ? (
              <div className="flex items-center gap-3">
                <div className="hidden md:flex flex-col text-left items-start border-l border-emerald-800 pl-3">
                  <span className="text-xs font-bold text-white flex items-center gap-1">
                    <Crown className="h-3.5 w-3.5 text-yellow-500" />
                    المشترك: {user.username}
                  </span>
                  <span className="text-[10px] text-emerald-400">
                    النقاط الحالية: {syncedUserStats?.totalPoints || 0} ن
                  </span>
                </div>
                <button
                  onClick={handleLogout}
                  className="p-2 bg-[#051A10] hover:bg-rose-950/20 text-zinc-400 hover:text-rose-400 rounded-xl transition-all border border-emerald-850"
                  title="تسجيل الخروج"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-1 text-[11px] bg-[#051A10] px-2 py-1 rounded-lg border border-emerald-850 text-emerald-400">
                موسم 2026/2027 نشط
              </div>
            )}
          </div>

        </div>
      </header>

      {/* 2. BODY CONTENT */}
      <main className="flex-grow py-6 px-4 max-w-6xl mx-auto w-full">
        
        {/* CASE A: USER IS NOT LOGGED IN */}
        {!user ? (
          <div className="max-w-md mx-auto my-12 bg-[#0B2E1D]/50 border-2 border-emerald-800 rounded-3xl p-6 sm:p-8 shadow-2xl relative overflow-hidden" id="auth-box">
            
            {/* Visual background glow */}
            <div className="absolute top-0 right-0 w-32 h-32 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />
            
            <div className="text-center mb-6">
              <span className="inline-block px-3 py-1 rounded-lg bg-emerald-500/20 text-emerald-300 font-bold text-[10px] uppercase tracking-wider mb-2">
                سجل الآن لتنافس كبار الخبراء العرب
              </span>
              <h2 className="text-xl sm:text-2xl font-black text-white">ابدأ تشكيلتك اليوم ⚽</h2>
              <p className="text-xs text-zinc-400 mt-1">سجل برقمك السري الخاص حتى تحفظ مركز فريقك وتبديلاتك بالجولات القادمة.</p>
            </div>

            {/* Login / Register Tab selection */}
            <div className="grid grid-cols-2 bg-[#051A10] border border-emerald-850 p-1.5 rounded-2xl mb-6">
              <button
                onClick={() => {
                  setAuthMode("login");
                  setAuthError("");
                }}
                className={`py-2 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 ${
                  authMode === "login"
                    ? "bg-emerald-600 text-white shadow-lg"
                    : "text-zinc-450 hover:text-zinc-200"
                }`}
              >
                <LogIn className="h-4 w-4" />
                تسجيل الدخول
              </button>
              <button
                onClick={() => {
                  setAuthMode("register");
                  setAuthError("");
                }}
                className={`py-2 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 ${
                  authMode === "register"
                    ? "bg-emerald-600 text-white shadow-lg"
                    : "text-zinc-450 hover:text-zinc-200"
                }`}
              >
                <UserPlus className="h-4 w-4" />
                إنشاء حساب جديد
              </button>
            </div>

            <form onSubmit={handleAuthSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1.5">اسم المستخدم / المدرب</label>
                <input
                  type="text"
                  placeholder="مثال: يوسف_العربي"
                  value={authFormName}
                  onChange={(e) => setAuthFormName(e.target.value)}
                  className="w-full bg-[#051A10] border border-emerald-850 rounded-xl px-4 py-3 text-xs text-white focus:outline-hidden focus:border-cyan-400 font-sans"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1.5">كلمة السر الخاصة بك</label>
                <input
                  type="password"
                  placeholder="أدخل كلمة مرور قوية"
                  value={authFormPass}
                  onChange={(e) => setAuthFormPass(e.target.value)}
                  className="w-full bg-[#051A10] border border-emerald-850 rounded-xl px-4 py-3 text-xs text-white focus:outline-hidden focus:border-cyan-400 font-sans"
                  required
                />
              </div>

              {authError && (
                <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-xl text-red-300 text-xs text-center font-semibold">
                  {authError}
                </div>
              )}

              <button
                type="submit"
                disabled={authLoading}
                className="w-full py-3 bg-gradient-to-r from-cyan-450 to-emerald-400 hover:opacity-95 text-emerald-950 font-bold rounded-xl transition-all shadow-md text-xs cursor-pointer"
              >
                {authLoading ? (
                  <span>جاري التحقق وترقية الملاعب...</span>
                ) : authMode === "login" ? (
                  "دخول لغرفة فريقي 🏟️"
                ) : (
                  "إنشاء الحساب ومباشرة الاختيار 📝"
                )}
              </button>
            </form>
          </div>
        ) : (
          /* CASE B: LOGGED IN USER VIEW */
          <div className="space-y-6">
            
            {/* Round Global Indicator Banner */}
            <div className="w-full bg-emerald-950/20 border border-emerald-800 rounded-3xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4 shadow-md bg-gradient-to-r from-[#051A10] to-[#0A2F1E]">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-full bg-cyan-500/10 flex items-center justify-center text-cyan-300 shrink-0">
                  <RefreshCw className="h-5 w-5 animate-pulse" />
                </div>
                <div>
                  <h3 className="text-xs font-bold text-zinc-400">الجولة الرياضية النشطة الآن</h3>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="text-sm font-black text-white">{dbState?.currentRound}</span>
                    <span className="px-2 py-0.5 bg-cyan-500/10 text-cyan-300 text-[9px] font-bold rounded-full border border-cyan-500/20 animate-pulse">
                      جارية حالياً
                    </span>
                  </div>
                </div>
              </div>

              {/* Stats highlights */}
              <div className="flex gap-4">
                <div className="text-center border-l border-emerald-800 pl-4">
                  <span className="text-[10px] text-zinc-400 block font-medium">النقاط الإجمالية</span>
                  <span className="text-base font-extrabold text-white">{syncedUserStats?.totalPoints || 0} ن</span>
                </div>
                <div className="text-center pr-2">
                  <span className="text-[10px] text-zinc-400 block font-medium">قوام التشكيلة لمدربنا</span>
                  <span className="text-xs font-bold text-cyan-300 mt-1 block">
                    {syncedUserStats?.team && syncedUserStats.team.length === 5 ? "مكتملة ومؤكدة ✅" : "غير مكتملة ⚠️"}
                  </span>
                </div>
              </div>
            </div>

            {/* TAB-DEPENDENT VIEWS */}
            {activeTab === "my-team" && (
              <div className="space-y-6">
                
                {/* Check if user needs draft builder */}
                {(!syncedUserStats?.team || syncedUserStats.team.length !== 5 || (isEditingTeam && dbState?.allowUserEdits !== false)) ? (
                  <div className="space-y-4">
                    <div className="flex justify-between items-center bg-[#0B2E1D]/50 border border-emerald-800 p-3 rounded-2xl">
                      <span className="text-xs font-semibold text-zinc-200">
                        {isEditingTeam ? "أنت في وضع (تعديل تشكيلة فريقك الحالي) 🛠️" : "يرجى اختيار 5 لاعبين لإنشاء فريقك الخاص بالبطولة:"}
                      </span>
                      {isEditingTeam && (
                        <button
                          onClick={() => setIsEditingTeam(false)}
                          className="px-3 py-1.5 rounded-lg bg-zinc-800 text-zinc-300 text-[10px] font-bold hover:bg-zinc-700"
                        >
                          إلغاء التعديل
                        </button>
                      )}
                    </div>
                    {dbState && (
                      <TeamBuilder
                        allPlayers={dbState.players}
                        allTeams={dbState.teams}
                        onSaveTeam={handleSaveTeam}
                        loading={authLoading}
                        initialTeam={syncedUserStats?.team || []}
                      />
                    )}
                  </div>
                ) : (
                  /* Pitch and summary */
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start" id="active-lineup-layout">
                    
                    {/* Visual Pitch (Col Size 6 out of 12) */}
                    <div className="lg:col-span-6">
                      {dbState && (
                        <PitchView
                          playerIds={syncedUserStats.team}
                          allPlayers={dbState.players}
                          allTeams={dbState.teams}
                        />
                      )}
                    </div>

                    {/* Summary text list & actions (Col Size 6 out of 12) */}
                    <div className="lg:col-span-6 space-y-4">
                      <div className="bg-[#0B2E1D]/40 border border-emerald-800 rounded-3xl p-5 shadow-xl">
                        <div className="flex items-center justify-between pb-3 border-b border-emerald-800/80 mb-4">
                          <h4 className="text-sm font-bold text-white">تفاصيل نقاط التشكيلة الحالية</h4>
                          {dbState?.allowUserEdits !== false ? (
                            <button
                              onClick={() => setIsEditingTeam(true)}
                              className="px-3.5 py-1.5 rounded-xl bg-cyan-500 text-emerald-950 font-black text-xs hover:opacity-90 active:scale-95 transition-all shadow-sm"
                            >
                              تعديل تشكيلة فريقي 🔄
                            </button>
                          ) : (
                            <span className="text-[10px] bg-rose-500/10 border border-rose-500/20 text-rose-400 px-3 py-1 rounded-lg font-bold">
                              🔒 تم إغلاق باب التعديل
                            </span>
                          )}
                        </div>

                        {/* List players summary points */}
                        <div className="space-y-2.5">
                          {syncedUserStats.team.map((playerId, idx) => {
                            const pObj = dbState?.players.find(p => p.id === playerId);
                            if (!pObj) return null;
                            return (
                              <div
                                key={playerId}
                                className="flex items-center justify-between p-2.5 bg-emerald-950/40 rounded-xl border border-emerald-800/60 hover:border-emerald-800 transition-colors"
                              >
                                <div className="flex items-center gap-3">
                                  <span className="text-xs font-bold text-zinc-500">{idx + 1}</span>
                                  <div>
                                    <span className="text-xs font-bold text-white block">{pObj.name}</span>
                                    <span className="text-[10px] text-zinc-400 flex items-center gap-1">
                                      {renderTeamNameAndFlag(pObj.teamId)}
                                    </span>
                                  </div>
                                </div>

                                <div className="flex items-center gap-4 text-left">
                                  <div className="text-right">
                                    <span className="text-[10px] text-emerald-450 block font-bold">نقاط الجولة</span>
                                    <span className="text-xs font-bold text-white">+{pObj.currentRoundPoints} ن</span>
                                  </div>
                                  <div className="text-right border-r border-emerald-800 pr-3 min-w-[50px]">
                                    <span className="text-[10px] text-zinc-500 block">الإجمالي</span>
                                    <span className="text-xs text-cyan-300 font-bold">{pObj.totalPoints} ن</span>
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      {/* General Tournament Insights */}
                      <div className="bg-[#0B2E1D]/20 border border-emerald-800 rounded-3xl p-5 shadow-lg">
                        <h4 className="text-xs font-bold text-white mb-2 flex items-center gap-1.5">
                          <Crown className="h-4 w-4 text-yellow-500" />
                          نبذة عن التنافس التاريخي
                        </h4>
                        <p className="text-[11px] text-zinc-300 leading-relaxed">
                          الجولات المنتهية مسبقاً في هذا الموسم:{" "}
                          {dbState?.roundHistory.length === 0 ? (
                            <span className="text-zinc-500 font-bold italic">لا يوجد جولات منتهية بعد. أنت في الجولة الافتتاحية الأولى!</span>
                          ) : (
                            <span className="text-emerald-450 font-bold">
                              {dbState?.roundHistory.join(" ← ")}
                            </span>
                          )}
                        </p>
                      </div>

                    </div>

                  </div>
                )}
              </div>
            )}

            {activeTab === "rankings" && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6" id="standings-matrix">
                
                {/* 1. LEAGUE TABLE (USERS) - 7 out of 12 */}
                <div className="lg:col-span-7 bg-[#0B2E1D]/40 border border-emerald-800 rounded-3xl p-5 shadow-xl">
                  <div className="border-b border-emerald-800 pb-3 mb-4">
                    <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
                      <Crown className="text-yellow-500 h-4.5 w-4.5" />
                      جدول ترتيب مدربي البطولة العربية
                    </h3>
                    <p className="text-[10px] text-zinc-400 mt-1">يتم تحديث الترتيب فوراً عند انتهاء الجولة لجميع المستخدمين الذين كونوا تشكيلاتهم.</p>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-right border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-emerald-800 text-zinc-400">
                          <th className="py-2.5 font-bold">الترتيب</th>
                          <th className="py-2.5 font-bold">المنتسب / المدرب</th>
                          <th className="py-2.5 font-bold text-center">عدد تشكيلة اللاعبين</th>
                          <th className="py-2.5 font-bold text-left">مجموع النقاط</th>
                        </tr>
                      </thead>
                      <tbody>
                        {dbState?.rankings.length === 0 ? (
                          <tr>
                            <td colSpan={4} className="text-center py-8 text-zinc-500 text-xs italic">
                              لا يوجد مدربين مسجلين في الدوري بعد. كن أول من يسجل فريقه!
                            </td>
                          </tr>
                        ) : (
                          dbState?.rankings.map((uRow, idx) => {
                            const isMe = user?.username.toLowerCase() === uRow.username.toLowerCase();
                            return (
                              <tr
                                key={uRow.username}
                                onClick={() => {
                                  if (uRow.team && uRow.team.length > 0) {
                                    setViewedUserSquad(uRow);
                                  } else {
                                    showToast("هذا المدرب لم يقم باختيار تشكيلته بعد!", "error");
                                  }
                                }}
                                className={`border-b border-[#10B981]/25 hover:bg-[#10B981]/15 transition-all cursor-pointer group ${
                                  isMe ? "bg-[#10B981]/10 font-bold" : ""
                                }`}
                                title="انقر لعرض تشكيلة هذا المدرب وتفاصيل نقاط لاعبيه"
                              >
                                <td className="py-3 font-black text-cyan-300">
                                  {idx === 0 ? "🥇" : idx === 1 ? "🥈" : idx === 2 ? "🥉" : `${idx + 1}`}
                                </td>
                                <td className="py-3">
                                  <div className="flex items-center gap-2">
                                    <span className="text-white font-bold group-hover:text-cyan-300 transition-colors">
                                      {uRow.username}
                                    </span>
                                    {isMe && <span className="text-[9px] bg-cyan-500 px-1 py-0.5 rounded text-emerald-950">(أنت)</span>}
                                    <span className="text-[9px] text-zinc-400 opacity-0 group-hover:opacity-100 transition-opacity bg-slate-900/90 px-1.5 py-0.5 rounded border border-emerald-800 flex items-center gap-1">
                                      <Eye className="h-3 w-3 text-cyan-400" /> عرض التشكيلة
                                    </span>
                                  </div>
                                </td>
                                <td className="py-3 text-center text-zinc-300">
                                  {uRow.team ? uRow.team.length : 0} / 5 لاعبين
                                </td>
                                <td className="py-3 text-left font-black text-emerald-300 text-sm">
                                  {uRow.totalPoints} ن
                                </td>
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* 2. FOOTBALL PLAYERS HIGHLIGHTS - 5 out of 12 */}
                <div className="lg:col-span-5 bg-[#0B2E1D]/40 border border-emerald-800 rounded-3xl p-5 shadow-xl">
                  <div className="border-b border-emerald-800 pb-3 mb-4">
                    <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
                      <TrendingUp className="text-cyan-400 h-4.5 w-4.5" />
                      إحصائيات هدافي ومسجلي نقاط الجولات
                    </h3>
                    <p className="text-[10px] text-zinc-400 mt-1">قائمة بأكثر لاعبو كرة القدم تحقيقاً للنقاط بصفة عامة بالدوري.</p>
                  </div>

                  <div className="space-y-2 max-h-[360px] overflow-y-auto pr-1">
                    {dbState?.players
                      .slice()
                      .sort((a, b) => b.totalPoints - a.totalPoints)
                      .slice(0, 8)
                      .map((p, idx) => (
                        <div
                          key={p.id}
                          className="flex items-center justify-between p-2 hover:bg-emerald-900/10 border-b border-emerald-900 last:border-0 rounded-lg"
                        >
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-zinc-500 w-4">{idx + 1}</span>
                            <div>
                              <span className="text-xs font-bold text-white block">{p.name}</span>
                              <span className="text-[9px] text-zinc-400 flex items-center gap-1 mt-0.5">
                                <span>{p.position} •</span>
                                {renderTeamNameAndFlag(p.teamId)}
                              </span>
                            </div>
                          </div>

                          <span className="text-xs font-extrabold text-cyan-300">
                            {p.totalPoints} نقطة
                          </span>
                        </div>
                      ))}
                  </div>
                </div>

              </div>
            )}

            {/* TAB: DEV DASHBOARD */}
            {activeTab === "dev" && dbState && (
              <DevDashboard
                allPlayers={dbState.players}
                allTeams={dbState.teams}
                currentRound={dbState.currentRound}
                roundHistory={dbState.roundHistory}
                allowUserEdits={dbState.allowUserEdits !== false}
                onRefreshData={fetchDbState}
                onExit={() => setActiveTab("my-team")}
              />
            )}

          </div>
        )}

      </main>

      {/* 3. FOOTER & DEVELOPER DOOR */}
      <footer className="mt-8 border-t border-emerald-900 pt-6 px-4 pb-1">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-zinc-500">
          <p>© 2026 فريق العرب - بطولة ومنافسات فخر العرب. جميع الحقوق محفوظة.</p>
          
          {/* Developer door */}
          <button
            onClick={() => {
              if (activeTab === "dev") {
                setActiveTab("my-team");
              } else {
                setActiveTab("dev");
              }
            }}
            className="flex items-center gap-1.5 px-3 py-1 bg-emerald-950 hover:bg-emerald-900 text-[10px] text-emerald-400 rounded-lg border border-emerald-850 hover:border-emerald-800 transition-all font-mono"
            style={{ direction: "ltr" }}
          >
            <Settings className="h-3.5 w-3.5" />
            <span>Developer Mode / خيارات المطور</span>
          </button>
        </div>
      </footer>

      {/* --- SELECTED GROUP USER SQUAD VIEW MODAL OVERLAY --- */}
      {viewedUserSquad && dbState && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-xs transition-all duration-300" id="user-squad-overlay">
          <div className="bg-[#051A10] border-2 border-emerald-500 rounded-3xl max-w-xl w-full p-4 sm:p-6 shadow-2xl flex flex-col gap-4 relative max-h-[90vh] overflow-y-auto">
            
            {/* Header of Modal */}
            <div className="flex items-center justify-between border-b border-emerald-800/80 pb-3" dir="rtl">
              <div className="flex items-center gap-2">
                <Crown className="text-yellow-400 h-5 w-5 shrink-0" />
                <div>
                  <h3 className="text-sm font-bold text-white">
                    تشكيلة المدرب: <span className="text-cyan-300 font-extrabold">{viewedUserSquad.username}</span>
                  </h3>
                  <p className="text-[10px] text-zinc-400 mt-0.5">
                    مجموع نقاط التشكيلة الإجمالي: <strong className="text-emerald-400">{viewedUserSquad.totalPoints} نقطة</strong>
                  </p>
                </div>
              </div>
              <button
                onClick={() => setViewedUserSquad(null)}
                className="p-1.5 rounded-xl bg-emerald-950/80 hover:bg-rose-950/60 border border-emerald-800 hover:border-rose-800 text-zinc-400 hover:text-white transition-all cursor-pointer shrink-0"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Visual Pitch */}
            <div className="w-full">
              <PitchView
                playerIds={viewedUserSquad.team}
                allPlayers={dbState.players}
                allTeams={dbState.teams}
              />
            </div>

            {/* List with player scores */}
            <div className="bg-[#0B2E1D]/50 border border-emerald-800 p-4 rounded-2xl space-y-2.5 text-right" dir="rtl">
              <h4 className="text-[11px] font-bold text-zinc-300 border-b border-emerald-800/50 pb-1.5 mb-2">تفاصيل وعائد النقاط للاعبين كروياً:</h4>
              <div className="space-y-2">
                {viewedUserSquad.team.map((playerId) => {
                  const pObj = dbState.players.find(p => p.id === playerId);
                  if (!pObj) return null;
                  return (
                    <div
                      key={pObj.id}
                      className="flex items-center justify-between p-2 bg-slate-950/40 rounded-xl border border-emerald-900/60"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="h-7 w-7 rounded-sm bg-emerald-950/80 flex items-center justify-center border border-emerald-800 text-cyan-300 shrink-0 text-xs font-bold font-mono">
                          {pObj.image ? (
                            <img src={pObj.image} referrerPolicy="no-referrer" alt="" className="h-full w-full object-cover" />
                          ) : (
                            "👕"
                          )}
                        </div>
                        <div className="min-w-0">
                          <span className="text-xs font-bold text-white block truncate">{pObj.name}</span>
                          <span className="text-[10px] text-zinc-400 flex items-center gap-1">
                            {renderTeamNameAndFlag(pObj.teamId)}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-[9px] text-zinc-450 font-mono">
                          (الملعب: {pObj.totalPoints} ن)
                        </span>
                        <span className="text-[10px] font-extrabold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                          +{pObj.currentRoundPoints} للجولة
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Bottom Close Button */}
            <div className="flex justify-end pt-1">
              <button
                onClick={() => setViewedUserSquad(null)}
                className="w-full px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs transition-colors cursor-pointer text-center"
              >
                إغلاق النافذة ✕
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
