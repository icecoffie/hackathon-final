// src/pages/Leaderboard.tsx
import React, { useEffect, useMemo, useState, useRef } from "react";
import Header from "../Header";
import { api } from "../../api";
import { motion, AnimatePresence } from 'framer-motion';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faComments,
  faTimes,
  faPaperPlane,
} from '@fortawesome/free-solid-svg-icons';

// Chart.js (bar chart Top 5 – TOTAL)
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
} from "chart.js";
import { Bar } from "react-chartjs-2";
ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend);

type Row = {
  id: number;
  name?: string;
  full_name?: string;
  points: number;
  avatar_url?: string | null;
};

const PAGE_SIZE = 10;

// --- Tier helpers (based on points thresholds you use elsewhere) ---
type TierKey = "alpha" | "roadbreaker" | "igniter" | "none";
function tierFromPoints(pts: number): TierKey {
  if (pts >= 1000) return "alpha";
  if (pts >= 750) return "roadbreaker";
  if (pts >= 500) return "igniter";
  return "none";
}
const tierBadge: Record<
  TierKey,
  { label: string; pill: string; ring: string; glow: string; iconBg: string }
> = {
  alpha: {
    label: "Alpha Circuit",
    pill: "bg-[#FFF7CC] text-[#B45309] ring-1 ring-[#FACC15]", // emas
    ring: "ring-2 ring-[#FACC15]/60",
    glow: "shadow-[0_0_0_4px_rgba(250,204,21,0.25)]",
    iconBg: "bg-gradient-to-br from-yellow-300 to-amber-500",
  },
  roadbreaker: {
    label: "Roadbreaker",
    pill: "bg-[#E5E7EB] text-[#374151] ring-1 ring-[#9CA3AF]", // perak
    ring: "ring-2 ring-[#9CA3AF]/60",
    glow: "shadow-[0_0_0_4px_rgba(156,163,175,0.25)]",
    iconBg: "bg-gradient-to-br from-gray-300 to-gray-500",
  },
  igniter: {
    label: "Igniter",
    pill: "bg-[#FDE68A] text-[#92400E] ring-1 ring-[#FBBF24]", // tembaga / perunggu
    ring: "ring-2 ring-[#F59E0B]/60",
    glow: "shadow-[0_0_0_4px_rgba(251,191,36,0.25)]",
    iconBg: "bg-gradient-to-br from-amber-400 to-orange-700",
  },
  none: {
    label: "—",
    pill: "bg-slate-100 text-slate-700 ring-1 ring-slate-300",
    ring: "",
    glow: "",
    iconBg: "bg-slate-300",
  },
};

