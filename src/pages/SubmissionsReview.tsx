import { useEffect, useMemo, useState } from 'react';
import Breadcrumb from '../component/Breadcrumb.tsx';
import Pagination from '../component/Pagination.tsx';
import SearchBar from '../component/SearchBar.tsx';
import axios from 'axios';
import Swal from 'sweetalert2';
import { HiOutlineExternalLink } from 'react-icons/hi';

const VITE_API_URL = import.meta.env.VITE_API_URL as string;

type Campaign = {
  id: number;
  name: string;
  status?: string;
  challenges?: Challenge[];
};

type Challenge = {
  id: number;
  campaign_id: number;
  name: string;
  type?: string;
  start_at?: string;
  end_at?: string;
  base_points?: number;
  status?: string;
};

type Submission = {
  id: number;
  user_id: number;
  user_name?: string;
  campaign_id?: number;
  campaign_name?: string;
  challenge_id: number;
  challenge_name?: string;
  platform: 'instagram' | 'tiktok' | 'other' | string;
  content_url: string;
  caption?: string | null;
  status: 'submitted' | 'approved' | 'rejected' | string;
  metrics?: any;
  approved_at?: string | null;
  created_at: string;
};

type MaybePaginated<T> =
  | { data: T[]; current_page?: number; last_page?: number; total?: number }
  | T[];

