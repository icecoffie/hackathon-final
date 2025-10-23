import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Breadcrumb from '../component/Breadcrumb.tsx';
import Pagination from '../component/Pagination.tsx';
import SearchBar from '../component/SearchBar.tsx';
import axios from 'axios';
import Swal from 'sweetalert2';

const VITE_API_URL = import.meta.env.VITE_API_URL as string;
const RAW_API = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");
const API_ORIGIN = RAW_API.replace(/\/api$/, "");

const toAbs = (u?: string | null) => {
  if (!u) return "";
  if (/^https?:\/\//i.test(u)) return u;
  if (u.startsWith("/")) return API_ORIGIN + u;
  return `${API_ORIGIN}/${u}`;
};

type Campaign = {
  id: number;
  name: string;
  description?: string | null;
  start_date?: string | null; // YYYY-MM-DD
  end_date?: string | null;   // YYYY-MM-DD
  status: 'draft' | 'active' | 'closed' | string;
  challenges_count?: number;
  challenges?: any[];
  image_url?: string | null;
};

type ChallengeType = 'weekly' | 'monthly' | 'one_off';
type ChallengeStatus = 'active' | 'draft';

const STATUSES = ['draft', 'active'] as const;

export default function CampaignList() {
  const navigate = useNavigate();
  const token = localStorage.getItem('token');

  const authHeader = useMemo(
    () => (token ? { Authorization: `Bearer ${token}` } : {}),
    [token],
  );

  const [loading, setLoading] = useState(true);
  const [rows, setRows] = useState<Campaign[]>([]);
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | Campaign['status']>('all');

  // pagination (client side)
  const [page, setPage] = useState(1);
  const perPage = 10;

  // modal states (Campaign)
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState({
    name: '',
    description: '',
    start_date: '',
    end_date: '',
    status: 'draft',
  });
  const [imageFile, setImageFile] = useState<File | null>(null);

  // modal states (Challenge editor)
  const [challengeModalOpen, setChallengeModalOpen] = useState(false);
  const [challengeCampaignId, setChallengeCampaignId] = useState<number | null>(null);
  const [editingChallengeId, setEditingChallengeId] = useState<number | null>(null);
  const [challengeForm, setChallengeForm] = useState<{
    name: string;
    description: string;
    type: ChallengeType;
    start_at: string;
    end_at: string;
    base_points: number;
    rules: string;
    status: ChallengeStatus;
  }>({
    name: '',
    description: '',
    type: 'weekly',
    start_at: '',
    end_at: '',
    base_points: 0,
    rules: '',
    status: 'draft',
  });
  const [challengeImage, setChallengeImage] = useState<File | null>(null);

  // modal list challenge
  const [listModalOpen, setListModalOpen] = useState(false);
  const [listLoading, setListLoading] = useState(false);
  const [listCampaign, setListCampaign] = useState<Campaign | null>(null);
  const [challengeList, setChallengeList] = useState<any[]>([]);

  // ====== Fetch ======
  const fetchCampaigns = async () => {
    try {
      setLoading(true);
      const res = await axios.get<Campaign[] | { data?: Campaign[] }>(
        `${VITE_API_URL}/campaigns`,
        { headers: authHeader }
      );

      const raw = res.data as any;
      const arr: Campaign[] = Array.isArray(raw) ? raw : (raw?.data ?? []);
      const list = arr.map((c) => ({
        ...c,
        challenges_count:
          typeof c.challenges_count === 'number'
            ? c.challenges_count
            : Array.isArray(c.challenges)
              ? c.challenges.length
              : 0,
      }));

      setRows(list);
    } catch (e: any) {
      console.error('Fetch campaigns error', e);
      Swal.fire('Gagal', 'Tidak dapat memuat campaign', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCampaigns();
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter((r) => {
      const name = (r.name || '').toLowerCase();
      const desc = (r.description || '').toLowerCase();
      const matchQ = !q || name.includes(q) || desc.includes(q);
      const matchStatus = statusFilter === 'all' || r.status === statusFilter;
      return matchQ && matchStatus;
    });
  }, [rows, query, statusFilter]);

  const totalPages = Math.ceil(filtered.length / perPage) || 1;
  const paginated = useMemo(
    () => filtered.slice((page - 1) * perPage, page * perPage),
    [filtered, page],
  );

  useEffect(() => {
    setPage(1);
  }, [query, statusFilter]);

  // ====== Modal helpers (Campaign) ======
  const resetForm = () => {
    setEditingId(null);
    setForm({
      name: '',
      description: '',
      start_date: '',
      end_date: '',
      status: 'draft',
    });
    setImageFile(null);
  };

  const openCreate = () => {
    resetForm();
    setModalOpen(true);
  };

  const openEdit = (row: Campaign) => {
    setEditingId(row.id);
    setForm({
      name: row.name || '',
      description: row.description || '',
      start_date: (row.start_date || '').slice(0, 10),
      end_date: (row.end_date || '').slice(0, 10),
      status: (row.status as any) || 'draft',
    });
    setImageFile(null);
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setTimeout(() => resetForm(), 200);
  };

  const onChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
  };

  // ====== Modal helpers (Challenge) ======
  const resetChallengeForm = () => {
    setEditingChallengeId(null);
    setChallengeForm({
      name: '',
      description: '',
      type: 'weekly',
      start_at: '',
      end_at: '',
      base_points: 0,
      rules: '',
      status: 'draft',
    });
    setChallengeImage(null);
  };

  const openChallengeCreate = (campaignId: number) => {
    setEditingChallengeId(null);
    setChallengeCampaignId(campaignId);
    resetChallengeForm();
    setChallengeModalOpen(true);
  };

  const closeChallengeModal = () => {
    setChallengeModalOpen(false);
    setTimeout(() => {
      setChallengeCampaignId(null);
      resetChallengeForm();
    }, 150);
  };

  const onChallengeChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;

    setChallengeForm((f) => {
      if (name === 'type' && value === 'one_off') {
        return { ...f, type: value as ChallengeType, start_at: '', end_at: '' };
      }
      return { ...f, [name]: name === 'base_points' ? Number(value) : value };
    });
  };

  // ====== CRUD Calls (Campaign) ======
  const createCampaign = async () => {
    try {
      const fd = new FormData();
      fd.append('name', form.name);
      if (form.description) fd.append('description', form.description);
      if (form.start_date) fd.append('start_date', form.start_date);
      if (form.end_date) fd.append('end_date', form.end_date);
      fd.append('status', form.status || 'draft');
      if (imageFile) fd.append('image', imageFile);

      const { data: created } = await axios.post(
        `${VITE_API_URL}/campaigns`,
        fd,
        { headers: { ...authHeader, 'Content-Type': 'multipart/form-data' } },
      );

      Swal.fire('Berhasil', 'Campaign berhasil dibuat', 'success');
      closeModal();
      await fetchCampaigns();

      const go = await Swal.fire({
        icon: 'question',
        title: 'Tambah Challenge sekarang?',
        text: 'Kamu bisa menambahkan challenge beserta reward point.',
        showCancelButton: true,
        confirmButtonText: 'Tambah Challenge',
        cancelButtonText: 'Nanti',
      });
      if (go.isConfirmed && created?.id) {
        openChallengeCreate(created.id);
      }
    } catch (e: any) {
      console.error('Create error', e);
      const msg =
        e?.response?.data?.message ||
        e?.response?.data?.error ||
        'Gagal membuat campaign';
      Swal.fire('Gagal', msg, 'error');
    }
  };

  const updateCampaign = async () => {
    if (!editingId) return;
    try {
      const fd = new FormData();
      fd.append('name', form.name);
      if (form.description !== undefined) fd.append('description', form.description);
      if (form.start_date) fd.append('start_date', form.start_date);
      if (form.end_date) fd.append('end_date', form.end_date);
      fd.append('status', form.status || 'draft');
      if (imageFile) fd.append('image', imageFile);

      await axios.post(
        `${VITE_API_URL}/campaigns/${editingId}?_method=PUT`,
        fd,
        { headers: { ...authHeader, 'Content-Type': 'multipart/form-data' } },
      );

      Swal.fire('Berhasil', 'Campaign berhasil diperbarui', 'success');
      closeModal();
      fetchCampaigns();
    } catch (e: any) {
      console.error('Update error', e);
      const msg =
        e?.response?.data?.message ||
        e?.response?.data?.error ||
        'Gagal memperbarui campaign';
      Swal.fire('Gagal', msg, 'error');
    }
  };

  const deleteCampaign = async (id: number) => {
    const ok = await Swal.fire({
      icon: 'warning',
      title: 'Hapus campaign?',
      text: 'Tindakan ini tidak dapat dibatalkan.',
      showCancelButton: true,
      confirmButtonText: 'Hapus',
      cancelButtonText: 'Batal',
      confirmButtonColor: '#dc2626',
    });
    if (!ok.isConfirmed) return;

    try {
      await axios.delete(`${VITE_API_URL}/campaigns/${id}`, { headers: authHeader });
      Swal.fire('Berhasil', 'Campaign dihapus', 'success');
      fetchCampaigns();
    } catch (e: any) {
      console.error('Delete error', e);
      const msg =
        e?.response?.data?.message ||
        e?.response?.data?.error ||
        'Gagal menghapus campaign';
      Swal.fire('Gagal', msg, 'error');
    }
  };

  const updateStatus = async (id: number, status: Campaign['status']) => {
    try {
      await axios.patch(
        `${VITE_API_URL}/campaigns/${id}/status`,
        { status },
        { headers: authHeader },
      );
      fetchCampaigns();
    } catch {
      Swal.fire('Gagal', 'Tidak dapat mengubah status', 'error');
    }
  };

  // ====== Challenge API (Create / Update) ======
  const createChallenge = async () => {
    if (!challengeCampaignId) {
      Swal.fire('Gagal', 'Campaign tidak diketahui', 'error');
      return;
    }
    try {
      const fd = new FormData();
      fd.append('campaign_id', String(challengeCampaignId));
      fd.append('name', challengeForm.name);
      if (challengeForm.description) fd.append('description', challengeForm.description);
      fd.append('type', challengeForm.type);
      if (challengeForm.type !== 'one_off') {
        fd.append('start_at', challengeForm.start_at);
        fd.append('end_at', challengeForm.end_at);
      }
      fd.append('base_points', String(challengeForm.base_points));
      if (challengeForm.rules) fd.append('rules', challengeForm.rules);
      fd.append('status', challengeForm.status);
      if (challengeImage) fd.append('image', challengeImage);

      await axios.post(
        `${VITE_API_URL}/challenges`,
        fd,
        { headers: { ...authHeader, 'Content-Type': 'multipart/form-data' } },
      );
      Swal.fire('Berhasil', 'Challenge berhasil dibuat', 'success');
      setChallengeModalOpen(false);
      if (listModalOpen && listCampaign?.id) await fetchChallengeList(listCampaign.id);
      fetchCampaigns();
    } catch (e: any) {
      console.error('Create challenge error', e);
      const msg =
        e?.response?.data?.message ||
        e?.response?.data?.error ||
        'Gagal membuat challenge';
      Swal.fire('Gagal', msg, 'error');
    }
  };

  const updateChallengeById = async () => {
    if (!editingChallengeId || !challengeCampaignId) return;
    try {
      const fd = new FormData();
      fd.append('campaign_id', String(challengeCampaignId));
      fd.append('name', challengeForm.name);
      if (challengeForm.description) fd.append('description', challengeForm.description);
      fd.append('type', challengeForm.type);
      fd.append('start_at', challengeForm.start_at);
      fd.append('end_at', challengeForm.end_at);
      fd.append('base_points', String(challengeForm.base_points));
      if (challengeForm.rules) fd.append('rules', challengeForm.rules);
      fd.append('status', challengeForm.status);
      if (challengeImage) fd.append('image', challengeImage);

      await axios.post(
        `${VITE_API_URL}/challenges/${editingChallengeId}?_method=PUT`,
        fd,
        { headers: { ...authHeader, 'Content-Type': 'multipart/form-data' } },
      );
      Swal.fire('Berhasil', 'Challenge diperbarui', 'success');
      setChallengeModalOpen(false);
      if (listCampaign?.id) await fetchChallengeList(listCampaign.id);
      fetchCampaigns();
    } catch (e: any) {
      const msg =
        e?.response?.data?.message ||
        e?.response?.data?.error ||
        'Gagal memperbarui challenge';
      Swal.fire('Gagal', msg, 'error');
    }
  };

  const deleteChallengeById = async (id: number) => {
    const ok = await Swal.fire({
      icon: 'warning',
      title: 'Hapus challenge?',
      text: 'Tindakan ini tidak dapat dibatalkan.',
      showCancelButton: true,
      confirmButtonText: 'Hapus',
      cancelButtonText: 'Batal',
      confirmButtonColor: '#dc2626',
    });
    if (!ok.isConfirmed) return;

    try {
      await axios.delete(`${VITE_API_URL}/challenges/${id}`, { headers: authHeader });
      Swal.fire('Berhasil', 'Challenge dihapus', 'success');
      if (listCampaign?.id) await fetchChallengeList(listCampaign.id);
    } catch {
      Swal.fire('Gagal', 'Tidak dapat menghapus challenge', 'error');
    }
  };

  // ====== List Challenge (load & modal) ======
  const fetchChallengeList = async (campaignId: number) => {
    setListLoading(true);
    try {
      const res = await axios.get<any>(`${VITE_API_URL}/challenges`, {
        params: { campaign_id: campaignId },
        headers: authHeader,
      });
      const arr: any[] = Array.isArray(res.data) ? res.data : (res.data?.data ?? []);
      setChallengeList(arr);
    } catch {
      Swal.fire('Gagal', 'Tidak dapat memuat daftar challenge', 'error');
    } finally {
      setListLoading(false);
    }
  };

  const openChallengeList = async (campaign: Campaign) => {
    setListCampaign(campaign);
    setListModalOpen(true);
    await fetchChallengeList(campaign.id);
  };

  const openChallengeEdit = (ch: any) => {
    setListModalOpen(false);

    setEditingChallengeId(Number(ch.id));
    setChallengeCampaignId(Number(ch.campaign_id ?? listCampaign?.id ?? 0));
    setChallengeForm({
      name: ch.name ?? '',
      description: ch.description ?? '',
      type: (ch.type ?? 'weekly') as ChallengeType,
      start_at: (ch.start_at || '').slice(0, 10),
      end_at: (ch.end_at || '').slice(0, 10),
      base_points: Number(ch.base_points || 0),
      rules: ch.rules ?? '',
      status: (ch.status ?? 'draft') as ChallengeStatus,
    });
    setChallengeImage(null);
    setChallengeModalOpen(true);
  };


  // ====== UI ======
  const totalShown = filtered.length;

  return (
    <>
      <Breadcrumb pageName="Campaign" />

      {/* HERO STRIP */}
      <section className="mb-4 overflow-hidden rounded-2xl text-white">
        <div className="bg-gradient-to-r from-red to-black px-5 py-4">
          <div className="flex flex-col gap-1 md:flex-row md:items-end md:justify-between">
            <div>
              <h1 className="font-extrabold text-title-sm">Campaign</h1>
              <p className="text-white/80 text-xs">
                Kelola campaign, periode & challenge • <b>Total {totalShown}</b>
              </p>
            </div>
            <div className="flex items-center gap-2">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as any)}
                className="rounded-md border border-white/30 bg-white/10 px-3 py-2 text-sm text-white"
              >
                <option className="text-black" value="all">Semua Status</option>
                <option className="text-black" value="draft">Draft</option>
                <option className="text-black" value="active">Active</option>
              </select>
              <button
                onClick={openCreate}
                className="rounded-md bg-gradient-to-r from-red to-black px-4 py-2 text-sm font-semibold text-white"
              >
                + Campaign
              </button>
            </div>
          </div>
        </div>
        <div className="h-1 w-full bg-gradient-to-b from-black/10 to-transparent" />
      </section>

      {/* Filter bar bawah (search) */}
      <div className="mb-3 flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
        <div className="text-sm text-textfont">
          Menampilkan <b>{paginated.length}</b> dari <b>{totalShown}</b> campaign
        </div>
        <div className="flex items-center gap-2">
          <SearchBar onSearch={(q) => setQuery(q)} placeholder="Cari campaign…" />
        </div>
      </div>

      {/* Tabel */}
      <div className="w-full overflow-x-auto rounded-2xl bg-white shadow-card ring-1 ring-stroke">
        <div className="h-1 w-full bg-gradient-to-r from-red to-black" />
        <table className="w-full table-auto">
          <thead className="bg-whiten">
            <tr className="text-left text-[15px] font-semibold text-graydark">
              <th className="px-4 py-3">No.</th>
              <th className="px-4 py-3">Nama</th>
              <th className="px-4 py-3">Periode</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">#Challenge</th>
              <th className="px-4 py-3 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={6} className="px-4 py-6 text-center text-textfont">Memuat…</td>
              </tr>
            ) : paginated.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-6 text-center text-textfont">Tidak ada campaign.</td>
              </tr>
            ) : (
              paginated.map((c, i) => (
                <tr key={c.id} className="border-b border-stroke hover:bg-gray-2">
                  <td className="px-4 py-3">{(page - 1) * perPage + i + 1}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      {c.image_url && (
                        <img
                          src={toAbs(c.image_url)}
                          alt=""
                          className="h-8 w-8 rounded object-cover ring-1 ring-gray500"
                        />
                      )}
                      <div>
                        <div className="font-semibold text-black">{c.name}</div>
                        {c.description && (
                          <div className="text-xs text-textfont line-clamp-1">
                            {c.description}
                          </div>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="text-sm text-black">
                      {(c.start_date && new Date(c.start_date).toLocaleDateString('id-ID')) || '-'} — {(c.end_date && new Date(c.end_date).toLocaleDateString('id-ID')) || '-'}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <select
                      value={c.status}
                      onChange={(e) => updateStatus(c.id, e.target.value)}
                      className="rounded-md border border-colorborder px-2 py-1 text-xs text-black focus:outline-none focus:ring-2 focus:ring-primaryBrandSecond"
                    >
                      {STATUSES.map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </td>
                  <td className="px-4 py-3">{c.challenges_count ?? c.challenges?.length ?? 0}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        onClick={() => openEdit(c)}
                        className="rounded-md border border-colorborder px-3 py-1 text-xs text-black hover:bg-presentase"
                      >
                        Edit
                      </button>

                      <button
                        onClick={() => openChallengeList(c)}
                        className="rounded-md border border-pending px-3 py-1 text-xs text-black hover:bg-pending"
                        title="Lihat daftar challenge campaign ini"
                      >
                        Challenge
                      </button>
                      <button
                        onClick={() => deleteCampaign(c.id)}
                        className="rounded-md border border-error px-3 py-1 text-xs text-error hover:bg-merahmuda"
                      >
                        Hapus
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>

        <div className="p-3">
          <Pagination
            currentPage={page}
            totalPages={totalPages}
            onPageChange={(p) => setPage(p)}
          />
        </div>
      </div>

      {/* Modal Create / Edit Campaign */}
      {modalOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-xl overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="bg-gradient-to-r from-red to-black px-5 py-3 text-white">
              <div className="text-sm font-semibold">
                {editingId ? 'Edit Campaign' : 'Buat Campaign'}
              </div>
            </div>
            <div className="space-y-3 px-5 py-4">
              <div>
                <label className="text-xs text-textfont">Nama</label>
                <input
                  name="name"
                  value={form.name}
                  onChange={onChange}
                  className="mt-1 w-full rounded-lg border border-colorborder px-3 py-2 text-sm text-black outline-none focus:ring-2 focus:ring-primaryBrandSecond"
                  placeholder="Nama campaign"
                />
              </div>
              <div>
                <label className="text-xs text-textfont">Deskripsi</label>
                <textarea
                  name="description"
                  value={form.description}
                  onChange={onChange}
                  className="mt-1 w-full rounded-lg border border-colorborder px-3 py-2 text-sm text-black outline-none focus:ring-2 focus:ring-primaryBrandSecond"
                  rows={3}
                  placeholder="Tentang campaign"
                />
              </div>

              <div>
                <label className="text-xs text-textfont">Foto / Banner</label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => setImageFile(e.target.files?.[0] ?? null)}
                  className="mt-1 w-full rounded-lg border border-colorborder px-3 py-2 text-sm"
                />
              </div>
              {challengeForm.type !== 'one_off' && (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="text-xs text-textfont">Mulai</label>
                    <input
                      type="date"
                      name="start_at"
                      value={challengeForm.start_at}
                      onChange={onChallengeChange}
                      className="mt-1 w-full rounded-lg border border-colorborder px-3 py-2 text-sm text-black outline-none focus:ring-2 focus:ring-primaryBrandSecond"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-textfont">Selesai</label>
                    <input
                      type="date"
                      name="end_at"
                      value={challengeForm.end_at}
                      onChange={onChallengeChange}
                      className="mt-1 w-full rounded-lg border border-colorborder px-3 py-2 text-sm text-black outline-none focus:ring-2 focus:ring-primaryBrandSecond"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="text-xs text-textfont">Status</label>
                <select
                  name="status"
                  value={form.status}
                  onChange={onChange}
                  className="mt-1 w-full rounded-lg border border-colorborder px-3 py-2 text-sm text-black outline-none focus:ring-2 focus:ring-primaryBrandSecond"
                >
                  {STATUSES.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="flex items-center justify-end gap-2 border-t px-5 py-3">
              <button
                onClick={closeModal}
                className="rounded-md border border-colorborder px-4 py-2 text-sm text-black hover:bg-gray-3"
              >
                Batal
              </button>
              <button
                onClick={editingId ? updateCampaign : createCampaign}
                className="rounded-md bg-gradient-to-r from-red to-black px-4 py-2 text-sm font-semibold text-white"
              >
                {editingId ? 'Simpan Perubahan' : 'Buat Campaign'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Create/Edit Challenge */}
      {challengeModalOpen && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-xl overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="bg-gradient-to-r from-red to-black px-5 py-3 text-white">
              <div className="text-sm font-semibold">
                {editingChallengeId ? 'Edit Challenge' : 'Buat Challenge'}
              </div>
              {challengeCampaignId && (
                <div className="mt-1 text-xs text-white/80">
                  Campaign ID: <b>{challengeCampaignId}</b>
                </div>
              )}
            </div>

            <div className="space-y-3 px-5 py-4">
              <div>
                <label className="text-xs text-textfont">Nama Challenge</label>
                <input
                  name="name"
                  value={challengeForm.name}
                  onChange={onChallengeChange}
                  className="mt-1 w-full rounded-lg border border-colorborder px-3 py-2 text-sm text-black outline-none focus:ring-2 focus:ring-primaryBrandSecond"
                  placeholder="Nama challenge"
                />
              </div>

              <div>
                <label className="text-xs text-textfont">Deskripsi</label>
                <textarea
                  name="description"
                  value={challengeForm.description}
                  onChange={onChallengeChange}
                  className="mt-1 w-full rounded-lg border border-colorborder px-3 py-2 text-sm text-black outline-none focus:ring-2 focus:ring-primaryBrandSecond"
                  rows={3}
                  placeholder="Deskripsi / instruksi singkat"
                />
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="text-xs text-textfont">Tipe</label>
                  <select
                    name="type"
                    value={challengeForm.type}
                    onChange={onChallengeChange}
                    className="mt-1 w-full rounded-lg border border-colorborder px-3 py-2 text-sm text-black outline-none focus:ring-2 focus:ring-primaryBrandSecond"
                  >
                    <option value="weekly">weekly</option>
                    <option value="monthly">monthly</option>
                    <option value="one_off">one_off</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs text-textfont">Status</label>
                  <select
                    name="status"
                    value={challengeForm.status}
                    onChange={onChallengeChange}
                    className="mt-1 w-full rounded-lg border border-colorborder px-3 py-2 text-sm text-black outline-none focus:ring-2 focus:ring-primaryBrandSecond"
                  >
                    <option value="draft">draft</option>
                    <option value="active">active</option>
                  </select>
                </div>
              </div>
              {challengeForm.type !== 'one_off' && (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="text-xs text-textfont">Mulai</label>
                    <input
                      type="date"
                      name="start_at"
                      value={challengeForm.start_at}
                      onChange={onChallengeChange}
                      className="mt-1 w-full rounded-lg border border-colorborder px-3 py-2 text-sm text-black outline-none focus:ring-2 focus:ring-primaryBrandSecond"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-textfont">Selesai</label>
                    <input
                      type="date"
                      name="end_at"
                      value={challengeForm.end_at}
                      onChange={onChallengeChange}
                      className="mt-1 w-full rounded-lg border border-colorborder px-3 py-2 text-sm text-black outline-none focus:ring-2 focus:ring-primaryBrandSecond"
                    />
                  </div>
                </div>
              )}


              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="text-xs text-textfont">Reward Points</label>
                  <input
                    type="number"
                    min={0}
                    name="base_points"
                    value={challengeForm.base_points}
                    onChange={onChallengeChange}
                    className="mt-1 w-full rounded-lg border border-colorborder px-3 py-2 text-sm text-black outline-none focus:ring-2 focus:ring-primaryBrandSecond"
                    placeholder="0"
                  />
                </div>
                <div>
                  <label className="text-xs text-textfont">Rules (opsional)</label>
                  <input
                    name="rules"
                    value={challengeForm.rules}
                    onChange={onChallengeChange}
                    className="mt-1 w-full rounded-lg border border-colorborder px-3 py-2 text-sm text-black outline-none focus:ring-2 focus:ring-primaryBrandSecond"
                    placeholder="Aturan singkat"
                  />
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 border-t px-5 py-3">
              <button
                onClick={closeChallengeModal}
                className="rounded-md border border-colorborder px-4 py-2 text-sm text-black hover:bg-gray-3"
              >
                Batal
              </button>
              <button
                onClick={editingChallengeId ? updateChallengeById : createChallenge}
                className="rounded-md bg-gradient-to-r from-red to-black px-4 py-2 text-sm font-semibold text-white"
              >
                {editingChallengeId ? 'Simpan Perubahan' : 'Buat Challenge'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal List Challenge */}
      {listModalOpen && (
        <div className="fixed inset-0 z-[75] flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-3xl overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="bg-gradient-to-r from-red to-black px-5 py-3 text-white">
              <div className="text-sm font-semibold">
                Daftar Challenge — {listCampaign?.name ?? 'Campaign'}
              </div>
            </div>

            <div className="p-4">
              <div className="mb-3 flex items-center justify-between">
                <div className="text-sm text-textfont">
                  {listLoading ? 'Memuat…' : `Total ${challengeList.length} challenge`}
                </div>
                {listCampaign && (
                  <button
                    onClick={() => {
                      setListModalOpen(false);
                      openChallengeCreate(listCampaign.id);
                    }}
                    className="rounded-md bg-gradient-to-r from-red to-black px-3 py-1.5 text-sm font-semibold text-white"
                  >
                    + Challenge
                  </button>
                )}
              </div>

              {listLoading ? (
                <div className="h-32 rounded-xl bg-gray-2 animate-pulse" />
              ) : challengeList.length === 0 ? (
                <p className="text-sm text-textfont">Belum ada challenge.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="min-w-full text-sm">
                    <thead className="bg-whiten text-graydark">
                      <tr>
                        <th className="px-3 py-2 text-left">Nama</th>
                        <th className="px-3 py-2 text-left">Tipe</th>
                        <th className="px-3 py-2 text-left">Periode</th>
                        <th className="px-3 py-2 text-left">Pts</th>
                        <th className="px-3 py-2 text-left">Status</th>
                        <th className="px-3 py-2 text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody>
                      {challengeList.map((ch: any) => (
                        <tr key={ch.id} className="border-t border-stroke hover:bg-gray-2">
                          <td className="px-3 py-2 font-semibold text-black">{ch.name}</td>
                          <td className="px-3 py-2">{ch.type}</td>
                          <td className="px-3 py-2">
                            {(ch.start_at || '').slice(0, 10)} — {(ch.end_at || '').slice(0, 10)}
                          </td>
                          <td className="px-3 py-2">{ch.base_points}</td>
                          <td className="px-3 py-2">{ch.status}</td>
                          <td className="px-3 py-2">
                            <div className="flex items-center justify-end gap-2">
                              <button
                                onClick={() => openChallengeEdit(ch)}
                                className="rounded-md border border-colorborder px-3 py-1 text-xs text-black hover:bg-gray-3"
                              >
                                Edit
                              </button>
                              <button
                                onClick={() => deleteChallengeById(ch.id)}
                                className="rounded-md border border-error px-3 py-1 text-xs text-error hover:bg-merahmuda"
                              >
                                Hapus
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-2 border-t px-5 py-3">
              <button
                onClick={() => setListModalOpen(false)}
                className="rounded-md border border-colorborder px-4 py-2 text-sm text-black hover:bg-gray-3"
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
