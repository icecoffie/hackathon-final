// src/pages/DashboardUser.tsx
import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import Header from "../Header";
import { api } from "../../api";

type AppUser = {
  id: number;
  name?: string;
  full_name?: string;
  email: string;
  status: "pending" | "active" | "suspended" | string;
  address?: string;
  province?: string;
  city?: string;
  postal_code?: string;
  phone_number?: string;
  referral_code?: string;
  points?: number;
  total_points?: number;
  avatar_url?: string | null; // ⬅️ NEW
};

type Challenge = {
  id: number;
  campaign_id: number;
  name: string;
  type: "weekly" | "monthly" | "one_off" | string;
  start_at: string;
  end_at: string;
  base_points: number;
  status: "active" | "draft" | "closed" | string;
};

type Campaign = {
  id: number;
  name: string;
  description?: string;
  status: string;
  challenges?: Challenge[];
};

type LeaderRow = {
  id?: number;
  user_id?: number;
  name?: string;
  full_name?: string;
  points: number;
  avatar_url?: string | null;
};

type Tier = {
  id: number;
  name: string;
  slug: string;
  level: number;
  min_points: number;
  benefits?: string[] | null;
  is_active: boolean;
};

type MeTierResp = {
  points: number;
  current_tier: { id: number; name: string; slug: string; level: number; min_points: number } | null;
  next_tier: { id: number; name: string; slug: string; level: number; min_points: number } | null;
  points_to_next: number;
  progress_to_next: number;
};

function TierIcon({ slug, level, className }: { slug?: string; level?: number; className?: string }) {
  const key = slug || (level && (level >= 3 ? "alpha-circuit" : level === 2 ? "roadbreaker" : "igniter")) || "none";
  const cls = className || "h-4 w-4";
  if (key === "alpha-circuit") {
    return (
      <svg viewBox="0 0 24 24" className={cls} aria-hidden="true">
        <defs>
          <linearGradient id="gold" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#FDE68A" />
            <stop offset="50%" stopColor="#F59E0B" />
            <stop offset="100%" stopColor="#FDE68A" />
          </linearGradient>
        </defs>
        <path fill="url(#gold)" d="M12 2l2.6 5.3 5.8.8-4.2 4.1 1 5.8L12 15.8 6.8 18l1-5.8-4.2-4.1 5.8-.8L12 2z" />
      </svg>
    );
  }
  if (key === "roadbreaker") {
    return (
      <svg viewBox="0 0 24 24" className={cls} aria-hidden="true">
        <linearGradient id="silver" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#E5E7EB" />
          <stop offset="100%" stopColor="#9CA3AF" />
        </linearGradient>
        <circle cx="12" cy="12" r="9" fill="url(#silver)" />
        <path d="M12 6v6l4 2" stroke="#374151" strokeWidth="1.5" fill="none" strokeLinecap="round" />
      </svg>
    );
  }
  if (key === "igniter") {
    return (
      <svg viewBox="0 0 24 24" className={cls} aria-hidden="true">
        <linearGradient id="bronze" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FBBF24" />
          <stop offset="100%" stopColor="#B45309" />
        </linearGradient>
        <path d="M12 3c3 3 5 5 5 8a5 5 0 11-10 0c0-3 2-5 5-8z" fill="url(#bronze)" />
      </svg>
    );
  }
  return <svg viewBox="0 0 24 24" className={cls} aria-hidden="true"><circle cx="12" cy="12" r="9" fill="#E5E7EB" /></svg>;
}

function TierPill({ name, slug, level }: { name?: string; slug?: string; level?: number }) {
  const base = "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-bold ring-1";
  const look =
    level && level >= 3
      ? "bg-yellow-50 text-yellow-800 ring-yellow-300"
      : level === 2
        ? "bg-gray-100 text-gray-800 ring-gray-300"
        : level === 1
          ? "bg-amber-50 text-amber-800 ring-amber-300"
          : "bg-slate-100 text-slate-700 ring-slate-300";
  return (
    <span className={`${base} ${look}`}>
      <TierIcon slug={slug} level={level} />
      {name || "Belum bertier"}
    </span>
  );
}