export default function SubmissionsReview() {
  const token = localStorage.getItem('token') || '';

  // filters
  const [q, setQ] = useState('');
  const [status, setStatus] = useState<'all' | 'submitted' | 'approved' | 'rejected'>('all');
  const [campaignId, setCampaignId] = useState<number | 'all'>('all');
  const [challengeId, setChallengeId] = useState<number | 'all'>('all');

  // list
  const [items, setItems] = useState<Submission[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [total, setTotal] = useState(0);
  const perPage = 10;

  // campaign + challenge for filters
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);

  const headers = useMemo(
    () => ({
      Accept: 'application/json',
      Authorization: `Bearer ${token}`,
    }),
    [token],
  );

  // Fetch campaigns (buat filter)
  const fetchCampaigns = async () => {
    try {
      const res = await axios.get(`${VITE_API_URL}/campaigns`, { headers });
      const payload =
        Array.isArray(res.data)
          ? res.data
          : Array.isArray((res.data as any)?.data)
          ? (res.data as any).data
          : Array.isArray((res.data as any)?.items)
          ? (res.data as any).items
          : [];
      setCampaigns(payload);
    } catch (e) {
      console.error('Gagal memuat campaigns', e);
      setCampaigns([]);
    }
  };

  // Fetch submissions
  const fetchSubmissions = async () => {
    try {
      setLoading(true);
      const params: any = { page, per_page: perPage };
      if (q.trim()) params.q = q.trim();
      if (status !== 'all') params.status = status;
      if (campaignId !== 'all') params.campaign_id = campaignId;
      if (challengeId !== 'all') params.challenge_id = challengeId;

      const res = await axios.get<MaybePaginated<Submission>>(
        `${VITE_API_URL}/submissions`,
        { params, headers },
      );

      if (Array.isArray(res.data)) {
        setItems(res.data);
        setLastPage(1);
        setTotal(res.data.length);
      } else {
        setItems(res.data.data ?? []);
        setLastPage(res.data.last_page ?? 1);
        setTotal(res.data.total ?? 0);
      }
    } catch (e) {
      console.error('Gagal memuat submissions', e);
      setItems([]);
      setLastPage(1);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCampaigns();
  }, []); // eslint-disable-line

  useEffect(() => {
    fetchSubmissions();
  }, [page, q, status, campaignId, challengeId]); // eslint-disable-line

  // Reset challenge dropdown kalau campaign berubah
  useEffect(() => {
    setChallengeId('all');
    setPage(1);
  }, [campaignId]);

  const challengesOfSelectedCampaign = useMemo(() => {
    if (campaignId === 'all') return [];
    const list = Array.isArray(campaigns) ? campaigns : [];
    const c = list.find((x) => x.id === campaignId);
    return Array.isArray(c?.challenges) ? c!.challenges! : [];
  }, [campaignId, campaigns]);

  const approve = async (id: number) => {
    const ok = await Swal.fire({
      icon: 'question',
      title: 'Approve submission ini?',
      text: 'Poin akan diberikan ke pengguna.',
      showCancelButton: true,
      confirmButtonText: 'Approve',
      cancelButtonText: 'Batal',
    }).then((r) => r.isConfirmed);
    if (!ok) return;

    try {
      await axios.post(`${VITE_API_URL}/submissions/${id}/approve`, {}, { headers });
      setItems((prev) =>
        prev.map((s) =>
          s.id === id ? { ...s, status: 'approved', approved_at: new Date().toISOString() } : s,
        ),
      );
      Swal.fire({ icon: 'success', title: 'Approved', timer: 1200, showConfirmButton: false });
    } catch (e: any) {
      const msg = e?.response?.data?.error || e?.response?.data?.message || 'Gagal approve.';
      Swal.fire({ icon: 'error', title: 'Oops', text: msg });
    }
  };

  const reject = async (id: number) => {
    const ok = await Swal.fire({
      icon: 'warning',
      title: 'Reject submission ini?',
      text: 'Submission akan ditolak.',
      showCancelButton: true,
      confirmButtonText: 'Reject',
      cancelButtonText: 'Batal',
    }).then((r) => r.isConfirmed);
    if (!ok) return;

    try {
      await axios.post(`${VITE_API_URL}/submissions/${id}/reject`, {}, { headers });
      setItems((prev) => prev.map((s) => (s.id === id ? { ...s, status: 'rejected' } : s)));
      Swal.fire({ icon: 'success', title: 'Rejected', timer: 1200, showConfirmButton: false });
    } catch (e: any) {
      const msg = e?.response?.data?.error || e?.response?.data?.message || 'Gagal reject.';
      Swal.fire({ icon: 'error', title: 'Oops', text: msg });
    }
  };

  return (
    <>
      <Breadcrumb pageName="Review Submissions" />

      {/* HERO STRIP: nuansa merah ala Home */}
      <section className="mb-4 overflow-hidden rounded-2xl text-white">
        <div className="bg-gradient-to-r from-red to-black px-5 py-4">
          <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h1 className="text-title-sm font-extrabold">Submissions</h1>
              <p className="text-white/80 text-xs">
                Review & aksi moderasi • <b>Total {total}</b>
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
      <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        <div className="col-span-2">
          <label className="mb-1 block text-sm font-semibold text-graydark">Pencarian</label>
          <SearchBar
            onSearch={(v) => {
              setPage(1);
              setQ(v);
            }}
            placeholder="Cari user / caption / URL…"
          />
        </div>

        <div>
          <label className="mb-1 block text-sm font-semibold text-graydark">Status</label>
          <select
            value={status}
            onChange={(e) => {
              setPage(1);
              setStatus(e.target.value as any);
            }}
            className="w-full rounded-lg border border-colorborder px-3 py-2 text-sm text-textfont focus:outline-none focus:ring-2 focus:ring-primaryBrandSecond"
          >
            <option value="all">Semua</option>
            <option value="submitted">submitted</option>
            <option value="approved">approved</option>
            <option value="rejected">rejected</option>
          </select>
        </div>

        <div>
          <label className="mb-1 block text-sm font-semibold text-graydark">Campaign</label>
          <select
            value={campaignId}
            onChange={(e) => setCampaignId(e.target.value === 'all' ? 'all' : Number(e.target.value))}
            className="w-full rounded-lg border border-colorborder px-3 py-2 text-sm text-textfont focus:outline-none focus:ring-2 focus:ring-primaryBrandSecond"
          >
            <option value="all">Semua</option>
            {Array.isArray(campaigns) &&
              campaigns.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-sm font-semibold text-graydark">Challenge</label>
          <select
            value={challengeId}
            onChange={(e) => setChallengeId(e.target.value === 'all' ? 'all' : Number(e.target.value))}
            className="w-full rounded-lg border border-colorborder px-3 py-2 text-sm text-textfont focus:outline-none focus:ring-2 focus:ring-primaryBrandSecond"
            disabled={campaignId === 'all'}
          >
            <option value="all">Semua</option>
            {challengesOfSelectedCampaign.map((ch) => (
              <option key={ch.id} value={ch.id}>
                {ch.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* List mobile */}
      <div className="space-y-3 md:hidden">
        {loading ? (
          <div className="rounded-xl border bg-white p-4 shadow-card">
            <div className="h-4 w-1/2 rounded bg-gray animate-pulse" />
            <div className="mt-2 h-4 w-2/3 rounded bg-gray animate-pulse" />
          </div>
        ) : items.length === 0 ? (
          <div className="rounded-xl border bg-white p-4 text-sm text-textfont shadow-card">
            Tidak ada data.
          </div>
        ) : (
          items.map((s) => (
            <div key={s.id} className="rounded-xl border bg-white p-4 shadow-card">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="font-semibold text-black">
                    {s.user_name || `User #${s.user_id}`}
                  </div>
                  <div className="text-xs text-textfont">
                    {s.campaign_name || '-'} • {s.challenge_name || `#${s.challenge_id}`}
                  </div>
                </div>
                <span
                  className={
                    'inline-flex h-6 items-center rounded-full px-3 text-xs font-semibold ' +
                    (s.status === 'approved'
                      ? 'bg-green text-success'
                      : s.status === 'rejected'
                      ? 'bg-merahmuda text-error'
                      : 'bg-orange text-pending')
                  }
                >
                  {s.status}
                </span>
              </div>

              <div className="mt-2 text-sm">
                <div className="text-textfont">
                  Platform: <b className="text-black">{s.platform}</b>
                </div>
                <a
                  href={s.content_url}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-1 inline-flex items-center gap-1 text-red underline"
                >
                  Lihat Konten <HiOutlineExternalLink />
                </a>
                {s.caption && <p className="mt-2 text-black/80 text-sm">{s.caption}</p>}
                <div className="mt-2 text-xs text-textfont">
                  Dikirim: {new Date(s.created_at).toLocaleString('id-ID')}
                </div>
              </div>

              <div className="mt-3 flex items-center gap-2">
                <button
                  onClick={() => approve(s.id)}
                  disabled={s.status !== 'submitted'}
                  className="rounded-md border border-success px-3 py-1 text-xs font-medium text-success disabled:opacity-50"
                >
                  Approve
                </button>
                <button
                  onClick={() => reject(s.id)}
                  disabled={s.status !== 'submitted'}
                  className="rounded-md border border-error px-3 py-1 text-xs font-medium text-error disabled:opacity-50"
                >
                  Reject
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Table desktop */}
      <div className="mt-3 hidden overflow-x-auto rounded-2xl bg-white shadow-card ring-1 ring-stroke md:block">
        <div className="h-1 w-full bg-gradient-to-r from-red to-black" />
        <table className="min-w-full table-auto">
          <thead className="bg-whiten">
            <tr className="text-left text-[13px] font-semibold text-graydark">
              <th className="px-4 py-3">#</th>
              <th className="px-4 py-3">User</th>
              <th className="px-4 py-3">Campaign / Challenge</th>
              <th className="px-4 py-3">Platform</th>
              <th className="px-4 py-3">URL</th>
              <th className="px-4 py-3">Caption</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Tanggal</th>
              <th className="px-4 py-3 text-center">Aksi</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td className="px-4 py-6 text-sm" colSpan={9}>
                  Memuat…
                </td>
              </tr>
            ) : items.length === 0 ? (
              <tr>
                <td className="px-4 py-6 text-sm" colSpan={9}>
                  Tidak ada data.
                </td>
              </tr>
            ) : (
              items.map((s, i) => (
                <tr key={s.id} className="border-t border-stroke align-top hover:bg-gray-2">
                  <td className="px-4 py-3 text-sm text-textfont">
                    {(page - 1) * perPage + i + 1}
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-medium text-black">
                      {s.user_name || `User #${s.user_id}`}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="text-sm text-black">{s.campaign_name || '-'}</div>
                    <div className="text-xs text-textfont">
                      {s.challenge_name || `#${s.challenge_id}`}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-sm">{s.platform}</td>
                  <td className="px-4 py-3">
                    <a
                      href={s.content_url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-sm text-red underline"
                    >
                      Lihat <HiOutlineExternalLink />
                    </a>
                  </td>
                  <td className="max-w-[320px] px-4 py-3 text-sm">
                    <div className="line-clamp-3">{s.caption || '-'}</div>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={
                        'inline-flex h-6 items-center rounded-full px-3 text-xs font-semibold ' +
                        (s.status === 'approved'
                          ? 'bg-green text-success'
                          : s.status === 'rejected'
                          ? 'bg-merahmuda text-error'
                          : 'bg-orange text-pending')
                      }
                    >
                      {s.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-sm">
                    {new Date(s.created_at).toLocaleString('id-ID')}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex justify-center gap-2">
                      <button
                        onClick={() => approve(s.id)}
                        disabled={s.status !== 'submitted'}
                        className="rounded-md border border-success px-3 py-1 text-xs font-medium text-success disabled:opacity-50"
                      >
                        Approve
                      </button>
                      <button
                        onClick={() => reject(s.id)}
                        disabled={s.status !== 'submitted'}
                        className="rounded-md border border-error px-3 py-1 text-xs font-medium text-error disabled:opacity-50"
                      >
                        Reject
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className="mt-3">
        <Pagination currentPage={page} totalPages={lastPage} onPageChange={(p) => setPage(p)} />
      </div>
    </>
  );
}
