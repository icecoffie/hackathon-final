// src/pages/Pesanan.tsx
import { Link, useLocation } from 'react-router-dom';
import { useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import Header from '../Header';

const RAW_API = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');
const VITE_API_URL = /\/api$/.test(RAW_API) ? RAW_API : `${RAW_API}/api`;
const API_ORIGIN = RAW_API.replace(/\/api$/, '');           // ex: http://127.0.0.1:8000
const STORAGE = (import.meta.env.VITE_STORAGE_URL || '').replace(/\/$/, '');
const token = localStorage.getItem('token') || '';

type Redemption = {
  id: number;
  user_id: number;
  reward_id: number;
  status: 'issued' | 'used' | 'expired' | 'cancelled' | string;
  voucher_code: string;
  expires_at?: string | null;
  created_at: string;
  reward?: {
    id: number;
    title: string;
    image_url?: string | null;
    points_cost: number;
    description?: string | null;
  };
};

type MaybePaginated<T> = T[] | { data: T[] };
const normalize = <T,>(d: MaybePaginated<T>): T[] => (Array.isArray(d) ? d : (d as any)?.data ?? []);

const StatusBadge = ({ status }: { status: string }) => {
  const s = (status || '').toLowerCase();
  const map: Record<string, { bg: string; text: string; label: string; dot: string; ring: string }> = {
    issued: { bg: 'bg-emerald-50', text: 'text-emerald-700', label: 'Aktif', dot: 'bg-emerald-500', ring: 'ring-emerald-200' },
    used: { bg: 'bg-slate-100', text: 'text-slate-700', label: 'Terpakai', dot: 'bg-slate-500', ring: 'ring-slate-200' },
    expired: { bg: 'bg-amber-50', text: 'text-amber-700', label: 'Kedaluwarsa', dot: 'bg-amber-500', ring: 'ring-amber-200' },
    cancelled: { bg: 'bg-rose-50', text: 'text-rose-700', label: 'Dibatalkan', dot: 'bg-rose-500', ring: 'ring-rose-200' },
  };
  const sty = map[s] ?? { bg: 'bg-slate-100', text: 'text-slate-600', label: status || '-', dot: 'bg-slate-400', ring: 'ring-slate-200' };
  return (
    <span
      className={`relative inline-flex h-7 items-center justify-center rounded-full px-5 text-xs font-medium leading-none ${sty.bg} ${sty.text} ring-1 ${sty.ring}`}
    >
      <span className={`absolute left-2 h-2 w-2 rounded-full ${sty.dot}`} />
      {sty.label}
    </span>
  );
};

export default function Pesanan() {
  const [items, setItems] = useState<Redemption[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState('');
  const { pathname } = useLocation();

  // pagination client-side
  const [currentPage, setCurrentPage] = useState(1);
  const perPage = 10;

  // modal
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<Redemption | null>(null);

  const token = useMemo(() => localStorage.getItem('token') || '', []);
  const isActive = (to: string) => pathname === to;

  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        const headers: Record<string, string> = { Accept: 'application/json' };
        if (token) headers.Authorization = `Bearer ${token}`;

        const res = await axios.get(`${VITE_API_URL}/redemptions`, {
          headers: {
            Accept: 'application/json',
            Authorization: `Bearer ${token}`, // <-- WAJIB
          },
        });

        const raw = normalize(res.data);
        const list: Redemption[] = raw.map((r: any) => ({
          ...r,
          voucher_code: r.voucher_code ?? r.code ?? r.token ?? '',
          reward: r.reward
            ? {
                ...r.reward,
                points_cost: r.reward.points_cost ?? r.reward.points ?? r.points_spent ?? 0,
              }
            : undefined,
        }));

        list.sort((a, b) => +new Date(b.created_at) - +new Date(a.created_at));
        setItems(list);
      } catch (e) {
        console.error('Gagal ambil redemptions', e);
        setItems([]);
      } finally {
        setLoading(false);
      }
    })();
  }, [token]);

  // filter by reward title / code
  const filtered = useMemo(() => {
    const kw = q.trim().toLowerCase();
    if (!kw) return items;
    return items.filter(
      (r) => (r.reward?.title || '').toLowerCase().includes(kw) || (r.voucher_code || '').toLowerCase().includes(kw),
    );
  }, [items, q]);

  useEffect(() => setCurrentPage(1), [q]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / perPage));
  const currentData = filtered.slice((currentPage - 1) * perPage, currentPage * perPage);
  const changePage = (p: number) => {
    if (p >= 1 && p <= totalPages) setCurrentPage(p);
  };

  const asImageUrl = (u?: string | null) => {
    if (!u) return null;
    if (/^https?:\/\//i.test(u)) return u;
    const base = STORAGE || API_ORIGIN;
    return `${base}/${u.replace(/^\//, '')}`;
  };

  const openModal = (row: Redemption) => {
    setSelected(row);
    setOpen(true);
  };
  const closeModal = () => {
    setOpen(false);
    setSelected(null);
  };
  const copyCode = async () => {
    const code = selected?.voucher_code;
    if (!code) return alert('Kode tidak tersedia');
    try {
      await navigator.clipboard.writeText(code);
      alert('Kode disalin!');
    } catch {
      alert('Gagal menyalin kode.');
    }
  };

  // === Themed Sticky Bar (selaras dengan Home) ===
  const StickyTools = (
    <div className="sticky top-0 z-40">
      {/* Gradient band */}
      <div
        className="w-full"
        style={{ background: 'linear-gradient(to right, #B91C1C, #000000)' }}
      >
        <div className="mx-auto max-w-7xl px-4 py-6">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <h1 className="text-2xl md:text-3xl font-extrabold text-white">Riwayat Penukaran</h1>
              <p className="text-white text-sm">Lihat semua voucher hadiah yang sudah kamu klaim.</p>
            </div>
            <div className="flex-1 md:max-w-md">
              <div className="flex items-center gap-2 rounded-xl bg-white/95 backdrop-blur px-3 py-2 shadow border border-white/20">
                <svg width="18" height="18" fill="none" viewBox="0 0 24 24" className="shrink-0 text-slate-500">
                  <path stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" d="m21 21-4.3-4.3M10.5 18a7.5 7.5 0 1 1 0-15 7.5 7.5 0 0 1 0 15Z" />
                </svg>
                <input
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder="Cari reward / kode voucher…"
                  className="w-full bg-transparent outline-none text-sm placeholder:text-slate-400"
                />
              </div>
            </div>
          </div>

          {/* Mobile tabs selaras */}
          <nav className="mt-4 flex gap-2 md:hidden">
            <Link
              to="/rewards"
              className={`px-4 py-2 rounded-full text-sm border transition ${
                isActive('/rewards')
                  ? 'bg-white text-red-700 border-white'
                  : 'text-white border-white/40 hover:bg-white/10'
              }`}
            >
              Rewards
            </Link>
            <Link
              to="/redeem-history"
              className={`px-4 py-2 rounded-full text-sm border transition ${
                isActive('/redeem-history')
                  ? 'bg-white text-red-700 border-white'
                  : 'text-white border-white/40 hover:bg-white/10'
              }`}
            >
              Riwayat
            </Link>
          </nav>
        </div>
      </div>
      {/* Sub shadow divider */}
      <div className="h-4 w-full bg-gradient-to-b from-black/5 to-transparent" />
    </div>
  );

  if (loading)
    return (
      <>
        <Header />
        {StickyTools}
        <div className="mx-auto max-w-7xl px-4 py-10">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="h-32 rounded-xl bg-slate-100 animate-pulse" />
            ))}
          </div>
        </div>
      </>
    );

  if (items.length === 0)
    return (
      <>
        <Header />
        {StickyTools}
        <div className="mx-auto max-w-7xl px-4 py-12">
          <div className="rounded-xl border border-dashed p-10 text-center text-slate-600 bg-white">
            Belum ada penukaran.
          </div>
        </div>
      </>
    );

  return (
    <>
      <Header />
      {StickyTools}

      <div className="mx-auto max-w-7xl px-4 py-8">
        {/* ===== Mobile list (card merah) ===== */}
        <div className="space-y-4 md:hidden">
          {currentData.map((r) => {
            const img = asImageUrl(r.reward?.image_url);
            return (
              <div
                key={r.id}
                className="rounded-2xl border border-slate-200 bg-white shadow hover:shadow-md transition overflow-hidden"
              >
                {/* Header strip */}
                <div className="px-3 py-2 flex items-center justify-between" style={{ background: 'linear-gradient(to right, #B91C1C, #000000)' }}>
                  <div className="text-[12px] text-white/90 leading-5 font-semibold">#{r.id}</div>
                  <StatusBadge status={r.status} />
                </div>

                <div className="p-3">
                  <div className="mt-1 flex items-start gap-3">
                    <div className="h-12 w-12 rounded-lg overflow-hidden border border-slate-200 bg-slate-50 flex-shrink-0">
                      {img ? (
                        <img src={img} alt={r.reward?.title || 'Reward'} className="h-full w-full object-cover" />
                      ) : (
                        <div className="h-full w-full grid place-items-center text-slate-400 text-xs">No Image</div>
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-[15px] font-semibold text-slate-900 line-clamp-2">{r.reward?.title || '-'}</p>
                      <div className="mt-0.5 flex items-center gap-2 text-[12px] text-slate-600">
                        <span>{new Date(r.created_at).toLocaleDateString('id-ID')}</span>
                        <span className="text-slate-400">•</span>
                        {!!r.reward && <span>{r.reward.points_cost} pts</span>}
                      </div>
                    </div>
                  </div>

                  <div className="mt-3 flex items-center justify-between">
                    <div className="text-[12px] text-slate-600">
                      Kode:{' '}
                      <b className="font-mono tracking-wide text-slate-900">
                        {r.voucher_code || '-'}
                      </b>
                    </div>
                    <button
                      onClick={() => openModal(r)}
                      className="inline-flex items-center justify-center px-3 py-1.5 rounded-lg bg-red-700 text-white text-sm font-semibold shadow hover:bg-red-800 transition whitespace-nowrap"
                    >
                      Lihat
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* ===== Desktop table (tema HPZ) ===== */}
        <div className="hidden md:block rounded-xl overflow-hidden bg-white border border-slate-200 shadow">
          <div
            className="px-6 py-4 flex items-center justify-between"
            style={{ background: 'linear-gradient(to right, #B91C1C, #000000)' }}
          >
            <h2 className="font-semibold text-sm text-white uppercase tracking-wide">Voucher Kamu</h2>
            <div className="text-white/70 text-xs">
              Total: <b className="text-white">{filtered.length}</b>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full table-fixed text-sm text-left text-gray-700">
              <thead className="bg-slate-50 text-slate-700 text-xs font-semibold uppercase">
                <tr>
                  <th className="px-4 py-3">ID</th>
                  <th className="px-4 py-3">Reward</th>
                  <th className="px-4 py-3">Poin</th>
                  <th className="px-4 py-3">Kode Voucher</th>
                  <th className="px-4 py-3">Tanggal</th>
                  <th className="px-4 py-3 text-center">Status</th>
                  <th className="px-4 py-3 text-center w-[140px]">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {currentData.map((r) => (
                  <tr key={r.id} className="border-b border-gray-200 hover:bg-red-50/40 transition-colors">
                    <td className="px-4 py-4 font-semibold text-slate-900">#{r.id}</td>
                    <td className="px-4 py-4">{r.reward?.title || '-'}</td>
                    <td className="px-4 py-4">{r.reward ? `${r.reward.points_cost} pts` : '-'}</td>
                    <td className="px-4 py-4 font-mono tracking-wide">{r.voucher_code || '-'}</td>
                    <td className="px-4 py-4">{new Date(r.created_at).toLocaleDateString('id-ID')}</td>
                    <td className="px-4 py-4 text-center">
                      <StatusBadge status={r.status} />
                    </td>
                    <td className="px-4 py-4 text-center">
                      <button
                        onClick={() => openModal(r)}
                        className="inline-flex items-center justify-center px-3 py-1.5 rounded-lg bg-error text-white text-sm font-semibold shadow hover:bg-red-800 transition"
                      >
                        Lihat
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination (desktop) */}
          <div className="flex justify-center items-center gap-2 py-4 bg-white">
            <button
              onClick={() => changePage(currentPage - 1)}
              disabled={currentPage === 1}
              className="w-8 h-8 rounded-full border border-slate-300 text-red-700 hover:bg-red-700 hover:text-white disabled:opacity-40 flex justify-center items-center transition"
            >
              &lt;
            </button>
            {[...Array(totalPages)].map((_, i) => {
              const p = i + 1;
              return (
                <button
                  key={p}
                  onClick={() => changePage(p)}
                  className={`w-8 h-8 rounded-full text-sm transition ${
                    currentPage === p
                      ? 'bg-red-700 text-white shadow'
                      : 'border border-slate-300 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {String(p).padStart(2, '0')}
                </button>
              );
            })}
            <button
              onClick={() => changePage(currentPage + 1)}
              disabled={currentPage === totalPages}
              className="w-8 h-8 rounded-full border border-slate-300 text-red-700 hover:bg-red-700 hover:text-white disabled:opacity-40 flex justify-center items-center transition"
            >
              &gt;
            </button>
          </div>
        </div>

        {/* Pagination (mobile) */}
        <div className="md:hidden flex justify-center items-center gap-2 mt-6">
          <button
            onClick={() => changePage(currentPage - 1)}
            disabled={currentPage === 1}
            className="h-8 px-3 rounded-full border border-slate-300 text-red-700 hover:bg-red-700 hover:text-white disabled:opacity-40 transition"
          >
            Sebelumnya
          </button>
          <span className="text-sm text-slate-600">
            Hal {currentPage}/{totalPages}
          </span>
          <button
            onClick={() => changePage(currentPage + 1)}
            disabled={currentPage === totalPages}
            className="h-8 px-3 rounded-full border border-slate-300 text-red-700 hover:bg-red-700 hover:text-white disabled:opacity-40 transition"
          >
            Berikutnya
          </button>
        </div>
      </div>

      {/* ===== MODAL DETAIL VOUCHER (tema Home) ===== */}
      {open && selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full overflow-hidden">
            {/* Banner */}
            <div
              className="h-16 w-full"
              style={{ background: 'linear-gradient(to right, #B91C1C, #000000)' }}
            />
            <div className="p-5 border-b flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900">Detail Voucher</h3>
              <button
                onClick={closeModal}
                className="rounded-full bg-slate-100 w-8 h-8 grid place-items-center hover:bg-slate-200"
              >
                ✕
              </button>
            </div>

            <div className="p-5 space-y-4">
              {/* Reward */}
              <div className="flex gap-3">
                {selected.reward?.image_url ? (
                  <img
                    src={asImageUrl(selected.reward.image_url) || undefined}
                    alt={selected.reward.title}
                    className="h-16 w-16 rounded-lg object-cover border"
                  />
                ) : (
                  <div className="h-16 w-16 rounded-lg bg-slate-100 grid place-items-center text-slate-400 text-xs">
                    No Image
                  </div>
                )}
                <div className="min-w-0">
                  <div className="font-semibold text-slate-900">{selected.reward?.title || '-'}</div>
                  {selected.reward?.description && (
                    <div className="text-sm text-slate-600 line-clamp-2">{selected.reward.description}</div>
                  )}
                  {selected.reward && (
                    <div className="mt-1 text-xs text-slate-500">
                      Biaya poin: <b>{selected.reward.points_cost} pts</b>
                    </div>
                  )}
                </div>
              </div>

              {/* Voucher code */}
              <div className="rounded-xl border p-3 bg-gradient-to-r from-red-50 to-slate-50">
                <div className="text-xs text-slate-500">Kode Voucher</div>
                <div className="mt-1 font-mono text-lg tracking-wider text-slate-900">{selected.voucher_code || '-'}</div>
                <div className="mt-2 flex gap-2 items-center">
                  <button
                    onClick={copyCode}
                    className="rounded-md border px-3 py-1.5 text-xs font-semibold hover:bg-slate-50"
                  >
                    Salin Kode
                  </button>
                  {selected.expires_at && (
                    <div className="ml-auto text-xs text-slate-500">
                      Berlaku s/d {new Date(selected.expires_at).toLocaleDateString('id-ID')}
                    </div>
                  )}
                </div>
              </div>

              <div className="text-xs text-slate-500">
                Tunjukkan kode ini ke petugas/outlet untuk ditukar dengan hadiah. Jaga kerahasiaan kode agar tidak
                disalahgunakan.
              </div>
            </div>

            <div className="p-4 border-t">
              <button
                onClick={closeModal}
                className="w-full rounded-lg bg-error px-4 py-2 text-sm font-semibold text-white hover:bg-red-800"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