// theme per level
const levelTheme = (lvl?: number) => {
  if (lvl && lvl >= 3) {
    return {
      pill: "text-yellow-900 bg-yellow-50 ring-yellow-200",
      selectedBg: "bg-[linear-gradient(135deg,#FFF7D6,#FDE68A,#F59E0B20)]",
      border: "border-yellow-400",
      ring: "ring-2 ring-yellow-500/60",
      dot: "bg-yellow-400",
    };
  }
  if (lvl === 2) {
    return {
      pill: "text-gray-800 bg-gray-100 ring-gray-300",
      selectedBg: "bg-[linear-gradient(135deg,#F7F7F7,#E5E7EB,#9CA3AF20)]",
      border: "border-gray-400",
      ring: "ring-2 ring-gray-500/50",
      dot: "bg-gray-400",
    };
  }
  return {
    pill: "text-amber-900 bg-amber-50 ring-amber-200",
    selectedBg: "bg-[linear-gradient(135deg,#FFF1D6,#FCD34D,#B4530920)]",
    border: "border-amber-400",
    ring: "ring-2 ring-amber-500/60",
    dot: "bg-amber-500",
  };
};

const uiAvatar = (name: string) =>
  `https://ui-avatars.com/api/?name=${encodeURIComponent(name || "User")}&background=E5E7EB&color=111827&size=128`;

const withBust = (url?: string | null, bust?: string | number) => {
  if (!url) return null;
  const sep = url.includes("?") ? "&" : "?";
  return `${url}${sep}t=${bust ?? Date.now()}`;
};

// helper avatar url
const buildAvatar = (displayName: string, url?: string | null) =>
  withBust(url) || uiAvatar(displayName);

function AvatarUploader({
  user,
  onUploaded,
  setUser,
}: {
  user: AppUser | null;
  onUploaded: (url: string) => void;
  setUser: React.Dispatch<React.SetStateAction<AppUser | null>>;
}) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [busy, setBusy] = useState(false);
  const [localAvatarUrl, setLocalAvatarUrl] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (localAvatarUrl) URL.revokeObjectURL(localAvatarUrl);
    };
  }, [localAvatarUrl]);

  const handlePick = () => inputRef.current?.click();

  const onChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const inputEl = e.currentTarget;
    const file = inputEl.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      alert("File harus berupa gambar.");
      inputEl.value = "";
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      alert("Ukuran maksimal 2MB.");
      inputEl.value = "";
      return;
    }

    const token = localStorage.getItem("token");
    if (!token) {
      alert("Kamu belum login.");
      inputEl.value = "";
      return;
    }

    const previewUrl = URL.createObjectURL(file);
    setLocalAvatarUrl(previewUrl);

    const fd = new FormData();
    fd.append("avatar", file);

    setBusy(true);
    try {
      const res = await api.post<{ ok: boolean; avatar_url: string }>("/me/avatar", fd, {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "multipart/form-data",
        },
      });

      const newAvatarUrl = `${res.data.avatar_url}${
        res.data.avatar_url.includes("?") ? "&" : "?"
      }t=${Date.now()}`;

      try {
        const me = await api.get<{ user: AppUser }>("/me", {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (me.data?.user) {
          const updatedUser = { ...me.data.user, avatar_url: newAvatarUrl };
          localStorage.setItem("user", JSON.stringify(updatedUser));
          setUser(updatedUser);
        }
      } catch {
        if (user) {
          const updatedUser = { ...user, avatar_url: newAvatarUrl };
          localStorage.setItem("user", JSON.stringify(updatedUser));
          setUser(updatedUser);
        }
      }

      onUploaded(newAvatarUrl);
    } catch (err: any) {
      alert(err?.response?.data?.message || "Gagal upload avatar.");
    } finally {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      setLocalAvatarUrl(null);
      setBusy(false);
      if (inputEl) inputEl.value = "";
    }
  };

  const displayName = user?.full_name || user?.name || "Pengguna";
  const baseAvatarUrl = buildAvatar(displayName, user?.avatar_url);

  return (
    <div className="relative inline-flex flex-col items-center">
      {/* kontainer fixed biar stabil */}
      <div className="relative h-20 w-20 md:h-24 md:w-24 rounded-full overflow-hidden ring-1 ring-slate-200 shadow-sm">
        {/* gambar dasar */}
        <img
          key="base"
          src={baseAvatarUrl}
          alt={displayName}
          draggable={false}
          className="absolute inset-0 h-full w-full object-cover select-none"
          onError={(e) => {
            (e.currentTarget as HTMLImageElement).src = uiAvatar(displayName);
          }}
        />
        {/* preview dilayer di atas, tidak ganti node utama */}
        {localAvatarUrl && (
          <img
            key="preview"
            src={localAvatarUrl}
            alt="Preview avatar"
            draggable={false}
            className="absolute inset-0 h-full w-full object-cover opacity-0 data-[show=true]:opacity-100 transition-opacity duration-200 select-none"
            data-show={true}
          />
        )}
        {busy && (
          <div className="absolute inset-0 grid place-items-center bg-black/50">
            <div className="h-6 w-6 animate-spin rounded-full border-2 border-white border-t-transparent" />
          </div>
        )}
      </div>

      <button
        type="button"
        onClick={handlePick}
        disabled={busy}
        title="Ganti avatar"
        className="mt-2 rounded-md border px-3 py-1.5 text-xs font-medium hover:bg-slate-50 disabled:opacity-60"
      >
        {busy ? "Uploading..." : "Ganti Avatar"}
      </button>

      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={onChange}
      />
    </div>
  );
}

