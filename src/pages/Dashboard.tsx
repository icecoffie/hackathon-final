// src/pages/DashboardHPZ.tsx
import React, { useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import Breadcrumb from '../component/Breadcrumb';
import * as XLSX from 'xlsx';
import { saveAs } from 'file-saver';

const API = (import.meta.env.VITE_API_URL as string).replace(/\/$/, '');

// ====== ENDPOINTS ======
const MEMBERS_URL = `${API}/users?per_page=1`;
const SUMMARY_URL = `${API}/metrics/summary`;
// =======================

type TimeRange = '7d' | '30d';

function dayRange(range: TimeRange) {
  const to = new Date();
  const from = new Date();
  from.setDate(to.getDate() - (range === '7d' ? 7 : 30));
  const fmt = (d: Date) => d.toISOString().slice(0, 10);
  return { from: fmt(from), to: fmt(to) };
}

interface TikTokMetrics {
  posts: number;
  reach: number;
  likes: number;
  comments: number;
  shares: number;
  video_views: number;
}

export default function Dashboard() {
  const token = localStorage.getItem('token') || '';
  const headers = token ? { Authorization: `Bearer ${token}` } : undefined;

  const [range, setRange] = useState<TimeRange>('7d');
  const { from, to } = useMemo(() => dayRange(range), [range]);

  // state metric
  const [totalMembers, setTotalMembers] = useState<number>(0);
  const [posts, setPosts] = useState<number>(0);
  const [reach, setReach] = useState<number>(0);
  const [likes, setLikes] = useState<number>(0);
  const [comments, setComments] = useState<number>(0);
  const [shares, setShares] = useState<number>(0);
  const [salesCount, setSalesCount] = useState<number>(0);
  const [salesAmount, setSalesAmount] = useState<number>(0);
  const [tiktokMetrics, setTiktokMetrics] = useState<TikTokMetrics>({
    posts: 0, reach: 0, likes: 0, comments: 0, shares: 0, video_views: 0
  });

  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);

  const fetchAll = async () => {
    try {
      setLoading(true);
      setErr(null);

      // 1) total anggota (admin-only route)
      const u = await axios.get(MEMBERS_URL, { headers });
      const payload = u.data;

      const total =
        typeof payload?.total === 'number'
          ? payload.total
          : typeof payload?.meta?.total === 'number'
          ? payload.meta.total
          : Array.isArray(payload?.data)
          ? payload.data.length
          : 0;

      setTotalMembers(total);

      // 2) summary metrics (posts, reach, engagement, sales) dengan TikTok data
      const sum = await axios.get(SUMMARY_URL, { params: { from, to }, headers });

      // Struktur baru hanya TikTok
      const totals = sum.data?.totals ?? {};
      const engagement = sum.data?.engagement ?? {};
      const platformData = sum.data?.platform_breakdown ?? {};

      setPosts(Number(totals.posts ?? 0));
      setReach(Number(totals.reach ?? 0));
      setSalesCount(Number(totals.sales_count ?? 0));
      setSalesAmount(Number(totals.sales_amount ?? 0));

      setLikes(Number(engagement.likes ?? 0));
      setComments(Number(engagement.comments ?? 0));
      setShares(Number(engagement.shares ?? 0));

      // Set TikTok metrics data
      setTiktokMetrics({
        posts: platformData.tiktok?.posts || 0,
        reach: platformData.tiktok?.reach || 0,
        likes: platformData.tiktok?.likes || 0,
        comments: platformData.tiktok?.comments || 0,
        shares: platformData.tiktok?.shares || 0,
        video_views: platformData.tiktok?.video_views || 0
      });

    } catch (e: any) {
      console.error('Gagal memuat dashboard:', e);
      setErr(e?.message || 'Gagal memuat data');
      setTotalMembers(0);
      setPosts(0);
      setReach(0);
      setLikes(0);
      setComments(0);
      setShares(0);
      setSalesCount(0);
      setSalesAmount(0);
      setTiktokMetrics({
        posts: 0, reach: 0, likes: 0, comments: 0, shares: 0, video_views: 0
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [from, to]);

  const engagementRate = useMemo(() => {
    const interactions = likes + comments + shares;
    if (!reach || reach <= 0) return 0;
    return +((interactions / reach) * 100).toFixed(2);
  }, [likes, comments, shares, reach]);

  const currency = (n: number) =>
    new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
    }).format(n);

  const interactions = likes + comments + shares;

  // -----------------------------
  // Export Excel (updated tanpa Instagram)
  // -----------------------------
  const exportExcel = () => {
    const summaryRows = [
      ['Reporting Mingguan HPZ Crew'],
      ['Periode', `${from} – ${to}`],
      [],
      ['KPI', 'Nilai'],
      ['Total Anggota', totalMembers],
      ['Posting', posts],
      ['Reach', reach],
      ['Engagement Rate', `${engagementRate}%`],
      ['Penjualan (transaksi)', salesCount],
      ['Penjualan (rupiah)', salesAmount],
    ];

    const engagementRows = [
      ['Metrik', 'Nilai'],
      ['Likes', likes],
      ['Comments', comments],
      ['Shares', shares],
      ['Total Interactions', interactions],
    ];

    const tiktokRows = [
      ['TikTok Metrics'],
      [],
      ['Metric', 'Nilai'],
      ['Posts', tiktokMetrics.posts],
      ['Reach', tiktokMetrics.reach],
      ['Likes', tiktokMetrics.likes],
      ['Comments', tiktokMetrics.comments],
      ['Shares', tiktokMetrics.shares],
      ['Video Views', tiktokMetrics.video_views],
    ];

    const wb = XLSX.utils.book_new();
    const wsSummary = XLSX.utils.aoa_to_sheet(summaryRows);
    const wsEngagement = XLSX.utils.aoa_to_sheet(engagementRows);
    const wsTikTok = XLSX.utils.aoa_to_sheet(tiktokRows);

    wsSummary['!cols'] = [{ wch: 28 }, { wch: 22 }];
    wsEngagement['!cols'] = [{ wch: 22 }, { wch: 18 }];
    wsTikTok['!cols'] = [{ wch: 20 }, { wch: 15 }];

    XLSX.utils.book_append_sheet(wb, wsSummary, 'Ringkasan');
    XLSX.utils.book_append_sheet(wb, wsEngagement, 'Engagement');
    XLSX.utils.book_append_sheet(wb, wsTikTok, 'TikTok Metrics');

    const wbout = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
    const fname = `Laporan_HPZ_${from}_sd_${to}.xlsx`;
    saveAs(new Blob([wbout], { type: 'application/octet-stream' }), fname);
  };

  // small skeleton helper
  const Skeleton = ({ className = '' }: { className?: string }) => (
    <div className={`animate-pulse bg-slate-100 rounded ${className}`} />
  );

  return (
    <>
      <Breadcrumb pageName="Dashboard HPZ Crew" />

      {/* HERO / Filter bar */}
      <section
        className="rounded-2xl mb-6 text-white overflow-hidden"
        style={{ background: 'linear-gradient(to right, #B91C1C, #000000)' }}
      >
        <div className="px-5 py-6">
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div>
              <h1 className="text-2xl md:text-4xl font-extrabold leading-tight">
                Ringkasan Performa
              </h1>
              <p className="text-red-100/80 text-sm">
                Periode <b>{from}</b> s/d <b>{to}</b>
              </p>
            </div>

            <div className="flex items-center gap-2">
              <div className="inline-flex rounded-xl bg-white/10 backdrop-blur p-1 border border-white/20">
                <button
                  onClick={() => setRange('7d')}
                  className={`px-3 py-1.5 text-sm rounded-lg transition ${
                    range === '7d'
                      ? 'bg-white text-black font-semibold'
                      : 'text-white hover:bg-white/10'
                  }`}
                >
                  7 Hari
                </button>
                <button
                  onClick={() => setRange('30d')}
                  className={`px-3 py-1.5 text-sm rounded-lg transition ${
                    range === '30d'
                      ? 'bg-white text-black font-semibold'
                      : 'text-white hover:bg-white/10'
                  }`}
                >
                  30 Hari
                </button>
              </div>
              <button
                onClick={fetchAll}
                className="px-3 py-1.5 text-sm rounded-lg bg-white/10 border border-white/20 hover:bg-white/20"
                title="Segarkan data"
              >
                ↻
              </button>
              <button
                onClick={exportExcel}
                className="px-3 py-1.5 text-sm rounded-lg bg-emerald-600 text-white hover:bg-emerald-700"
                title="Export laporan ke Excel"
              >
                Export Excel
              </button>
            </div>
          </div>
        </div>
        <div className="h-2 w-full bg-gradient-to-b from-black/10 to-transparent" />
      </section>

      {/* STAT CARDS */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Members */}
        <div className="relative overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-black/5 p-5">
          <div className="absolute inset-x-0 -top-1 h-1 bg-red-700" />
          <div className="text-xs uppercase tracking-wide text-slate-500">Total Anggota</div>
          <div className="mt-2 text-3xl font-extrabold text-slate-900">
            {loading ? '…' : totalMembers}
          </div>
          <div className="mt-1 text-xs text-slate-500">Terdaftar di sistem</div>
        </div>

        {/* Activity */}
        <div className="relative overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-black/5 p-5">
          <div className="absolute inset-x-0 -top-1 h-1 bg-black" />
          <div className="text-xs uppercase tracking-wide text-slate-500">Aktivitas</div>
          <div className="mt-3 text-slate-900 space-y-2">
            {loading ? (
              <Skeleton className="h-16 w-full" />
            ) : (
              <>
                <div className="text-sm">
                  <b>Posting:</b> {posts}
                </div>
                <div className="text-sm">
                  <b>Reach:</b> {reach.toLocaleString('id-ID')}
                </div>
                <div className="text-sm">
                  <b>Penjualan:</b> {salesCount} transaksi • <b>{currency(salesAmount)}</b>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Engagement */}
        <div className="relative overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-black/5 p-5">
          <div className="absolute inset-x-0 -top-1 h-1 bg-emerald-600" />
          <div className="text-xs uppercase tracking-wide text-slate-500">Engagement</div>
          <div className="mt-2 text-3xl font-extrabold text-slate-900">
            {loading ? '…' : `${engagementRate}%`}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            (Likes {likes.toLocaleString('id-ID')} + Comments {comments.toLocaleString('id-ID')} + Shares{' '}
            {shares.toLocaleString('id-ID')}) ÷ Reach
          </div>
        </div>
      </div>

      {/* TIKTOK METRICS SECTION */}
      <div className="mt-6 rounded-2xl bg-white shadow-sm ring-1 ring-black/5 overflow-hidden">
        <div
          className="px-5 py-3 text-white font-semibold"
          style={{ background: 'linear-gradient(to right, #B91C1C, #000000)' }}
        >
          TikTok Performance
        </div>

        <div className="p-5">
          {loading ? (
            <Skeleton className="h-32 w-full" />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {/* Posts */}
              <div className="border border-slate-200 rounded-xl p-4 bg-gradient-to-br from-blue-50 to-cyan-50">
                <div className="flex items-center gap-2 mb-3">
                  <div className="w-6 h-6 bg-blue-500 rounded-full flex items-center justify-center text-white text-xs font-bold">
                    P
                  </div>
                  <h3 className="font-semibold text-slate-900">Posts</h3>
                </div>
                <div className="text-2xl font-bold text-slate-900">{tiktokMetrics.posts}</div>
                <div className="text-xs text-slate-500 mt-1">Konten diposting</div>
              </div>

              {/* Reach */}
              <div className="border border-slate-200 rounded-xl p-4 bg-gradient-to-br from-green-50 to-emerald-50">
                <div className="flex items-center gap-2 mb-3">
                  <div className="w-6 h-6 bg-green-500 rounded-full flex items-center justify-center text-white text-xs font-bold">
                    R
                  </div>
                  <h3 className="font-semibold text-slate-900">Reach</h3>
                </div>
                <div className="text-2xl font-bold text-slate-900">
                  {tiktokMetrics.reach.toLocaleString('id-ID')}
                </div>
                <div className="text-xs text-slate-500 mt-1">Jangkauan total</div>
              </div>

              {/* Video Views */}
              <div className="border border-slate-200 rounded-xl p-4 bg-gradient-to-br from-purple-50 to-violet-50">
                <div className="flex items-center gap-2 mb-3">
                  <div className="w-6 h-6 bg-purple-500 rounded-full flex items-center justify-center text-white text-xs font-bold">
                    V
                  </div>
                  <h3 className="font-semibold text-slate-900">Video Views</h3>
                </div>
                <div className="text-2xl font-bold text-slate-900">
                  {tiktokMetrics.video_views.toLocaleString('id-ID')}
                </div>
                <div className="text-xs text-slate-500 mt-1">Total ditonton</div>
              </div>

              {/* Likes */}
              <div className="border border-slate-200 rounded-xl p-4 bg-gradient-to-br from-red-50 to-pink-50">
                <div className="flex items-center gap-2 mb-3">
                  <div className="w-6 h-6 bg-red-500 rounded-full flex items-center justify-center text-white text-xs font-bold">
                    L
                  </div>
                  <h3 className="font-semibold text-slate-900">Likes</h3>
                </div>
                <div className="text-2xl font-bold text-slate-900">
                  {tiktokMetrics.likes.toLocaleString('id-ID')}
                </div>
                <div className="text-xs text-slate-500 mt-1">Suka diterima</div>
              </div>

              {/* Comments */}
              <div className="border border-slate-200 rounded-xl p-4 bg-gradient-to-br from-yellow-50 to-amber-50">
                <div className="flex items-center gap-2 mb-3">
                  <div className="w-6 h-6 bg-yellow-500 rounded-full flex items-center justify-center text-white text-xs font-bold">
                    C
                  </div>
                  <h3 className="font-semibold text-slate-900">Comments</h3>
                </div>
                <div className="text-2xl font-bold text-slate-900">
                  {tiktokMetrics.comments.toLocaleString('id-ID')}
                </div>
                <div className="text-xs text-slate-500 mt-1">Komentar diterima</div>
              </div>

              {/* Shares */}
              <div className="border border-slate-200 rounded-xl p-4 bg-gradient-to-br from-indigo-50 to-blue-50">
                <div className="flex items-center gap-2 mb-3">
                  <div className="w-6 h-6 bg-indigo-500 rounded-full flex items-center justify-center text-white text-xs font-bold">
                    S
                  </div>
                  <h3 className="font-semibold text-slate-900">Shares</h3>
                </div>
                <div className="text-2xl font-bold text-slate-900">
                  {tiktokMetrics.shares.toLocaleString('id-ID')}
                </div>
                <div className="text-xs text-slate-500 mt-1">Konten dibagikan</div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* SUMMARY STRIP */}
      <div className="mt-6 rounded-2xl bg-white shadow-sm ring-1 ring-black/5 overflow-hidden">
        <div
          className="px-5 py-3 text-white font-semibold"
          style={{ background: 'linear-gradient(to right, #B91C1C, #000000)' }}
        >
          Ringkasan
        </div>

        <div className="p-5">
          {loading ? (
            <Skeleton className="h-16 w-full" />
          ) : (
            <ul className="grid grid-cols-1 md:grid-cols-4 gap-4 text-sm text-slate-700">
              <li className="relative overflow-hidden rounded-xl border border-slate-200 bg-gradient-to-br from-slate-50 to-white p-4">
                <div className="text-[11px] uppercase tracking-wide text-slate-500">Posting</div>
                <div className="mt-1 text-xl font-bold text-slate-900">{posts}</div>
              </li>
              <li className="relative overflow-hidden rounded-xl border border-slate-200 bg-gradient-to-br from-slate-50 to-white p-4">
                <div className="text-[11px] uppercase tracking-wide text-slate-500">Reach</div>
                <div className="mt-1 text-xl font-bold text-slate-900">
                  {reach.toLocaleString('id-ID')}
                </div>
              </li>
              <li className="relative overflow-hidden rounded-xl border border-slate-200 bg-gradient-to-br from-slate-50 to-white p-4">
                <div className="text-[11px] uppercase tracking-wide text-slate-500">Interaksi</div>
                <div className="mt-1 text-xl font-bold text-slate-900">
                  {interactions.toLocaleString('id-ID')}
                </div>
              </li>
              <li className="relative overflow-hidden rounded-xl border border-slate-200 bg-gradient-to-br from-slate-50 to-white p-4">
                <div className="text-[11px] uppercase tracking-wide text-slate-500">Penjualan</div>
                <div className="mt-1 text-xl font-bold text-slate-900">
                  {salesCount} • {currency(salesAmount)}
                </div>
              </li>
            </ul>
          )}
        </div>
      </div>

      {/* REPORTING TEMPLATE */}
      <div className="mt-8 rounded-2xl bg-white shadow ring-1 ring-black/5 overflow-hidden">
        <div
          className="px-5 py-3 text-white font-semibold"
          style={{ background: 'linear-gradient(to right, #B91C1C, #000000)' }}
        >
          Reporting Mingguan
        </div>

        <div className="p-5 space-y-4 text-sm text-slate-700">
          <div>
            <b>Periode:</b> {from} – {to}
          </div>
          <ul className="list-disc pl-5 space-y-2">
            <li>
              Total Anggota: <b>{totalMembers}</b>
            </li>
            <li>
              Posting: <b>{posts}</b>
            </li>
            <li>
              Reach: <b>{reach.toLocaleString('id-ID')}</b>
            </li>
            <li>
              Engagement Rate: <b>{engagementRate}%</b>
            </li>
            <li>
              Penjualan: <b>{salesCount}</b> • {currency(salesAmount)}
            </li>
            <li>
              TikTok Video Views: <b>{tiktokMetrics.video_views.toLocaleString('id-ID')}</b>
            </li>
            <li>
              TikTok Engagement: <b>{tiktokMetrics.likes.toLocaleString('id-ID')}</b> likes,{' '}
              <b>{tiktokMetrics.comments.toLocaleString('id-ID')}</b> comments,{' '}
              <b>{tiktokMetrics.shares.toLocaleString('id-ID')}</b> shares
            </li>
          </ul>

          {/* Insight otomatis */}
          <div className="mt-4 p-3 rounded-lg border bg-slate-50">
            <b>Insight:</b>
            <p>
              {engagementRate < 2
                ? 'Engagement rendah, coba tingkatkan interaksi dengan CTA di konten.'
                : 'Engagement sehat. Pertahankan strategi konten minggu ini!'}
            </p>
            {tiktokMetrics.video_views > 0 && (
              <p className="mt-2">
                TikTok menunjukkan <b>{tiktokMetrics.video_views.toLocaleString('id-ID')}</b> video views - 
                {tiktokMetrics.video_views > 10000 ? ' performa sangat baik!' : ' terus tingkatkan konten video!'}
              </p>
            )}
          </div>

          {/* Tombol Export */}
          <div className="mt-4 flex gap-2">
            <button
              className="px-4 py-2 bg-red-700 text-error rounded-lg shadow hover:bg-red-800 transition-colors"
              onClick={() => window.print()}
            >
              Export Laporan (PDF)
            </button>
            <button
              className="px-4 py-2 bg-emerald-600 text-error rounded-lg shadow hover:bg-emerald-700 transition-colors"
              onClick={exportExcel}
            >
              Export Laporan (Excel)
            </button>
          </div>
        </div>
      </div>

      {/* FOOT NOTE / LEGEND */}
      <div className="mt-4 text-[11px] text-slate-500">
        <span className="inline-flex items-center gap-2">
          <span className="inline-block h-2.5 w-2.5 rounded-full bg-green-500" />
          <span>Angka sehat</span>
        </span>
        <span className="mx-3">•</span>
        <span className="inline-flex items-center gap-2">
          <span className="inline-block h-2.5 w-2.5 rounded-full bg-red-500" />
          <span>Butuh perhatian</span>
        </span>
        <span className="mx-3">•</span>
        <span className="inline-flex items-center gap-2">
          <span className="inline-block h-2.5 w-2.5 rounded-full bg-gray-800" />
          <span>TikTok Sandbox Data</span>
        </span>
      </div>

      {/* ERROR STATE */}
      {err && (
        <div className="mt-4 rounded-lg bg-red-50 border border-red-200 text-red-700 px-4 py-3">
          {err}
        </div>
      )}
    </>
  );
}