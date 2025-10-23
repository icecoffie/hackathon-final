import React, { useEffect, useMemo, useState, useRef } from 'react';
import axios from 'axios';
import { motion, AnimatePresence } from 'framer-motion';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faComments,
  faTimes,
  faPaperPlane,
  faStar,
  faCoins,
  faBox,
} from '@fortawesome/free-solid-svg-icons';

/** ===== Types ===== */
type Category = { id: number; name: string };
type Reward = {
  id: number;
  title: string;
  image_url?: string | null;
  points_cost: number;
  stock?: number | null;
  category_id?: number | null;
  category_name?: string | null;
  description?: string | null;
};

/** ===== Helpers ===== */
type MaybePaginated<T> = T[] | { data: T[] };
const normalize = <T,>(d: MaybePaginated<T>): T[] => (Array.isArray(d) ? d : (d as any)?.data ?? []);

const RAW_API = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');
const VITE_API_URL = /\/api$/.test(RAW_API) ? RAW_API : `${RAW_API}/api`;
const API_ORIGIN = RAW_API.replace(/\/api$/, '');
const STORAGE = (import.meta.env.VITE_STORAGE_URL || '').replace(/\/$/, '');

const asImageUrl = (u?: string | null) => {
  if (!u) return null;
  if (/^https?:\/\//i.test(u)) return u;
  const base = STORAGE || API_ORIGIN;
  return `${base}/${u.replace(/^\//, '')}`;
};

type MeResponse = { user: { id: number; full_name: string; total_points: number } };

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
          text: 'Halo! Saya HPZ Crew Assistant 🤖\nAda yang bisa saya bantu seputar rewards dan penukaran poin HPZ Crew?',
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

/** ===== Reward Card ===== */
const RewardCard: React.FC<{
  item: Reward;
  onRedeem: (id: number) => Promise<void>;
  onViewDetail: (item: Reward) => void;
  busy?: boolean;
}> = ({ item, onRedeem, onViewDetail, busy }) => {
  return (
    <article className="group relative overflow-hidden rounded-2xl border bg-white shadow transition hover:shadow-lg cursor-pointer">
      {/* Banner - Clickable untuk lihat detail */}
      <div 
        className="relative h-40 w-full overflow-hidden"
        onClick={() => onViewDetail(item)}
      >
        {item.image_url ? (
          <img
            src={asImageUrl(item.image_url) || undefined}
            alt={item.title}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
            loading="lazy"
          />
        ) : (
          <div className="h-full w-full bg-gradient-to-r from-red-700 to-black" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
        <span className="absolute left-3 top-3 inline-flex items-center rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-semibold text-red-700 backdrop-blur">
          {item.points_cost} pts
        </span>
        {typeof item.stock === 'number' && (
          <span className="absolute right-3 top-3 inline-flex items-center rounded-full bg-slate-50/90 px-2.5 py-1 text-[11px] font-semibold text-slate-700 backdrop-blur border border-black/5">
            Stok: {item.stock}
          </span>
        )}
      </div>

      {/* Body */}
      <div className="p-5">
        <h3 
          className="text-[16px] font-semibold text-slate-900 line-clamp-2 hover:text-red-700 transition-colors cursor-pointer"
          onClick={() => onViewDetail(item)}
        >
          {item.title}
        </h3>
        {item.description && (
          <p className="mt-1 text-sm text-slate-600 line-clamp-2">
            {item.description}
          </p>
        )}

        <div className="mt-4 flex items-center justify-between">
          <span className="inline-flex items-center rounded-full bg-red-50 px-2.5 py-1 text-[11px] font-semibold text-red-700 border border-black/5">
            {item.category_name || 'Reward'}
          </span>
          <div className="flex gap-2">
            <button
              onClick={() => onViewDetail(item)}
              className="rounded-md border border-gray-300 px-3 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50 transition-colors"
              title="Lihat detail reward"
            >
              Detail
            </button>
            <button
              disabled={busy || (typeof item.stock === 'number' && item.stock <= 0)}
              onClick={() => onRedeem(item.id)}
              className="rounded-md bg-gradient-to-r from-red to-black px-3 py-1.5 text-xs font-semibold text-white shadow-sm hover:opacity-95 disabled:opacity-50 transition-colors"
              title="Redeem reward ini"
            >
              Redeem
            </button>
          </div>
        </div>
      </div>
    </article>
  );
};

/** ===== Modal Detail Reward ===== */
const RewardDetailModal: React.FC<{
  item: Reward | null;
  isOpen: boolean;
  onClose: () => void;
  onRedeem: (id: number) => Promise<void>;
  userPoints?: number;
  busy?: boolean;
}> = ({ item, isOpen, onClose, onRedeem, userPoints, busy }) => {
  if (!item) return null;

  const canRedeem = userPoints && userPoints >= item.points_cost && (typeof item.stock !== 'number' || item.stock > 0);

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm"
            onClick={onClose}
          />
          
          {/* Modal */}
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
          >
            <div 
              className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-hidden flex flex-col"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Header dengan gambar */}
              <div className="relative">
                {item.image_url ? (
                  <img
                    src={asImageUrl(item.image_url) || undefined}
                    alt={item.title}
                    className="w-full h-64 object-cover"
                  />
                ) : (
                  <div className="w-full h-64 bg-gradient-to-r from-red-700 to-black" />
                )}
                
                {/* Close button */}
                <button
                  onClick={onClose}
                  className="absolute top-4 right-4 w-8 h-8 bg-white/90 rounded-full flex items-center justify-center text-gray-700 hover:bg-white transition-colors shadow-lg"
                >
                  <FontAwesomeIcon icon={faTimes} className="text-sm" />
                </button>

                {/* Points badge */}
                <div className="absolute top-4 left-4 bg-white/90 backdrop-blur rounded-full px-3 py-1.5 flex items-center gap-2 shadow-lg">
                  <FontAwesomeIcon icon={faCoins} className="text-yellow-500 text-sm" />
                  <span className="text-sm font-bold text-gray-800">{item.points_cost} points</span>
                </div>

                {/* Stock badge */}
                {typeof item.stock === 'number' && (
                  <div className="absolute top-16 left-4 bg-white/90 backdrop-blur rounded-full px-3 py-1.5 flex items-center gap-2 shadow-lg">
                    <FontAwesomeIcon icon={faBox} className="text-blue-500 text-sm" />
                    <span className="text-sm font-medium text-gray-800">
                      Stok: {item.stock}
                    </span>
                  </div>
                )}
              </div>

              {/* Content */}
              <div className="flex-1 overflow-y-auto p-6">
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <h2 className="text-2xl font-bold text-gray-900 mb-2">{item.title}</h2>
                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center rounded-full bg-red-100 px-3 py-1 text-sm font-medium text-red-800">
                        {item.category_name || 'Reward'}
                      </span>
                      {userPoints && (
                        <span className={`inline-flex items-center rounded-full px-3 py-1 text-sm font-medium ${
                          userPoints >= item.points_cost 
                            ? 'bg-green-100 text-green-800' 
                            : 'bg-orange-100 text-orange-800'
                        }`}>
                          <FontAwesomeIcon icon={faStar} className="mr-1 text-xs" />
                          Poin kamu: {userPoints}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Description */}
                {item.description && (
                  <div className="mb-6">
                    <h3 className="text-lg font-semibold text-gray-900 mb-3">Deskripsi Reward</h3>
                    <p className="text-gray-700 leading-relaxed whitespace-pre-line">
                      {item.description}
                    </p>
                  </div>
                )}

                {/* Requirements */}
                <div className="bg-gray-50 rounded-lg p-4 mb-6">
                  <h3 className="font-semibold text-gray-900 mb-3">Syarat Penukaran</h3>
                  <ul className="space-y-2 text-sm text-gray-700">
                    <li className="flex items-center gap-2">
                      <div className={`w-2 h-2 rounded-full ${userPoints && userPoints >= item.points_cost ? 'bg-green-500' : 'bg-red-500'}`} />
                      Minimal {item.points_cost} poin
                    </li>
                    {typeof item.stock === 'number' && (
                      <li className="flex items-center gap-2">
                        <div className={`w-2 h-2 rounded-full ${item.stock > 0 ? 'bg-green-500' : 'bg-red-500'}`} />
                        Stok tersedia: {item.stock} unit
                      </li>
                    )}
                    <li className="flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full bg-blue-500" />
                      Akun HPZ Crew aktif
                    </li>
                  </ul>
                </div>
              </div>

              {/* Footer dengan action buttons */}
              <div className="border-t border-gray-200 p-6 bg-gray-50">
                <div className="flex gap-3">
                  <button
                    onClick={onClose}
                    className="flex-1 py-3 px-4 border border-gray-300 rounded-xl font-semibold text-gray-700 hover:bg-white transition-colors"
                  >
                    Tutup
                  </button>
                  <button
                    disabled={busy || !canRedeem}
                    onClick={() => onRedeem(item.id)}
                    className="flex-1 py-3 px-4 bg-gradient-to-r from-red to-black rounded-xl font-semibold text-white hover:opacity-95 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2"
                  >
                    {busy ? (
                      <>
                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                        Memproses...
                      </>
                    ) : (
                      <>
                        <FontAwesomeIcon icon={faCoins} />
                        Tukar {item.points_cost} Poin
                      </>
                    )}
                  </button>
                </div>
                
                {userPoints && userPoints < item.points_cost && (
                  <p className="text-center text-orange-600 text-sm mt-3">
                    ❌ Poin kamu belum cukup. Butuh {item.points_cost - userPoints} poin lagi.
                  </p>
                )}
                
                {typeof item.stock === 'number' && item.stock <= 0 && (
                  <p className="text-center text-red-600 text-sm mt-3">
                    ❌ Stok reward sudah habis
                  </p>
                )}
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};

/** ===== Page ===== */
const Rewards: React.FC = () => {
  const [categories, setCategories] = useState<Category[]>([]);
  const [rewards, setRewards] = useState<Reward[]>([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);
  const [me, setMe] = useState<MeResponse['user'] | null>(null);

  // filters
  const [selectedCategory, setSelectedCategory] = useState<string>('Semua');
  const [minPoints, setMinPoints] = useState<number | ''>('');
  const [maxPoints, setMaxPoints] = useState<number | ''>('');
  const [sort, setSort] = useState<'points_asc' | 'points_desc' | null>(null);

  // mobile sheets
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [isCategoryOpen, setIsCategoryOpen] = useState(false);

  // redeem state
  const [redeemingId, setRedeemingId] = useState<number | null>(null);

  // modal detail state
  const [selectedReward, setSelectedReward] = useState<Reward | null>(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);

  const priceInput =
    'h-11 w-full rounded-xl border border-gray-300 px-3 text-sm placeholder:text-gray-400 focus:border-[#053F8C] focus:outline-none focus:ring-2 focus:ring-[#053F8C]/20';
  const sortBtn = (active: boolean) =>
    [
      'h-11 rounded-full border px-4 font-medium transition',
      active
        ? 'bg-[#053F8C] text-white border-[#053F8C]'
        : 'bg-white text-gray-700 border-gray-300 active:scale-[0.99]',
    ].join(' ');

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) return;
    let alive = true;
    (async () => {
      try {
        const res = await axios.get<MeResponse>(`${VITE_API_URL}/me`, {
          headers: { Accept: 'application/json', Authorization: `Bearer ${token}` },
        });
        if (alive) setMe(res.data.user);
      } catch {
      }
    })();
    return () => { alive = false; };
  }, []);

  /** Fetch categories */
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        setErr(null);
        const res = await axios.get<MaybePaginated<Category>>(`${VITE_API_URL}/rewards/categories`, {
          headers: { Accept: 'application/json' },
        });
        const list = normalize(res.data)
          .filter((c) => !!c?.name)
          .map((c) => ({ id: c.id, name: c.name.trim() }));
        if (alive) setCategories(list);
      } catch (e: any) {
        if (alive) setErr(e?.message ?? 'Gagal memuat kategori rewards');
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  /** Selected params */
  const selectedCategoryId = useMemo(() => {
    if (selectedCategory === 'Semua') return undefined;
    const found = categories.find((c) => c.name === selectedCategory);
    return found?.id ?? undefined;
  }, [selectedCategory, categories]);

  const activeFilterCount = useMemo(() => {
    let n = 0;
    if (minPoints !== '' || maxPoints !== '') n++;
    if (sort) n++;
    return n;
  }, [minPoints, maxPoints, sort]);

  /** Fetch rewards (when filters change) */
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        setLoading(true);
        setErr(null);
        const params: any = {};
        if (selectedCategoryId) params.category_id = selectedCategoryId;
        if (minPoints !== '') params.min_points = Number(minPoints);
        if (maxPoints !== '') params.max_points = Number(maxPoints);
        if (sort) params.sort = sort;

        const res = await axios.get<MaybePaginated<Reward>>(`${VITE_API_URL}/rewards`, {
          params,
          headers: { Accept: 'application/json' },
        });
        const list = normalize(res.data);
        if (!alive) return;

        let items = list.slice();
        if (sort === 'points_asc') items.sort((a, b) => a.points_cost - b.points_cost);
        if (sort === 'points_desc') items.sort((a, b) => b.points_cost - a.points_cost);

        setRewards(items);
      } catch (e: any) {
        if (alive) setErr(e?.message ?? 'Gagal memuat rewards');
        setRewards([]);
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [selectedCategoryId, minPoints, maxPoints, sort]);

  /** Actions */
  const resetFilter = () => {
    setMinPoints('');
    setMaxPoints('');
    setSort(null);
  };
  const refetchMe = async () => {
    const token = localStorage.getItem('token');
    if (!token) return;
    const res = await axios.get<MeResponse>(`${VITE_API_URL}/me`, {
      headers: { Accept: 'application/json', Authorization: `Bearer ${token}` },
    });
    setMe(res.data.user);
  };

  const onRedeem = async (id: number) => {
    const token = localStorage.getItem('token');
    if (!token) {
      alert('Silakan login terlebih dahulu untuk menukar reward.');
      window.location.href = '/login';
      return;
    }
    try {
      setRedeemingId(id);
      await axios.post(`${VITE_API_URL}/rewards/${id}/redeem`, {}, { headers: { Accept: 'application/json', Authorization: `Bearer ${token}` } });
      await refetchMe();
      alert('Redeem berhasil! Silakan cek riwayat penukaran atau email Anda.');
      // kurangi stok lokal (kalau ada)
      const idx = rewards.findIndex((r) => r.id === id);
      if (idx >= 0 && typeof rewards[idx].stock === 'number') {
        const next = rewards.slice();
        next[idx] = { ...next[idx], stock: Math.max(0, (next[idx].stock ?? 0) - 1) };
        setRewards(next);
      }
      // Tutup modal jika terbuka
      setIsDetailModalOpen(false);
    } catch (e: any) {
      const msg = e?.response?.data?.message || e?.message || 'Redeem gagal. Coba lagi.';
      alert(msg);
    } finally {
      setRedeemingId(null);
    }
  };

  const handleViewDetail = (item: Reward) => {
    setSelectedReward(item);
    setIsDetailModalOpen(true);
  };

  const handleCloseDetail = () => {
    setIsDetailModalOpen(false);
    setSelectedReward(null);
  };

  const categoriesWithAll = useMemo(
    () => ['Semua', ...Array.from(new Set(categories.map((c) => c.name)))],
    [categories]
  );

  return (
    <div className="bg-white">
      {/* Chat Bot Bubble */}
      <ChatBot />

      {/* Reward Detail Modal */}
      <RewardDetailModal
        item={selectedReward}
        isOpen={isDetailModalOpen}
        onClose={handleCloseDetail}
        onRedeem={onRedeem}
        userPoints={me?.total_points}
        busy={redeemingId === selectedReward?.id}
      />

      {/* Compact hero ala home */}
      <section
        className="pt-24 pb-10 text-white"
        style={{ background: 'linear-gradient(to right, #B91C1C, #000000)' }}
      >
        <div className="mx-auto max-w-7xl px-4">
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div>
              <h1 className="text-3xl md:text-4xl font-extrabold">Rewards</h1>
              <p className="text-red-200 mt-1">
                Tukar poinmu dengan hadiah eksklusif{me ? ` — Poin kamu: ${me.total_points}` : ''}.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Content */}
      <section className="py-10">
        <div className="mx-auto max-w-7xl px-4 md:flex gap-6">
          {/* Sidebar kategori (desktop) */}
          <aside className="hidden md:block w-64 p-4 h-[350px] py-6 shadow-md bg-white rounded-xl sticky top-20">
            <h3 className="font-bold text-primaryBrand mb-1">KATEGORI REWARD</h3>
            <hr className="border-b-textfont" />
            {loading && categories.length === 0 ? (
              <div className="text-sm text-gray-500 mt-3">Memuat...</div>
            ) : err && categories.length === 0 ? (
              <div className="text-sm text-red-600 mt-3">Error: {err}</div>
            ) : (
              <div className="h-[250px] my-4 overflow-y-auto">
                <ul>
                  {categoriesWithAll.map((cat) => (
                    <li
                      key={cat}
                      role="button"
                      onClick={() => setSelectedCategory(cat)}
                      className={`cursor-pointer font-lato py-1 transition-colors duration-200 ${selectedCategory === cat
                        ? 'text-primaryBrand font-bold'
                        : 'text-subtleText hover:text-primaryBrand'
                        }`}
                    >
                      {cat}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </aside>

          {/* Grid rewards */}
          <main className="flex-1 w-full">
            {/* Desktop filter bar */}
            <div className="hidden md:flex items-end gap-3 mb-4">
              <div>
                <label className="block text-sm font-medium mb-1">Poin Minimum</label>
                <input
                  type="number"
                  className={`${priceInput} w-40`}
                  placeholder="Pts"
                  value={minPoints}
                  onChange={(e) => setMinPoints(e.target.value === '' ? '' : Number(e.target.value))}
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Poin Maksimum</label>
                <input
                  type="number"
                  className={`${priceInput} w-40`}
                  placeholder="Pts"
                  value={maxPoints}
                  onChange={(e) => setMaxPoints(e.target.value === '' ? '' : Number(e.target.value))}
                />
              </div>
              <div className="ml-auto flex gap-2">
                <button
                  className={sortBtn(sort === 'points_asc')}
                  onClick={() => setSort('points_asc')}
                  title="Poin terendah lebih dulu"
                >
                  Poin ↓
                </button>
                <button
                  className={sortBtn(sort === 'points_desc')}
                  onClick={() => setSort('points_desc')}
                  title="Poin tertinggi lebih dulu"
                >
                  Poin ↑
                </button>
              </div>
            </div>

            <h2 className="text-xl font-semibold mb-4">
              {selectedCategory === 'Semua' ? 'Semua Rewards' : `Rewards: ${selectedCategory}`}
            </h2>

            {loading ? (
              <div
                className="grid gap-6"
                style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))' }}
              >
                {Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="h-64 rounded-2xl bg-slate-100 animate-pulse" />
                ))}
              </div>
            ) : err ? (
              <div className="rounded-xl border border-dashed p-10 text-center text-red-600">
                {err}
              </div>
            ) : rewards.length === 0 ? (
              <div className="rounded-xl border border-dashed p-10 text-center text-slate-600">
                Belum ada rewards yang dapat diredeem.
              </div>
            ) : (
              <div
                className="grid gap-6"
                style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))' }}
              >
                {rewards.map((r) => (
                  <RewardCard 
                    key={r.id} 
                    item={r} 
                    onRedeem={onRedeem} 
                    onViewDetail={handleViewDetail}
                    busy={redeemingId === r.id} 
                  />
                ))}
              </div>
            )}
          </main>
        </div>
      </section>

      {/* ==== MOBILE SHEETS ==== */}
      {isCategoryOpen && (
        <>
          <div className="fixed inset-0 z-[80] bg-black/40" onClick={() => setIsCategoryOpen(false)} />
          <div className="fixed inset-x-0 bottom-0 z-[ ninety] rounded-t-2xl bg-white shadow-2xl">
            <div className="mx-auto max-w-xl p-4">
              <div className="mx-auto mb-3 h-1.5 w-12 rounded-full bg-gray-300" />
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-base font-semibold">Pilih Kategori</h3>
                <button
                  className="text-sm text-gray-600"
                  onClick={() => {
                    setSelectedCategory('Semua');
                    setIsCategoryOpen(false);
                  }}
                >
                  Reset
                </button>
              </div>
              <div className="max-h-[55vh] overflow-y-auto pr-1">
                <ul className="divide-y">
                  {categoriesWithAll.map((cat) => (
                    <li key={cat}>
                      <button
                        onClick={() => {
                          setSelectedCategory(cat);
                          setIsCategoryOpen(false);
                        }}
                        className={`flex w-full items-center justify-between py-3 text-left ${selectedCategory === cat ? 'text-primaryBrand font-semibold' : ''
                          }`}
                      >
                        <span>{cat}</span>
                        {selectedCategory === cat && (
                          <span className="ml-3 inline-block rounded-full bg-primaryBrand px-2 py-0.5 text-xs text-white">
                            Dipilih
                          </span>
                        )}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="mt-3 pb-4" />
            </div>
          </div>
        </>
      )}

      {isFilterOpen && (
        <>
          <div className="fixed inset-0 z-[80] bg-black/40" onClick={() => setIsFilterOpen(false)} />
          <div className="fixed inset-x-0 bottom-0 z-[ ninety] rounded-t-2xl bg-white shadow-2xl">
            <div className="mx-auto max-w-xl p-4">
              <div className="mx-auto mb-3 h-1.5 w-12 rounded-full bg-gray-300" />
              <h3 className="mb-3 text-base font-semibold">Filter</h3>

              {/* Poin */}
              <div className="mb-4">
                <div className="mb-2 font-medium">Poin</div>
                <div className="grid grid-cols-2 gap-3">
                  <input
                    inputMode="numeric"
                    pattern="[0-9]*"
                    placeholder="Pts Minimum"
                    className={priceInput}
                    value={minPoints}
                    onChange={(e) =>
                      setMinPoints(e.target.value ? Number(e.target.value.replace(/\D/g, '')) : '')
                    }
                  />
                  <input
                    inputMode="numeric"
                    pattern="[0-9]*"
                    placeholder="Pts Maksimum"
                    className={priceInput}
                    value={maxPoints}
                    onChange={(e) =>
                      setMaxPoints(e.target.value ? Number(e.target.value.replace(/\D/g, '')) : '')
                    }
                  />
                </div>
              </div>

              {/* Urutkan */}
              <div className="mb-4">
                <div className="mb-2 font-medium">Urutkan</div>
                <div className="grid grid-cols-2 gap-3">
                  <button className={sortBtn(sort === 'points_asc')} onClick={() => setSort('points_asc')}>
                    Poin Terendah
                  </button>
                  <button className={sortBtn(sort === 'points_desc')} onClick={() => setSort('points_desc')}>
                    Poin Tertinggi
                  </button>
                </div>
              </div>

              {/* Actions */}
              <div className="mt-6 grid grid-cols-2 gap-3">
                <button
                  className="h-11 rounded-xl border border-gray-300 bg-white px-4 font-medium active:scale-[0.99]"
                  onClick={resetFilter}
                >
                  Reset
                </button>
                <button
                  className="h-11 rounded-xl bg-[#053F8C] px-4 font-semibold text-white active:scale-[0.99]"
                  onClick={() => setIsFilterOpen(false)}
                >
                  Terapkan
                </button>
              </div>

              <div className="mt-3 pb-2" />
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default Rewards;