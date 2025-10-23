import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams, Link } from "react-router-dom";
import axios from "axios";
import Swal from "sweetalert2";
import Header from "../Header";

const API = (import.meta.env.VITE_API_URL as string).replace(/\/$/, "");

type Challenge = {
  id: number;
  campaign_id: number;
  name: string;
  description?: string | null;
  rules?: string | null;
  type: string;
  start_at: string | null;
  end_at: string | null;
  base_points: number;
  status: string;
};

export default function SubmitChallenge() {
  const { id } = useParams();
  const navigate = useNavigate();
  const token = localStorage.getItem("token") || "";

  const [loading, setLoading] = useState(true);
  const [challenge, setChallenge] = useState<Challenge | null>(null);
  const [platform, setPlatform] = useState("");
  const [contentUrl, setContentUrl] = useState("");
  const [caption, setCaption] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!token) {
      navigate("/auth/signin", { replace: true, state: { redirect: location.pathname } });
    }
  }, [token, navigate]);

  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        const res = await axios.get<Challenge>(`${API}/challenges/${id}`, {
          headers: { Accept: "application/json" },
        });
        setChallenge(res.data);
      } catch {
        setChallenge(null);
      } finally {
        setLoading(false);
      }
    })();
  }, [id]);

  const periode = useMemo(() => {
    if (!challenge) return "-";
    if (challenge.type === "one_off") return "Kapan saja";
    const s = challenge.start_at ? new Date(challenge.start_at).toLocaleDateString("id-ID") : "-";
    const e = challenge.end_at ? new Date(challenge.end_at).toLocaleDateString("id-ID") : "-";
    return `${s} — ${e}`;
  }, [challenge]);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!challenge || submitting) return;

    if (!platform) return Swal.fire({ icon: "error", title: "Pilih platform dulu" });
    if (!/^https?:\/\//i.test(contentUrl))
      return Swal.fire({ icon: "error", title: "URL konten tidak valid" });

    try {
      setSubmitting(true);
      await axios.post(
        `${API}/challenges/${challenge.id}/submissions`,
        { platform, content_url: contentUrl, caption },
        {
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
        }
      );
      Swal.fire({
        icon: "success",
        title: "Berhasil submit!",
        text: "Konten kamu menunggu review admin.",
        timer: 1600,
        showConfirmButton: false,
      });
      navigate(`/`);
    } catch (err: any) {
      const msg = err?.response?.data?.message || "Sudah pernah ikut challenge / proses review oleh admin.";
      Swal.fire({ icon: "error", title: "Oops", text: msg });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <Header />

      {/* HERO */}
      <section
        className="pt-24 pb-10 text-white"
        style={{ background: "linear-gradient(to right, #B91C1C, #000000)" }}
      >
        <div className="mx-auto max-w-7xl px-4">
          <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight">
            {loading ? "Memuat..." : challenge?.name || "Submit Challenge"}
          </h1>
          <p className="text-red-200 mt-1">
            Unggah bukti kontenmu untuk mengikuti challenge ini.
          </p>
        </div>
      </section>

      {/* BODY */}
      <section className="py-12 bg-gray-50 min-h-screen">
        <div className="mx-auto max-w-6xl px-4">
          <div className="mb-6 text-sm text-slate-600">
            <Link to="/dashboard" className="text-red-700 hover:underline">
              Dashboard
            </Link>
            <span className="mx-2">/</span>
            <span>Submit Challenge</span>
          </div>

          {loading ? (
            <div className="h-32 animate-pulse bg-slate-100 rounded-xl" />
          ) : !challenge ? (
            <div className="p-6 text-sm text-rose-700 bg-rose-50 border border-rose-200 rounded-xl">
              Challenge tidak ditemukan atau sudah tidak aktif.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {/* Kiri: info challenge */}
              <div className="bg-white rounded-2xl shadow-md ring-1 ring-slate-200 p-6">
                <h2 className="text-xl font-bold text-slate-900 mb-2">
                  {challenge.name}
                </h2>
                <p className="text-sm text-slate-700 mb-4 whitespace-pre-line">
                  {challenge.description || "Tidak ada deskripsi."}
                </p>

                <div className="space-y-1.5 text-sm text-slate-600">
                  <div>
                    <span className="font-semibold text-slate-800">Periode:</span>{" "}
                    {periode}
                  </div>
                  <div>
                    <span className="font-semibold text-slate-800">Bonus Point:</span>{" "}
                    {challenge.base_points}
                  </div>
                  <div>
                    <span className="font-semibold text-slate-800">Status:</span>{" "}
                    <span
                      className={`font-semibold ${
                        challenge.status === "active"
                          ? "text-green-600"
                          : "text-slate-500"
                      }`}
                    >
                      {challenge.status}
                    </span>
                  </div>
                </div>

                {challenge.rules && (
                  <div className="mt-4 rounded-lg bg-slate-50 border border-slate-200 p-3">
                    <div className="text-sm font-semibold text-slate-800 mb-1">
                      Aturan Challenge
                    </div>
                    <p className="text-sm text-slate-700 whitespace-pre-line">
                      {challenge.rules}
                    </p>
                  </div>
                )}
              </div>

              {/* Kanan: form submit */}
              <form
                onSubmit={onSubmit}
                className="bg-white rounded-2xl shadow-md ring-1 ring-slate-200 p-6 space-y-5"
              >
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    Platform <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={platform}
                    onChange={(e) => setPlatform(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-red-600/20 focus:border-red-600"
                  >
                    <option value="" disabled>
                      Pilih platform
                    </option>
                    <option value="instagram">Instagram</option>
                    <option value="tiktok">TikTok</option>
                    <option value="other">Lainnya</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    URL Konten <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="url"
                    value={contentUrl}
                    onChange={(e) => setContentUrl(e.target.value)}
                    placeholder="https://instagram.com/reel/..."
                    className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-red-600/20 focus:border-red-600"
                    required
                  />
                  <p className="mt-1 text-xs text-slate-500">
                    Pastikan post publik & sesuai aturan challenge.
                  </p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    Caption (opsional)
                  </label>
                  <textarea
                    rows={4}
                    value={caption}
                    onChange={(e) => setCaption(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-red-600/20 focus:border-red-600"
                    placeholder="Tulis deskripsi singkat..."
                  />
                </div>

                <div className="flex items-center gap-3 pt-2">
                  <button
                    type="submit"
                    disabled={submitting || challenge.status !== "active"}
                    className={`rounded-lg bg-gradient-to-r from-error to-black px-5 py-2 text-sm font-semibold text-white shadow ${
                      submitting ? "opacity-60 cursor-not-allowed" : "hover:opacity-90"
                    }`}
                  >
                    {submitting ? "Mengirim..." : "Kirim Submission"}
                  </button>

                  <Link
                    to="/campaigns"
                    className="rounded-lg border border-slate-300 px-5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                  >
                    Batal
                  </Link>
                </div>
              </form>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
