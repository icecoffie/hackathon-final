import { useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import Breadcrumb from '../component/Breadcrumb';

const API = (import.meta.env.VITE_API_URL as string).replace(/\/$/, '');

type TierKey = 'igniter' | 'roadbreaker' | 'alpha-circuit' | 'none';

type TierInfo = {
  id?: number;
  name?: string;
  slug?: 'igniter' | 'roadbreaker' | 'alpha-circuit' | string;
  level?: number; // 1,2,3
  min_points?: number;
};

type User = {
  id: number;
  name?: string | null;
  full_name?: string | null;
  email?: string | null;
  role?: 'admin' | 'member' | string;
  status?: 'pending' | 'active' | 'suspended' | string;
  address?: string | null;
  city?: string | null;
  province?: string | null;
  postal_code?: string | null;
  created_at?: string;

  // optional poin/tier dari backend
  points?: number | null;
  total_points?: number | null;
  current_tier?: TierInfo | null;
};

type Paginated<T> = {
  data: T[];
  current_page: number;
  last_page: number;
  total: number;
};

const perPage = 10;

// --- helpers tier ---
const tierFromPoints = (pts: number): TierKey => {
  if (pts >= 1000) return 'alpha-circuit';
  if (pts >= 750) return 'roadbreaker';
  if (pts >= 500) return 'igniter';
  return 'none';
};

const normalizeTier = (u: User): { key: TierKey; label: string } => {
  // 1) kalau backend sudah kasih slug/level/name
  const t = u.current_tier;
  if (t?.slug) {
    const slug = t.slug as TierKey;
    if (slug === 'alpha-circuit') return { key: 'alpha-circuit', label: t.name || 'Alpha Circuit' };
    if (slug === 'roadbreaker') return { key: 'roadbreaker', label: t.name || 'Roadbreaker' };
    if (slug === 'igniter') return { key: 'igniter', label: t.name || 'Igniter' };
  }
  if (typeof t?.level === 'number') {
    if (t.level >= 3) return { key: 'alpha-circuit', label: t.name || 'Alpha Circuit' };
    if (t.level === 2) return { key: 'roadbreaker', label: t.name || 'Roadbreaker' };
    if (t.level === 1) return { key: 'igniter', label: t.name || 'Igniter' };
  }
  if (t?.name) {
    const n = t.name.toLowerCase();
    if (n.includes('alpha')) return { key: 'alpha-circuit', label: t.name };
    if (n.includes('road')) return { key: 'roadbreaker', label: t.name };
    if (n.includes('ignite')) return { key: 'igniter', label: t.name };
  }
  // 2) fallback: hitung dari poin
  const pts = Number(u.total_points ?? u.points ?? 0) || 0;
  const key = tierFromPoints(pts);
  const label =
    key === 'alpha-circuit'
      ? 'Alpha Circuit'
      : key === 'roadbreaker'
      ? 'Roadbreaker'
      : key === 'igniter'
      ? 'Igniter'
      : '—';
  return { key, label };
};

const tierPillClass: Record<TierKey, string> = {
  'alpha-circuit': 'bg-[#FFF7CC] text-[#B45309] ring-1 ring-[#FACC15]',
  roadbreaker: 'bg-[#E5E7EB] text-[#374151] ring-1 ring-[#9CA3AF]',
  igniter: 'bg-[#FDE68A] text-[#92400E] ring-1 ring-[#FBBF24]',
  none: 'bg-slate-100 text-slate-700 ring-1 ring-slate-300',
};

export default function UsersList() {
  const token = localStorage.getItem('token') || '';
  const [items, setItems] = useState<User[]>([]);
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [q, setQ] = useState('');
  const [status, setStatus] = useState<'all' | 'pending' | 'active' | 'suspended'>('all');
  const [role, setRole] = useState<'all' | 'admin' | 'member'>('all');

  // NEW: filter tier
  const [tier, setTier] = useState<'all' | TierKey>('all');

  const [loading, setLoading] = useState(true);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const params: any = { page, per_page: perPage };
      if (q.trim()) params.q = q.trim();
      if (status !== 'all') params.status = status;
      if (role !== 'all') params.role = role;

      // coba kirim filter tier ke backend kalau ada (abaikan kalau belum support)
      if (tier !== 'all') params.tier = tier;

      const res = await axios.get<User[] | Paginated<User>>(`${API}/users`, {
        params,
        headers: { Authorization: `Bearer ${token}` },
      });

      let list: User[] = [];
      let meta = { last: 1, tot: 0 };
      if (Array.isArray(res.data)) {
        list = res.data;
        meta = { last: 1, tot: res.data.length };
      } else {
        list = res.data.data ?? [];
        meta = { last: res.data.last_page ?? 1, tot: res.data.total ?? 0 };
      }

      // fallback filter tier di client kalau backend belum support
      const filteredByTier =
        tier === 'all'
          ? list
          : list.filter((u) => normalizeTier(u).key === tier);

      setItems(filteredByTier);
      setLastPage(meta.last);
      setTotal(
        tier === 'all' && !Array.isArray(res.data) ? meta.tot : filteredByTier.length
      );
    } catch (e) {
      console.error('Gagal memuat users:', e);
      setItems([]);
      setLastPage(1);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, q, status, role, tier]);

  const nameOf = (u: User) => u.full_name || u.name || `User #${u.id}`;

  const addrParts = (u: User) => {
    const street = (u.address || '').trim();
    const loc = [u.city, u.province].filter(Boolean).join(', ');
    const meta = [loc, u.postal_code].filter(Boolean).join(' • ');
    return { street: street || '-', meta };
  };

  const StatusBadge = ({ value }: { value?: string }) => {
    const v = (value || '').toLowerCase();
    if (v === 'active') {
      return (
        <span className="inline-flex h-6 items-center rounded-full px-3 text-xs font-semibold bg-green text-success">
          active
        </span>
      );
    }
    if (v === 'pending') {
      return (
        <span className="inline-flex h-6 items-center rounded-full px-3 text-xs font-semibold bg-orange text-pending">
          pending
        </span>
      );
    }
    if (v === 'suspended') {
      return (
        <span className="inline-flex h-6 items-center rounded-full px-3 text-xs font-semibold bg-merahmuda text-error">
          suspended
        </span>
      );
    }
    return (
      <span className="inline-flex h-6 items-center rounded-full px-3 text-xs font-semibold bg-gray text-graydark">
        {value || '-'}
      </span>
    );
  };

  return (
    <>
      <Breadcrumb pageName="Daftar Pengguna" />

      {/* HERO */}
      <section className="mb-4 overflow-hidden rounded-2xl text-white">
        <div className="bg-gradient-to-r from-red to-black px-5 py-4">
          <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h1 className="text-title-sm font-extrabold">Pengguna</h1>
              <p className="text-white/80 text-xs">
                Manajemen member & admin • <b>Total {total}</b>
              </p>
            </div>
            <div className="text-xs">
              <span className="inline-flex items-center rounded-full bg-white/10 px-3 py-1">
                Halaman <b className="mx-1">{page}</b> / {lastPage}
              </span>
            </div>
          </div>
        </div>
        <div className="h-1 w-full bg-gradient-to-b from-black/10 to-transparent" />
      </section>

      {/* Filter bar */}
      <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex gap-2">
          <input
            value={q}
            onChange={(e) => { setPage(1); setQ(e.target.value); }}
            className="w-60 rounded-lg border border-colorborder px-3 py-2 text-sm text-textfont placeholder:text-graylight focus:outline-none focus:ring-2 focus:ring-primaryBrandSecond"
            placeholder="Cari nama / email…"
          />
          <select
            value={status}
            onChange={(e) => { setPage(1); setStatus(e.target.value as any); }}
            className="rounded-lg border border-colorborder px-3 py-2 text-sm text-textfont focus:outline-none focus:ring-2 focus:ring-primaryBrandSecond"
          >
            <option value="all">Semua status</option>
            <option value="pending">pending</option>
            <option value="active">active</option>
            <option value="suspended">suspended</option>
          </select>
          <select
            value={role}
            onChange={(e) => { setPage(1); setRole(e.target.value as any); }}
            className="rounded-lg border border-colorborder px-3 py-2 text-sm text-textfont focus:outline-none focus:ring-2 focus:ring-primaryBrandSecond"
          >
            <option value="all">Semua role</option>
            <option value="admin">admin</option>
            <option value="member">member</option>
          </select>

          {/* NEW: filter Tier */}
          <select
            value={tier}
            onChange={(e) => { setPage(1); setTier(e.target.value as any); }}
            className="rounded-lg border border-colorborder px-3 py-2 text-sm text-textfont focus:outline-none focus:ring-2 focus:ring-primaryBrandSecond"
            title="Filter berdasarkan Tier"
          >
            <option value="all">Semua tier</option>
            <option value="igniter">Igniter (Bronze)</option>
            <option value="roadbreaker">Roadbreaker (Silver)</option>
            <option value="alpha-circuit">Alpha Circuit (Gold)</option>
          </select>
        </div>

        <div className="text-sm text-textfont">
          <span className="rounded-full bg-blue px-3 py-1">Total: {total}</span>
        </div>
      </div>

      {/* Tabel */}
      <div className="overflow-x-auto rounded-2xl bg-white shadow-card ring-1 ring-stroke">
        <div className="h-1 w-full bg-gradient-to-r from-red to-black" />
        <table className="min-w-full table-auto">
          <thead className="bg-whiten">
            <tr className="text-left text-[13px] font-semibold text-graydark">
              <th className="px-4 py-3">#</th>
              <th className="px-4 py-3">Nama</th>
              <th className="px-4 py-3">Alamat</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Role</th>
              {/* NEW: kolom Tier */}
              <th className="px-4 py-3">Tier</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td className="px-4 py-6 text-sm text-textfont" colSpan={6}>Memuat…</td>
              </tr>
            ) : items.length === 0 ? (
              <tr>
                <td className="px-4 py-6 text-sm text-textfont" colSpan={6}>Tidak ada data.</td>
              </tr>
            ) : (
              items.map((u, i) => {
                const { street, meta } = addrParts(u);
                const t = normalizeTier(u);
                return (
                  <tr key={u.id} className="border-t border-stroke hover:bg-gray-2">
                    <td className="px-4 py-3 text-sm text-textfont">
                      {(page - 1) * perPage + i + 1}
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-semibold text-black">{nameOf(u)}</div>
                      {u.email && (
                        <div className="text-xs text-textfont">{u.email}</div>
                      )}
                    </td>
                    <td className="px-4 py-3 text-sm text-black">
                      <div>{street}</div>
                      {meta && <div className="text-xs text-textfont">{meta}</div>}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge value={u.status} />
                    </td>
                    <td className="px-4 py-3">
                      <span className="inline-flex h-6 items-center rounded-full px-3 text-xs font-semibold bg-blue text-primaryBrand">
                        {u.role || '-'}
                      </span>
                    </td>
                    {/* NEW: Tier pill */}
                    <td className="px-4 py-3">
                      <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold ${tierPillClass[t.key]}`}>
                        {t.label}
                      </span>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className="mt-3 flex items-center justify-between">
        <button
          disabled={page <= 1}
          onClick={() => setPage((p) => Math.max(1, p - 1))}
          className="rounded-lg border border-colorborder px-3 py-2 text-sm text-black disabled:opacity-50 hover:bg-gray-3"
        >
          ‹ Prev
        </button>
        <div className="text-sm text-textfont">
          Halaman {page} / {lastPage}
        </div>
        <button
          disabled={page >= lastPage}
          onClick={() => setPage((p) => Math.min(lastPage, p + 1))}
          className="rounded-lg px-3 py-2 text-sm text-white bg-gradient-to-r from-red to-black disabled:opacity-50"
        >
          Next ›
        </button>
      </div>
    </>
  );
}
