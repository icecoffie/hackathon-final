import React, { useEffect, useMemo, useState, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";
import Header from "../Header";
import { motion, AnimatePresence } from 'framer-motion';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faComments,
  faTimes,
  faPaperPlane,
} from '@fortawesome/free-solid-svg-icons';

const RAW_API = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");
const API = /\/api$/.test(RAW_API) ? RAW_API : `${RAW_API}/api`;
const API_ORIGIN = RAW_API.replace(/\/api$/, "");

const toAbs = (u?: string | null) => {
    if (!u) return "";
    if (/^https?:\/\//i.test(u)) return u;
    if (u.startsWith("/")) return API_ORIGIN + u;
    return `${API_ORIGIN}/${u}`;
};

const CAMPAIGNS_URL = `${API}/campaigns`;
const CAMPAIGN_DETAIL_URL = (id: number) => `${API}/campaigns/${id}`;

type Challenge = {
    id: number;
    campaign_id: number;
    name: string;
    type: string;
    start_at?: string;
    end_at?: string;
    base_points?: number;
    status: string;
};

type Campaign = {
    id: number;
    name: string;
    description?: string;
    status: string; // 'active' | 'upcoming' | 'draft' | etc
    image_url?: string;
    banner_url?: string;
    start_date?: string;
    end_date?: string;
    challenges_count?: number;
    challenges?: Challenge[];
};

type CampaignDetail = Campaign & { challenges: Challenge[] };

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
          text: 'Halo! Saya HPZ Crew Assistant 🤖\nAda yang bisa saya bantu seputar campaign dan challenge HPZ Crew?',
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

const CampaignsPage: React.FC = () => {
    const [campaigns, setCampaigns] = useState<Campaign[]>([]);
    const [loading, setLoading] = useState(true);
    const [err, setErr] = useState<string | null>(null);

    // UI helpers
    const [query, setQuery] = useState("");
    const [status, setStatus] = useState<"active" | "all">("active");
    const [detailOpen, setDetailOpen] = useState(false);
    const [detail, setDetail] = useState<CampaignDetail | null>(null);
    const [loadingDetail, setLoadingDetail] = useState(false);

    const navigate = useNavigate();

    useEffect(() => {
        (async () => {
            try {
                setLoading(true);
                setErr(null);
                const res = await axios.get<Campaign[] | { data?: Campaign[] }>(CAMPAIGNS_URL, {
                    headers: { Accept: "application/json" },
                });
                const list = Array.isArray(res.data) ? res.data : (res.data as any)?.data ?? [];
                setCampaigns(list);
            } catch (e: any) {
                setErr(e?.message ?? "Gagal memuat campaign");
            } finally {
                setLoading(false);
            }
        })();
    }, []);

    const filtered = useMemo(() => {
        let list = campaigns.slice();
        if (status === "active") list = list.filter((c) => c.status === "active");
        if (query.trim()) {
            const q = query.toLowerCase();
            list = list.filter(
                (c) =>
                    c.name?.toLowerCase().includes(q) ||
                    c.description?.toLowerCase().includes(q)
            );
        }
        return list;
    }, [campaigns, status, query]);

    const openDetail = async (id: number) => {
        try {
            setDetailOpen(true);
            setLoadingDetail(true);
            const res = await axios.get<CampaignDetail>(CAMPAIGN_DETAIL_URL(id), {
                headers: { Accept: "application/json" },
            });
            setDetail(res.data);
        } catch (e) {
            setDetail(null);
        } finally {
            setLoadingDetail(false);
        }
    };

    const closeDetail = () => {
        setDetailOpen(false);
        setDetail(null);
    };

    const badge = (s: string) => {
        const map: Record<string, string> = {
            active: "bg-green-50 text-emerald-700",
            upcoming: "bg-amber-50 text-amber-700",
            draft: "bg-slate-100 text-slate-700",
        };
        return map[s] || "bg-slate-100 text-slate-700";
    };

    return (
        <div className="min-h-screen flex flex-col bg-white">
            <Header />

            {/* Chat Bot Bubble */}
            <ChatBot />

            {/* Compact hero (tanpa banyak ruang kosong) */}
            <section
                className="pt-24 pb-10 text-white"
                style={{ background: "linear-gradient(to right, #B91C1C, #000000)" }}
            >
                <div className="mx-auto max-w-7xl px-4">
                    <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
                        <div>
                            <h1 className="text-3xl md:text-4xl font-extrabold">Campaign Aktif</h1>
                            <p className="text-red-200 mt-1">
                                Ikuti campaign yang sedang berjalan dan kumpulkan poin.
                            </p>
                        </div>

                        {/* Controls */}
                        <div className="flex w-full md:w-auto items-center gap-2">
                            <div className="relative flex-1 md:w-72">
                                <input
                                    value={query}
                                    onChange={(e) => setQuery(e.target.value)}
                                    placeholder="Cari campaign…"
                                    className="w-full h-11 rounded-lg px-4 text-sm text-slate-900 placeholder:text-slate-400 outline-none border border-white/30 bg-white/90"
                                />
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* List grid */}
            <section className="py-10">
                <div className="mx-auto max-w-7xl px-4">
                    {/* Status/error/skeleton */}
                    {err && (
                        <div className="rounded-xl border border-dashed p-6 text-center text-red-600">
                            {err}
                        </div>
                    )}
                    {loading && (
                        <div
                            className="grid gap-6"
                            style={{ gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))" }}
                        >
                            {Array.from({ length: 6 }).map((_, i) => (
                                <div key={i} className="h-64 rounded-xl bg-slate-100 animate-pulse" />
                            ))}
                        </div>
                    )}

                    {!loading && filtered.length === 0 && !err && (
                        <div className="rounded-xl border border-dashed p-10 text-center text-slate-600">
                            Tidak ada campaign {status === "active" ? "aktif" : ""} yang cocok.
                        </div>
                    )}

                    {!loading && filtered.length > 0 && (
                        <div
                            className="grid gap-6"
                            style={{ gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))" }}
                        >
                            {filtered.map((c) => (
                                <article
                                    key={c.id}
                                    className="group relative overflow-hidden rounded-2xl border bg-white shadow transition hover:shadow-lg"
                                >
                                    {/* Banner */}
                                    <div className="relative h-40 w-full overflow-hidden">
                                        {c.image_url || c.banner_url ? (
                                            <img
                                                src={toAbs(c.image_url || c.banner_url)}
                                                alt={c.name}
                                                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                                                loading="lazy"
                                            />
                                        ) : (
                                            <div className="h-full w-full bg-gradient-to-r from-red-700 to-black" />
                                        )}
                                        {/* subtle red overlay */}
                                        <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
                                        <span
                                            className={`absolute left-3 top-3 inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-semibold ${badge(
                                                c.status
                                            )} backdrop-blur`}
                                        >
                                            {c.status}
                                        </span>
                                    </div>

                                    {/* Body */}
                                    <div className="p-5">
                                        <h3 className="text-[16px] font-semibold text-slate-900 line-clamp-2">
                                            {c.name}
                                        </h3>
                                        {c.description && (
                                            <p className="mt-1 text-sm text-slate-600 line-clamp-2">
                                                {c.description}
                                            </p>
                                        )}

                                        <div className="mt-4 flex items-center justify-between text-xs text-slate-600">
                                            <div className="flex items-center gap-3">
                                                <span>
                                                    Challenge: <b>{c.challenges_count ?? c.challenges?.length ?? 0}</b>
                                                </span>
                                                {c.start_date && c.end_date && (
                                                    <span className="hidden sm:inline">
                                                        {new Date(c.start_date).toLocaleDateString("id-ID")} –{" "}
                                                        {new Date(c.end_date).toLocaleDateString("id-ID")}
                                                    </span>
                                                )}
                                            </div>

                                            <div className="flex items-center gap-2">
                                                <button
                                                    onClick={() => openDetail(c.id)}
                                                    className="rounded-md border text-red px-3 py-1.5 font-semibold hover:bg-slate-50"
                                                >
                                                    Lihat
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                </article>
                            ))}
                        </div>
                    )}
                </div>
            </section>

            {/* Modal detail */}
            {detailOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
                    <div className="bg-white rounded-xl shadow-xl max-w-2xl w-full overflow-hidden flex flex-col max-h-[90vh]">

                        {/* Header / Banner */}
                        <div className="relative flex-shrink-0">
                            {detail?.image_url || detail?.banner_url ? (
                                <img
                                    src={toAbs(detail?.image_url || detail?.banner_url)}
                                    alt={detail?.name || "Campaign"}
                                    className="h-48 w-full object-cover"
                                />
                            ) : (
                                <div className="h-48 w-full bg-gradient-to-r from-red-700 to-black" />
                            )}

                            <button
                                onClick={closeDetail}
                                className="absolute right-3 top-3 rounded-full bg-white/90 px-3 py-1 text-xs font-semibold shadow hover:bg-white"
                            >
                                ✕
                            </button>
                        </div>

                        {/* Isi konten yang bisa di-scroll */}
                        <div className="flex-1 overflow-y-auto p-5">
                            <h3 className="text-xl font-bold text-slate-900">
                                {detail?.name || "Campaign"}
                            </h3>
                            {detail?.description && (
                                <p className="mt-1 text-sm text-slate-600">{detail.description}</p>
                            )}

                            <div className="mt-4">
                                <h4 className="text-sm font-semibold text-slate-800">Daftar Challenge</h4>

                                {loadingDetail ? (
                                    <div className="mt-3 text-sm text-slate-500">Memuat detail…</div>
                                ) : (detail?.challenges?.length ?? 0) === 0 ? (
                                    <div className="mt-3 text-sm text-slate-500">Belum ada challenge.</div>
                                ) : (
                                    <ul className="mt-3 space-y-3">
                                        {detail!.challenges.map((ch) => (
                                            <li key={ch.id} className="rounded-lg border p-3">
                                                <div className="flex items-start justify-between gap-3">
                                                    <div>
                                                        <div className="font-semibold text-slate-900">{ch.name}</div>
                                                        <div className="mt-1 text-xs text-slate-600">
                                                            {ch.type === "one_off"
                                                                ? "Note : 1x submit"
                                                                : `${ch.start_at
                                                                    ? new Date(ch.start_at).toLocaleDateString("id-ID")
                                                                    : "-"} — ${ch.end_at
                                                                        ? new Date(ch.end_at).toLocaleDateString("id-ID")
                                                                        : "-"
                                                                }`}
                                                        </div>
                                                        {ch.type !== "one_off" && (
                                                            <div className="mt-2 text-xs text-slate-600">
                                                                Tipe: <b>{ch.type}</b>
                                                            </div>
                                                        )}

                                                    </div>

                                                    <div className="flex flex-col items-end gap-2 text-right">
                                                        <div className="text-[13px] font-medium text-slate-600">
                                                            <span className="font-semibold text-emerald-700">
                                                                {ch.base_points ?? 0}
                                                            </span>{" "}
                                                            point
                                                        </div>

                                                        <button
                                                            onClick={() => {
                                                                const token = localStorage.getItem("token");
                                                                if (!token) {
                                                                    navigate("/auth/signin", {
                                                                        state: { redirect: `/challenge/${ch.id}/submit` },
                                                                    });
                                                                    return;
                                                                }
                                                                setDetailOpen(false);
                                                                navigate(`/challenge/${ch.id}/submit`);
                                                            }}
                                                            disabled={ch.status !== "active"}
                                                            className="rounded-md bg-gradient-to-r from-red to-black px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50"
                                                            title={
                                                                ch.status !== "active"
                                                                    ? "Challenge belum aktif"
                                                                    : "Ikut Challenge ini"
                                                            }
                                                        >
                                                            Lihat
                                                        </button>
                                                    </div>

                                                </div>
                                            </li>
                                        ))}
                                    </ul>
                                )}
                            </div>
                        </div>

                        {/* Footer tombol tutup */}
                        <div className="flex-shrink-0 border-t p-4">
                            <button
                                onClick={closeDetail}
                                className="w-full rounded-lg bg-red-700 px-4 py-2 text-sm font-semibold text-white hover:bg-red-800"
                            >
                                Tutup
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default CampaignsPage;