export default function DashboardUser() {
  const [user, setUser] = useState<AppUser | null>(null);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [leader, setLeader] = useState<LeaderRow[]>([]);
  const [myPoints, setMyPoints] = useState<number>(0);
  const [loading, setLoading] = useState(true);
  const [tierData, setTierData] = useState<MeTierResp | null>(null);
  const [tiers, setTiers] = useState<Tier[]>([]);
  const [selectedTierId, setSelectedTierId] = useState<number | null>(null);

  useEffect(() => {
    const s = localStorage.getItem("user");
    if (s) setUser(JSON.parse(s));
  }, []);

  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        const [cs, lb, tr] = await Promise.all([
          api.get<Campaign[] | { data?: Campaign[] }>("/campaigns"),
          api.get<LeaderRow[] | { data?: LeaderRow[] }>("/leaderboard"),
          api.get<Tier[] | { data?: Tier[] }>("/tiers"),
        ]);
        const campaignList = Array.isArray(cs.data) ? cs.data : (cs.data as any)?.data ?? [];
        const leaderList = Array.isArray(lb.data) ? lb.data : (lb.data as any)?.data ?? [];
        const tierList = Array.isArray(tr.data) ? tr.data : (tr.data as any)?.data ?? [];
        setCampaigns(campaignList);
        setLeader(leaderList);
        // PERBAIKI BARIS INI:
        setTiers(tierList.filter((t: Tier) => t.is_active).sort((a: Tier, b: Tier) =>
          a.min_points - b.min_points || a.level - b.level
        ));
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  useEffect(() => {
    if (!user || leader.length === 0) return;
    const row = leader.find((r) => (r.user_id ?? r.id) === user.id);
    if (row?.points !== undefined && row?.points !== null) setMyPoints(Number(row.points));
  }, [leader, user]);

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) return;
    (async () => {
      try {
        const res = await api.get<{ user: AppUser }>("/me", { headers: { Authorization: `Bearer ${token}` } });
        if (res.data?.user) {
          setUser(res.data.user);
          localStorage.setItem("user", JSON.stringify(res.data.user));
          const pts = res.data.user.total_points ?? res.data.user.points;
          if (pts !== undefined && pts !== null) setMyPoints(Number(pts));
        }
      } catch { }
    })();
  }, []);

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) return;
    (async () => {
      try {
        const res = await api.get<MeTierResp>("/me/tier", { headers: { Authorization: `Bearer ${token}` } });
        setTierData(res.data);
        if (typeof res.data.points === "number") setMyPoints(res.data.points);
        if (res.data.current_tier?.id) setSelectedTierId(res.data.current_tier.id);
      } catch { }
    })();
  }, []);

  useEffect(() => {
    const onFocus = () => {
      const token = localStorage.getItem("token");
      if (!token) return;
      api
        .get<MeTierResp>("/me/tier", { headers: { Authorization: `Bearer ${token}` } })
        .then((res) => {
          setTierData(res.data);
          if (typeof res.data.points === "number") setMyPoints(res.data.points);
          if (res.data.current_tier?.id) setSelectedTierId(res.data.current_tier.id);
        })
        .catch(() => { });
    };
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, []);

  const name = useMemo(() => user?.full_name || user?.name || "Pengguna", [user]);

  const activeChallenges = useMemo(() => {
    const all = (Array.isArray(campaigns) ? campaigns : []).reduce<Challenge[]>(
      (acc, c) => acc.concat(c?.challenges ?? []),
      []
    );
    return all.filter((ch) => ch.status === "active");
  }, [campaigns]);

  const progressPct = Math.max(0, Math.min(100, tierData?.progress_to_next ?? 0));
  const progressLabel = tierData?.next_tier ? `Menuju ${tierData.next_tier.name}` : "Tier tertinggi";

  const selectedTier = useMemo(
    () => tiers.find((t) => t.id === (selectedTierId ?? -1)) || (tiers.length ? tiers[0] : null),
    [tiers, selectedTierId]
  );

  if (loading) {
    return (
      <>
        <Header />
        <div className="min-h-screen bg-slate-50">
          <div className="h-40 w-full animate-pulse" style={{ background: "linear-gradient(to right, #B91C1C, #000000)" }} />
          <div className="mx-auto max-w-7xl px-4 py-6 grid grid-cols-1 md:grid-cols-3 gap-5">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="h-32 rounded-2xl bg-white/70 shadow-sm ring-1 ring-black/5 animate-pulse" />
            ))}
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <Header />
      <div className="min-h-screen bg-white">
        <section className="pt-10 pb-10 text-white" style={{ background: "linear-gradient(to right, #B91C1C, #000000)" }}>
          <div className="mx-auto max-w-7xl px-4">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div>
                <h1 className="text-2xl md:text-3xl font-extrabold leading-tight">Halo, {name}</h1>
                <p className="mt-1 text-red-200 text-sm">Selamat datang di Dashboard HPZ Crew — pantau status, poin, dan challenge aktif.</p>
              </div>
              <div className="flex gap-3">
                <Link to="/campaigns" className="rounded-lg bg-red text-red-700 px-4 py-2 text-sm font-semibold shadow hover:bg-slate-100">Lihat Challenge</Link>
                <Link to="/leaderboard" className="rounded-lg border border-white text-white px-4 py-2 text-sm font-semibold hover:bg-white/10">Leaderboard</Link>
              </div>
            </div>
            {user?.status === "pending" && (
              <div className="mt-5 rounded-xl bg-white/10 backdrop-blur border border-white/20 px-4 py-3 text-sm text-white">
                Akun kamu masih <b>pending</b>. Unggah 1 konten challenge dan tunggu validasi admin untuk <b>aktivasi akun</b>.
              </div>
            )}
          </div>
        </section>

        <section className="py-10 bg-slate-50">
          <div className="mx-auto max-w-7xl px-4 grid grid-cols-1 gap-6 md:grid-cols-3">
            {/* Status Akun + Avatar */}
            <div className="rounded-2xl bg-white shadow-md ring-1 ring-slate-200 p-6">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    <span className="h-2 w-2 rounded-full bg-slate-400" />
                    Status Akun
                  </p>
                  <p
                    className={`mt-3 text-2xl font-extrabold ${user?.status === "active"
                      ? "text-emerald-600"
                      : user?.status === "pending"
                        ? "text-amber-600"
                        : "text-rose-600"
                      }`}
                  >
                    {user?.status ?? "-"}
                  </p>
                  <p className="mt-1 text-sm text-slate-500">Email: {user?.email}</p>
                  <div className="mt-4 text-sm text-slate-600 space-y-1">
                    <p>Alamat: {user?.address || "-"}</p>
                    <p>Provinsi: {user?.province || "-"}</p>
                    <p>Kota: {user?.city || "-"}</p>
                    <p>Kode Pos: {user?.postal_code || "-"}</p>
                  </div>
                </div>

                {/* Avatar + Upload */}
                <AvatarUploader
                  user={user}
                  setUser={setUser}
                  onUploaded={(url) => {
                    setUser((prev) => prev ? { ...prev, avatar_url: url } : prev);
                  }}
                />
              </div>
            </div>

            {/* Poin Saya */}
            <div className="rounded-2xl bg-white shadow-md ring-1 ring-slate-200 p-6">
              <div className="flex items-center justify-between">
                <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <span className="h-2 w-2 rounded-full bg-red-600" />
                  Poin Saya
                </p>
                <TierPill
                  name={tierData?.current_tier?.name || undefined}
                  slug={tierData?.current_tier?.slug}
                  level={tierData?.current_tier?.level}
                />
              </div>

              <div className="mt-3 flex items-baseline gap-2">
                <p className="text-4xl font-extrabold text-red-700">{myPoints}</p>
                <span className="text-slate-500 font-semibold">pts</span>
              </div>

              <div className="mt-4">
                <div className="flex items-center justify-between text-xs text-slate-600 mb-1">
                  <span>{progressLabel}</span>
                  <span>{progressPct}%</span>
                </div>
                <div className="h-2 w-full rounded-full bg-slate-200 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-700"
                    style={{ width: `${progressPct}%`, background: "linear-gradient(to right, #B91C1C, #000000)" }}
                  />
                </div>
                {tierData?.next_tier ? (
                  <p className="mt-1 text-xs text-slate-600">
                    Kurang <b>{tierData.points_to_next}</b> poin untuk naik ke <b>{tierData.next_tier.name}</b>.
                  </p>
                ) : (
                  <p className="mt-1 text-xs text-emerald-700">Kamu sudah di tier tertinggi 🎉</p>
                )}
              </div>

              <Link to="/leaderboard" className="mt-4 inline-block text-sm font-semibold text-red-700 hover:underline">
                Lihat Leaderboard →
              </Link>
            </div>
          </div>
        </section>

        {/* ===== Tier & Benefit ===== */}
        <section className="py-8 bg-white">
          <div className="mx-auto max-w-7xl px-4">
            <div className="rounded-2xl ring-1 ring-slate-200 bg-white overflow-hidden">
              <div
                className="px-4 sm:px-6 py-4 flex items-center justify-between"
                style={{ background: "linear-gradient(to right, #B91C1C, #000000)" }}
              >
                <h3 className="text-white font-semibold">Tier & Benefit</h3>
                {tierData?.current_tier && (
                  <span className="text-xs font-semibold text-white/80">
                    Tier kamu: {tierData.current_tier.name}
                  </span>
                )}
              </div>

              {(() => {
                const fixedTiers: Tier[] = [
                  {
                    id: 1,
                    level: 1,
                    slug: "igniter",
                    name: "Igniter (Bronze)",
                    min_points: 500,
                    benefits: [
                      "Akses dasar komunitas",
                      "Merchandise Starter pack (kaos, pin, sticker)",
                      "Badge “Igniter” di leaderboard",
                      "Bonus poin +10 untuk aktivitas mingguan pertama",
                    ],
                    is_active: true,
                  },
                  {
                    id: 2,
                    level: 2,
                    slug: "roadbreaker",
                    name: "Roadbreaker (Silver)",
                    min_points: 750,
                    benefits: [
                      "Voucher diskon 20% pembelian produk TDR",
                      "Badge “Roadbreaker” di profil",
                      "Kesempatan tampil di konten kolaborasi TDR x HPZ Crew",
                    ],
                    is_active: true,
                  },
                  {
                    id: 3,
                    level: 3,
                    slug: "alpha-circuit",
                    name: "Alpha Circuit (Gold)",
                    min_points: 1000,
                    benefits: [
                      "Merchandise eksklusif TDR (jaket premium/helm limited edition)",
                      "Badge “Alpha Circuit” di leaderboard & close up profil komunitas",
                      "Undangan VIP ke event nasional HPZ (kesempatan jadi brand Ambassador)",
                    ],
                    is_active: true,
                  },
                ];

                const activeLevel = tierData?.current_tier?.level ?? 1;
                const selectedId = selectedTierId ?? activeLevel;
                const selectedTier = fixedTiers.find((t) => t.id === selectedId) ?? fixedTiers[0];

                return (
                  <>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 sm:p-6">
                      {fixedTiers.map((t) => {
                        const isActive = t.level === activeLevel;
                        const isSelected = t.id === selectedId;
                        const theme = levelTheme(t.level);

                        return (
                          <button
                            key={t.id}
                            type="button"
                            aria-pressed={isSelected}
                            onClick={() => setSelectedTierId(t.id)}
                            className={[
                              "w-full text-left rounded-xl transition shadow-sm p-4 border focus:outline-none",
                              isSelected
                                ? `bg-white border-primaryBrand ring-2 ring-primaryBrand/30`
                                : "bg-white border-colorborder hover:bg-gray-3",
                              isActive && !isSelected ? "shadow-[0_0_0_3px_rgba(185,28,28,0.15)]" : "",
                            ].join(" ")}
                          >
                            <div className="flex items-center gap-2">
                              <span
                                className={[
                                  "inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-bold ring-1",
                                  theme.pill,
                                ].join(" ")}
                              >
                                <TierIcon slug={t.slug} level={t.level} />
                                {t.name}
                              </span>
                            </div>

                            <p className="mt-3 text-sm text-slate-600">
                              Minimal <b>{t.min_points} pts</b>
                            </p>
                          </button>
                        );
                      })}
                    </div>

                    <div className="px-4 sm:px-6 pb-6">
                      <div className="rounded-xl border border-slate-200 p-4 sm:p-5 bg-slate-50">
                        <div className="flex items-center gap-2">
                          <TierIcon slug={selectedTier.slug} level={selectedTier.level} className="h-5 w-5" />
                          <h4 className="text-sm font-semibold text-slate-800">{selectedTier.name}</h4>
                          <span className="text-xs text-slate-500">· Minimal {selectedTier.min_points} pts</span>
                        </div>
                        <ul className="mt-3 space-y-2">
                          {(selectedTier.benefits ?? []).length > 0 ? (
                            selectedTier.benefits!.map((b, i) => (
                              <li key={i} className="flex items-start gap-2 text-sm text-slate-700">
                                <span className={`mt-1 h-1.5 w-1.5 rounded-full ${levelTheme(selectedTier.level).dot}`} />
                                <span>{b}</span>
                              </li>
                            ))
                          ) : (
                            <li className="text-sm text-slate-500">Belum ada benefit terdaftar.</li>
                          )}
                        </ul>
                      </div>
                    </div>
                  </>
                );
              })()}
            </div>
          </div>
        </section>

        {user?.referral_code && (
          <section className="py-10 bg-white">
            <div className="mx-auto max-w-7xl px-4">
              <div className="rounded-2xl bg-slate-50 shadow-md ring-1 ring-slate-200 p-6">
                <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <span className="h-2 w-2 rounded-full bg-indigo-600" />
                  Referral Kamu
                </p>
                <p className="mt-3 text-sm text-slate-700">
                  Bagikan link ini ke temanmu. Jika mereka daftar, kamu dapat bonus{" "}
                  <span className="whitespace-nowrap"><span className="text-error font-semibold">5</span> points</span>{" "}
                  dan jika berhasil aktivasi akun, akan mendapatkan tambahan{" "}
                  <span className="whitespace-nowrap"><span className="text-error font-semibold">25</span> points</span>!
                </p>
                <div className="mt-4 flex items-center gap-2">
                  <input
                    type="text"
                    readOnly
                    value={`${window.location.origin}/auth/signup?ref=${user.referral_code}`}
                    className="flex-1 rounded-md border border-slate-300 px-3 py-2 text-sm bg-white"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(`${window.location.origin}/auth/signup?ref=${user.referral_code}`);
                      alert("Link referral disalin!");
                    }}
                    className="rounded-md bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700"
                  >
                    Salin
                  </button>
                </div>
              </div>
            </div>
          </section>
        )}

        <section className="pb-4">
          <div className="mx-auto max-w-7xl px-4">
            <div className="rounded-2xl p-5 text-white shadow-sm" style={{ background: "linear-gradient(to right, #B91C1C, #000000)" }}>
              {user?.status === "active" ? (
                <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                  <div>
                    <p className="text-sm text-red-200">Kumpulkan poin dan tukarkan reward.</p>
                    <p className="text-lg font-semibold">Cek hadiah yang tersedia sekarang.</p>
                  </div>
                  <Link to="/rewards" className="rounded-lg bg-red px-4 py-2 text-sm font-semibold text-red-700 shadow hover:bg-slate-100">
                    Lihat Rewards
                  </Link>
                </div>
              ) : (
                <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                  <div>
                    <p className="text-sm text-red-200">Butuh aktivasi akun?</p>
                    <p className="text-lg font-semibold">Upload 1 konten challenge dan tunggu approve admin.</p>
                  </div>
                  {activeChallenges[0] && (
                    <Link to={`/challenge/${activeChallenges[0].id}/submit`} className="rounded-lg bg-white px-4 py-2 text-sm font-semibold text-red-700 shadow hover:bg-slate-100">
                      Upload Sekarang
                    </Link>
                  )}
                </div>
              )}
            </div>
          </div>
        </section>

        <section className="pb-12">
          <div className="mx-auto max-w-7xl px-4">
            <div className="rounded-2xl bg-white shadow-sm ring-1 ring-black/5 overflow-hidden">
              <div className="px-4 sm:px-6 py-3 text-white font-semibold flex items-center justify-between" style={{ background: "linear-gradient(to right, #B91C1C, #000000)" }}>
                <span>Leaderboard – Top 5</span>
                <Link to="/leaderboard" className="text-sm font-medium text-white/90 underline-offset-2 hover:underline">
                  Lihat semua →
                </Link>
              </div>
              <div className="p-4 sm:p-6">
                {/* NOTE: komponen ini cuma mini preview; leaderboard lengkap di halaman /leaderboard */}
                {leader.length === 0 ? (
                  <p className="text-sm text-slate-600">Belum ada poin.</p>
                ) : (
                  <ol className="space-y-2">
                    {leader.slice(0, 5).map((r, i) => {
                      const key = r.id ?? r.user_id ?? i;
                      return (
                        <li key={key} className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-3 py-2 hover:bg-red-50/60 transition-colors">
                          <div className="flex items-center gap-3 min-w-0">
                            <span className="inline-flex h-7 w-7 items-center justify-center rounded-full text-xs font-extrabold text-white" style={{ background: "linear-gradient(to right, #B91C1C, #000000)" }}>
                              {i + 1}
                            </span>
                            <span className="font-medium text-slate-800 truncate">
                              {r.full_name || r.name || `User #${key}`}
                            </span>
                          </div>
                          <span className="text-sm font-extrabold text-red-700">{r.points} pts</span>
                        </li>
                      );
                    })}
                  </ol>
                )}
              </div>
            </div>
          </div>
        </section>
      </div>
    </>
  );
}