function getISOWeekKey(d = new Date()) {
  const _d = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const day = _d.getUTCDay() || 7;
  _d.setUTCDate(_d.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(_d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil((((_d as any) - (yearStart as any)) / 86400000 + 1) / 7);
  return `${_d.getUTCFullYear()}-W${weekNo}`;
}

// --- KOMPONEN CHAT BUBBLE ---
const ChatBot: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Array<{text: string, isUser: boolean, timestamp: Date}>>([]);
  const [inputMessage, setInputMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Auto scroll ke bawah ketika ada message baru
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Welcome message saat pertama kali buka
  useEffect(() => {
    if (isOpen && messages.length === 0) {
      setMessages([
        {
          text: 'Halo! Saya HPZ Crew Assistant 🤖\nAda yang bisa saya bantu seputar leaderboard dan sistem poin HPZ Crew?',
          isUser: false,
          timestamp: new Date()
        }
      ]);
    }
  }, [isOpen]);

  const handleSendMessage = async (messageText?: string) => {
    const finalMessage = messageText || inputMessage.trim();
    if (!finalMessage || isLoading) return;

    setInputMessage('');
    
    // Tambah message user
    setMessages(prev => [...prev, {
      text: finalMessage,
      isUser: true,
      timestamp: new Date()
    }]);

    setIsLoading(true);

    try {
      const FAQ_API = import.meta.env.VITE_FAQ_API_URL || '';
      const res = await fetch(FAQ_API + '/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: "!ask " + finalMessage }),
      });

      const data = await res.json();
      
      // Tambah response bot
      setMessages(prev => [...prev, {
        text: data.answer || 'Maaf, saya belum tahu jawabannya.',
        isUser: false,
        timestamp: new Date()
      }]);
    } catch (err) {
      setMessages(prev => [...prev, {
        text: 'Terjadi kesalahan saat menghubungi server. Silakan coba lagi.',
        isUser: false,
        timestamp: new Date()
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleSendMessage();
  };

  return (
    <>
      {/* Chat Bubble Button */}
      <motion.button
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        whileHover={{ scale: 1.1 }}
        className="fixed bottom-6 right-6 w-16 h-16 bg-red rounded-full shadow-lg flex items-center justify-center text-white z-50 hover:bg-red-700 transition-colors"
        onClick={() => setIsOpen(true)}
      >
        <FontAwesomeIcon icon={faComments} className="text-xl" />
      </motion.button>

      {/* Chat Window */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 100, scale: 0.8 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 100, scale: 0.8 }}
            className="fixed bottom-24 right-6 w-96 h-[500px] bg-white rounded-2xl shadow-2xl border border-gray-200 z-50 flex flex-col"
          >
            {/* Header */}
            <div className="bg-red text-white p-4 rounded-t-2xl flex justify-between items-center">
              <div className="flex items-center space-x-3">
                <div className="w-8 h-8 bg-white rounded-full flex items-center justify-center">
                  <FontAwesomeIcon icon={faComments} className="text-red-600 text-sm" />
                </div>
                <div>
                  <h3 className="font-bold">HPZ Crew Assistant</h3>
                  <p className="text-red-100 text-xs">Online • Siap membantu</p>
                </div>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="text-white hover:text-red-200 transition-colors"
              >
                <FontAwesomeIcon icon={faTimes} />
              </button>
            </div>

            {/* Messages */}
            <div className="flex-1 p-4 overflow-y-auto bg-gray-50">
              <div className="space-y-4">
                {messages.map((message, index) => (
                  <motion.div
                    key={index}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={`flex ${message.isUser ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-[80%] rounded-2xl p-3 ${
                        message.isUser
                          ? 'bg-red text-white rounded-br-none'
                          : 'bg-white text-gray-800 border border-gray-200 rounded-bl-none'
                      }`}
                    >
                      <p className="text-sm whitespace-pre-line">{message.text}</p>
                      <p className={`text-xs mt-1 ${message.isUser ? 'text-red-200' : 'text-gray-500'}`}>
                        {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </p>
                    </div>
                  </motion.div>
                ))}
                {isLoading && (
                  <div className="flex justify-start">
                    <div className="bg-white border border-gray-200 rounded-2xl rounded-bl-none p-3 max-w-[80%]">
                      <div className="flex space-x-2">
                        <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
                        <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                        <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                      </div>
                    </div>
                  </div>
                )}
                <div ref={messagesEndRef} />
              </div>
            </div>

            {/* Input */}
            <form onSubmit={handleFormSubmit} className="p-4 border-t border-gray-200">
              <div className="flex space-x-2">
                <input
                  type="text"
                  value={inputMessage}
                  onChange={(e) => setInputMessage(e.target.value)}
                  placeholder="Ketik pertanyaanmu..."
                  className="flex-1 border border-gray-300 rounded-full px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent"
                  disabled={isLoading}
                />
                <button
                  type="submit"
                  disabled={isLoading || !inputMessage.trim()}
                  className="bg-red text-white rounded-full w-10 h-10 flex items-center justify-center hover:bg-red-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
                >
                  <FontAwesomeIcon icon={faPaperPlane} className="text-sm" />
                </button>
              </div>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};
// --- AKHIR KOMPONEN CHAT BUBBLE ---

export default function Leaderboard() {
  // overall leaderboard (for chart + table)
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);

  // weekly leaderboard (for montage + close-up)
  const [weekly, setWeekly] = useState<Row[]>([]);
  const [weekKey, setWeekKey] = useState(getISOWeekKey());
  const [loadingWeekly, setLoadingWeekly] = useState(true);

  const [page, setPage] = useState(1);

  useEffect(() => {
    const t = setInterval(() => setWeekKey(getISOWeekKey()), 60 * 60 * 1000);
    return () => clearInterval(t);
  }, []);

  // ---- fetch OVERALL (top 100) ----
  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        const res = await api.get<any>("/leaderboard");
        let data: Row[] = [];
        if (Array.isArray(res.data)) data = res.data;
        else if (Array.isArray(res.data?.data)) data = res.data.data;

        const normalized = (data || [])
          .map((r: any) => ({
            id: Number(r.id),
            name: r.name ?? r.full_name ?? `User #${r.id}`,
            full_name: r.full_name ?? r.name,
            points: Number(r.points || 0),
            avatar_url:
              r.avatar_url ??
              `https://ui-avatars.com/api/?name=${encodeURIComponent(r.full_name ?? r.name ?? "User")}&background=0B2E6F&color=fff`,
          }))
          .sort((a, b) => b.points - a.points)
          .slice(0, 100);

        setRows(normalized);
        setPage(1);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  useEffect(() => {
    (async () => {
      try {
        setLoadingWeekly(true);
        const res = await api.get<any>("/leaderboard/weekly", {
          params: { _week: weekKey }
        });

        console.log('Weekly API Response:', res.data); // Debug

        // FIX: Handle new response structure
        let data: Row[] = [];
        if (res.data && res.data.data && Array.isArray(res.data.data)) {
          data = res.data.data; // New structure: { data: [...], meta: {...} }
        } else if (Array.isArray(res.data)) {
          data = res.data; // Old structure (fallback)
        }

        console.log('Extracted weekly data:', data); // Debug

        const normalized = (data || [])
          .map((r: any) => ({
            id: Number(r.id),
            name: r.name ?? r.full_name ?? `User #${r.id}`,
            full_name: r.full_name ?? r.name,
            points: Number(r.points || 0),
            avatar_url: r.avatar_url ?? `https://ui-avatars.com/api/?name=${encodeURIComponent(r.full_name ?? r.name ?? "User")}&background=ff4c60&color=fff`,
          }))
          .sort((a, b) => b.points - a.points)
          .slice(0, 20);

        setWeekly(normalized);
      } catch (error) {
        console.error('Error fetching weekly leaderboard:', error);
        setWeekly([]);
      } finally {
        setLoadingWeekly(false);
      }
    })();
  }, [weekKey]);


  // derived
  const top5 = rows.slice(0, 5);
  const sixToTen = rows.slice(5, 10);
  const rest = rows.slice(10);

  // pagination for 11+
  const totalPages = Math.max(1, Math.ceil(rest.length / PAGE_SIZE));
  const pageRows = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return rest.slice(start, start + PAGE_SIZE);
  }, [rest, page]);
  const startRank = 11 + (page - 1) * PAGE_SIZE;

  const next = () => setPage((p) => Math.min(totalPages, p + 1));
  const prev = () => setPage((p) => Math.max(1, p - 1));

  return (
    <>
      <Header />
      
      {/* Chat Bot Bubble */}
      <ChatBot />

      {/* HERO + CLOSE-UP TOP 3 (weekly) */}
      <section
        className="pt-24 pb-12 text-white relative"
        style={{ background: "linear-gradient(to right, #B91C1C, #000000)" }}
      >
        <div className="mx-auto max-w-7xl px-4">
          <div className="flex flex-col lg:flex-row items-center gap-10">
            <div className="flex-1">
              <h1 className="text-4xl lg:text-5xl font-extrabold leading-tight">
                Leaderboard — HPZ Crew
              </h1>
              <p className="mt-4 text-red-200 max-w-xl">
                Lihat peringkat teratas. Kumpulkan poin dari challenge, naikkan posisi,
                dan rebut juara!
              </p>

              <div className="mt-8 flex gap-4">
                <a
                  href="/campaigns"
                  className="rounded-lg bg-error text-red-700 px-6 py-3 font-semibold shadow hover:bg-slate-100"
                >
                  Ikuti Challenge
                </a>
                <a
                  href="#ranking"
                  className="rounded-lg border border-white text-white px-6 py-3 font-semibold hover:bg-white/10"
                >
                  Lihat Peringkat
                </a>
              </div>
            </div>

            {/* CLOSE-UP TOP 3 (overall winners) */}
            <div className="flex w-full justify-end">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 w-fit">
                {rows.slice(0, 3).map((p, i) => {
                  const rank = i + 1;
                  const tier = tierFromPoints(p.points);
                  const theme = tierBadge[tier];
                  return (
                    <div
                      key={p.id}
                      className={`relative overflow-hidden rounded-2xl bg-white shadow-lg ring-1 ring-white/40 ${theme.glow}`}
                    >
                      <div className="relative z-[1] p-5 flex items-center gap-4">
                        <div className={`relative h-14 w-14 shrink-0 rounded-full ${theme.iconBg} p-0.5`}>
                          <img
                            src={p.avatar_url || ""}
                            alt={p.full_name || p.name}
                            className="h-full w-full rounded-full object-cover border-2 border-white"
                          />
                          <span className="absolute -top-2 -right-2 text-[10px] bg-white/90 rounded-full px-1.5 py-0.5 text-black font-bold">
                            #{rank}
                          </span>
                        </div>

                        <div className="min-w-0 flex-1">
                          <p
                            title={p.full_name || p.name}
                            className="text-[15px] font-semibold text-black leading-tight line-clamp-2"
                          >
                            {p.full_name || p.name}
                          </p>
                          <div className="mt-1 flex items-center gap-1.5">
                            <span className={`text-[10px] text-black rounded-full px-2 py-0.5 font-semibold ${theme.pill}`}>
                              {tierBadge[tier].label}
                            </span>
                          </div>
                        </div>

                        <div className="ml-auto text-right">
                          <p className="text-lg font-bold text-black">{p.points}</p>
                          <p className="text-[11px] text-black/70 -mt-1">poin</p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
          {/* MONTAGE TOP 5 (weekly) – avatars strip */}
          <div className="mt-8">
            <h3 className="text-sm font-semibold text-white/90 mb-2">
              Montase UGC Rider – Top 5 Mingguan
            </h3>
            <div className="flex items-center gap-4">
              {loadingWeekly ? (
                // Loading skeleton
                Array.from({ length: 5 }).map((_, idx) => (
                  <div
                    key={idx}
                    className="flex items-center gap-2 rounded-full bg-white/10 px-2 py-1 backdrop-blur-md"
                  >
                    <div className="h-10 w-10 rounded-full bg-white/20 animate-pulse"></div>
                    <div className="hidden sm:block">
                      <div className="h-3 w-16 bg-white/20 animate-pulse rounded"></div>
                      <div className="h-2 w-12 bg-white/20 animate-pulse rounded mt-1"></div>
                    </div>
                  </div>
                ))
              ) : (
                // Actual weekly data
                weekly.slice(0, 5).map((u, idx) => {
                  const tier = tierFromPoints(u.points);
                  const theme = tierBadge[tier];
                  return (
                    <div
                      key={u.id}
                      className="flex items-center gap-2 rounded-full bg-white/10 px-2 py-1 backdrop-blur-md"
                    >
                      <div className={`h-10 w-10 rounded-full ${theme.iconBg} p-0.5`}>
                        <img
                          src={u.avatar_url || ""}
                          alt={u.full_name || u.name}
                          className="h-full w-full rounded-full object-cover border-2 border-white"
                        />
                      </div>
                      <div className="hidden sm:block">
                        <p className="text-xs font-semibold leading-tight">{u.full_name || u.name}</p>
                        <p className="text-[10px] text-white/80 -mt-0.5">#{idx + 1} • {u.points} pts</p>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </section>

      {/* CHART: Top 5 (TOTAL) */}
      <section className="py-12 bg-slate-50">
        <div className="mx-auto max-w-7xl px-4">
          <div className="rounded-xl bg-white p-6 shadow ring-1 ring-black/5">
            <h3 className="font-semibold mb-4 text-lg text-[#0B2E6F] text-center">
              Top 5 Leaderboard (Total Poin)
            </h3>
            {top5.length === 0 ? (
              <p className="text-center text-slate-600">Belum ada data leaderboard.</p>
            ) : (
              <div className="h-[380px]">
                <Bar
                  data={{
                    labels: top5.map((l) => l.full_name || l.name || `User #${l.id}`),
                    datasets: [
                      {
                        label: "Poin",
                        data: top5.map((l) => l.points),
                        backgroundColor: (ctx: any) => {
                          const chart = ctx.chart;
                          const { ctx: canvas } = chart;
                          const g = canvas.createLinearGradient(0, 0, 600, 0);
                          g.addColorStop(0, "#B91C1C");
                          g.addColorStop(1, "#000000");
                          return g;
                        },
                        borderRadius: 6,
                      },
                    ],
                  }}
                  options={{
                    indexAxis: "y" as const,
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: { legend: { display: false } },
                    animations: { x: { duration: 1000, easing: "easeOutQuart", from: 0 } },
                    scales: {
                      x: { beginAtZero: true, ticks: { color: "#374151" }, grid: { color: "#E5E7EB" } },
                      y: { ticks: { color: "#374151" }, grid: { display: false } },
                    },
                  }}
                />
              </div>
            )}
          </div>
        </div>
      </section>

      {/* RANK 6–10 (TOTAL) */}
      <section className="pb-6">
        <div className="mx-auto max-w-7xl px-4">
          <div className="rounded-2xl overflow-hidden bg-white shadow ring-1 ring-black/5">
            <div
              className="px-4 sm:px-6 py-3 text-white font-semibold"
              style={{ background: "linear-gradient(to right, #B91C1C, #000000)" }}
            >
              Ranking 6–10 (Total)
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead className="bg-slate-50 text-slate-600">
                  <tr>
                    {["#", "Pengguna", "Poin", "Tier"].map((h) => (
                      <th key={h} className="px-4 py-3 text-left">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.length < 6 ? (
                    <tr>
                      <td colSpan={4} className="px-4 py-4 text-slate-600">Belum ada data.</td>
                    </tr>
                  ) : (
                    rows.slice(5, 10).map((r, i) => {
                      const rank = 6 + i;
                      const tier = tierFromPoints(r.points);
                      const theme = tierBadge[tier];
                      return (
                        <tr key={r.id} className="border-t border-slate-100 hover:bg-slate-50/60">
                          <td className="px-4 py-3 font-semibold text-[#0B2E6F]">{rank}</td>
                          <td className="px-4 py-3 font-semibold text-[#0B2E6F]">{r.full_name || r.name}</td>
                          <td className="px-4 py-3">
                            <span className="inline-flex items-center rounded-full bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 border border-black/5">
                              {r.points} pts
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${theme.pill}`}>
                              {theme.label}
                            </span>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>

      {/* LIST RANKING 11+ (TOTAL) with ANIMATED row accents by tier */}
      <section id="ranking" className="pb-16">
        <div className="mx-auto max-w-7xl px-4">
          <h2 className="text-2xl font-bold text-[#0B2E6F] mb-4">Peringkat Lainnya</h2>

          {loading && (
            <div className="space-y-4">
              <div className="h-20 rounded-2xl bg-white/60 animate-pulse ring-1 ring-black/5" />
              <div className="h-64 rounded-2xl bg-white/60 animate-pulse ring-1 ring-black/5" />
            </div>
          )}

          {!loading && rows.length > 0 && (
            <div className="rounded-2xl bg-white shadow-sm ring-1 ring-black/5 overflow-hidden">
              <div className="flex items-center justify-between border-b border-slate-100 px-4 sm:px-6 py-3">
                <p className="text-xs text-slate-500">
                  Menampilkan {startRank}–{Math.min(startRank + PAGE_SIZE - 1, rows.length)} dari {rows.length}
                </p>
                <span className="rounded-full bg-red-50 px-2 py-0.5 text-[11px] font-semibold text-red-700">
                  Mode Tabel (11+)
                </span>
              </div>

              <div className="hidden sm:block overflow-x-auto">
                <table className="min-w-full text-sm">
                  <thead className="sticky top-0 z-10">
                    <tr className="text-slate-600">
                      {["#", "Pengguna", "Poin", "Tier"].map((h) => (
                        <th key={h} className="bg-slate-50 px-4 py-3 text-left">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {pageRows.map((r, idx) => {
                      const rank = startRank + idx;
                      const tier = tierFromPoints(r.points);
                      const theme = tierBadge[tier];
                      return (
                        <tr
                          key={r.id}
                          className={`border-t border-slate-100 group ${tier !== "none" ? "relative" : ""
                            }`}
                        >
                          {/* animated left accent by tier */}
                          {tier !== "none" && (
                            <td className="p-0 w-1">
                              <div
                                className={`h-full w-1 ${theme.iconBg.replace("bg-", "bg-")} animate-[pulse_2.5s_ease-in-out_infinite]`}
                              />
                            </td>
                          )}
                          <td className="px-4 py-3 font-semibold text-[#0B2E6F]">{rank}</td>
                          <td className="px-4 py-3 font-semibold text-[#0B2E6F]">{r.full_name || r.name}</td>
                          <td className="px-4 py-3">
                            <span className="inline-flex items-center rounded-full bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 border border-black/5">
                              {r.points} pts
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${theme.pill}`}>
                              {theme.label}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Mobile Cards */}
              <div className="p-3 space-y-3 sm:hidden">
                {pageRows.map((r, idx) => {
                  const tier = tierFromPoints(r.points);
                  const theme = tierBadge[tier];
                  return (
                    <div
                      key={r.id}
                      className={`flex items-center justify-between rounded-xl border border-slate-200 bg-white p-3 ${theme.glow}`}
                    >
                      <div className="flex items-center gap-3">
                        <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-sm font-semibold">
                          {startRank + idx}
                        </span>
                        <div>
                          <p className="text-[15px] font-semibold text-[#0B2E6F]">{r.full_name || r.name}</p>
                          <span className={`mt-0.5 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${theme.pill}`}>
                            {theme.label}
                          </span>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-base font-bold text-[#0B2E6F]">{r.points}</p>
                        <p className="text-[11px] text-slate-500">poin</p>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Pagination */}
              <div className="flex items-center justify-between border-t border-slate-100 px-4 sm:px-6 py-3">
                <button onClick={prev} disabled={page === 1} className="rounded-lg border px-3 py-1.5 text-sm hover:bg-slate-50 disabled:opacity-50">
                  ← Sebelumnya
                </button>
                <div className="hidden sm:flex items-center gap-1">
                  {Array.from({ length: totalPages }).map((_, i) => {
                    const n = i + 1;
                    const active = n === page;
                    return (
                      <button
                        key={n}
                        onClick={() => setPage(n)}
                        className={`h-8 w-8 rounded-md text-sm ${active ? "bg-[#0B2E6F] text-white shadow" : "border text-slate-700 hover:bg-slate-50"}`}
                      >
                        {n}
                      </button>
                    );
                  })}
                </div>
                <button onClick={next} disabled={page === totalPages} className="rounded-lg border px-3 py-1.5 text-sm hover:bg-slate-50 disabled:opacity-50">
                  Selanjutnya →
                </button>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* CTA */}
      <section className="pb-20">
        <div className="mx-auto max-w-7xl px-4">
          <div
            className="rounded-2xl p-6 md:p-8 text-white text-center shadow-lg"
            style={{ background: "linear-gradient(135deg,#B91C1C,#000000)" }}
          >
            <h3 className="text-2xl md:text-3xl font-extrabold">Siap jadi Bintang Leaderboard berikutnya?!</h3>
            <p className="mt-2 text-red-200">Upload video lo sekarang dan kumpulkan poinnya!</p>
            <a
              href="/campaigns"
              className="mt-5 inline-block rounded-xl bg-white text-red px-6 py-3 font-semibold hover:bg-red-50"
            >
              Upload Konten Challenge
            </a>
          </div>
        </div>
      </section>
    </>
  );
}