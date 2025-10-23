import React, { useState, ChangeEvent, FormEvent, useEffect } from 'react';
import axios from 'axios';
import Swal from 'sweetalert2';

const VITE_API_URL = import.meta.env.VITE_API_URL;
// optional kalau nanti mau render image_path -> url, tapi nggak kepakai di create
const VITE_STORAGE_URL = import.meta.env.VITE_STORAGE_URL;

type Category = { id: number; name: string };

const AddProduct: React.FC = () => {
  // ====== STATE REWARD ======
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [pointsCost, setPointsCost] = useState(''); // kirim sebagai integer string
  const [stock, setStock] = useState(''); // optional
  const [categoryId, setCategoryId] = useState('');
  const [image, setImage] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);

  const [categories, setCategories] = useState<Category[]>([]);
  const token = localStorage.getItem('token') || '';

  // ====== FILE HANDLER (MAX 2MB) ======
  const handleImageUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 2 * 1024 * 1024) {
        Swal.fire({
          icon: 'warning',
          title: 'Ukuran file terlalu besar',
          text: 'Maksimal ukuran foto: 2MB',
          confirmButtonText: 'OK',
          customClass: {
            confirmButton:
              'bg-primaryBrand text-white px-4 py-2 rounded hover:bg-primaryBrandSecond',
          },
          buttonsStyling: false,
        });
        e.target.value = '';
        return;
      }
      setImage(file);
      setPreview(URL.createObjectURL(file));
    }
  };

  // ====== FETCH CATEGORIES (GET /rewards/categories) ======
  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const res = await axios.get<Category[]>(`${VITE_API_URL}/rewards/categories`, {
          headers: { Accept: 'application/json' },
        });
        setCategories(Array.isArray(res.data) ? res.data : []);
      } catch (err) {
        console.error('❌ Error fetching categories', err);
        Swal.fire({
          icon: 'error',
          title: 'Gagal memuat kategori',
          text: 'Coba refresh halaman.',
        });
      }
    };
    fetchCategories();
  }, []);

  // ====== VALIDATION SIMPLE ======
  const validate = () => {
    if (!title.trim()) return 'Judul wajib diisi.';
    const pts = Number(pointsCost);
    if (Number.isNaN(pts) || pts < 0) return 'Poin harus angka dan tidak boleh negatif.';
    if (stock !== '' && (Number.isNaN(Number(stock)) || Number(stock) < 0))
      return 'Stok tidak boleh negatif.';
    return null;
  };

  // ====== SUBMIT (POST /rewards) ======
  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const err = validate();
    if (err) {
      Swal.fire({
        icon: 'warning',
        title: 'Validasi',
        text: err,
      });
      return;
    }

    const formData = new FormData();
    formData.append('title', title);
    formData.append('description', description || '');
    formData.append('points_cost', String(Number(pointsCost)));
    if (stock !== '') formData.append('stock', String(Number(stock)));
    if (categoryId) formData.append('category_id', categoryId);
    if (image) formData.append('image', image); // <- sesuai backend: field name "image"

    try {
      await axios.post(`${VITE_API_URL}/rewards`, formData, {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: 'application/json',
        },
      });

      Swal.fire({
        icon: 'success',
        title: 'Berhasil!',
        text: 'Reward berhasil dibuat.',
        timer: 1800,
        showConfirmButton: false,
      });

      // reset form
      setTitle('');
      setDescription('');
      setPointsCost('');
      setStock('');
      setCategoryId('');
      setImage(null);
      setPreview(null);
    } catch (error: any) {
      console.error('❌ Error saving reward:', error?.response?.data || error?.message);
      const apiMsg =
        error?.response?.data?.message ||
        (Array.isArray(error?.response?.data?.errors)
          ? error.response.data.errors.join(', ')
          : 'Gagal menyimpan reward. Silakan coba lagi.');
      Swal.fire({
        icon: 'error',
        title: 'Gagal!',
        text: apiMsg,
        confirmButtonText: 'OK',
        customClass: {
          confirmButton:
            'bg-primaryBrand text-white px-4 py-2 rounded hover:bg-primaryBrandSecond',
        },
        buttonsStyling: false,
      });
    }
  };

  // ====== UI ======
  return (
    <div className="container mx-auto p-6">
      {/* HEADER STRIP: nuansa merah ala Home */}
      <section className="mb-5 overflow-hidden rounded-2xl text-white">
        <div className="bg-gradient-to-r from-red to-black px-5 py-4">
          <div className="flex items-center justify-between">
            <h2 className="text-title-sm font-extrabold">Tambah Reward</h2>
            <span className="text-xs bg-white/10 px-3 py-1 rounded-full">Form Pembuatan</span>
          </div>
        </div>
        <div className="h-1 w-full bg-gradient-to-b from-black/10 to-transparent" />
      </section>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Gambar */}
        <div className="bg-white border border-colorborder rounded-2xl shadow-card p-6 w-full max-w-md">
          <div className="h-1 w-full bg-gradient-to-r from-red to-black rounded"></div>
          <label className="block text-sm font-semibold text-graydark mt-4 mb-3 text-center">
            Gambar Reward
          </label>

          {!preview ? (
            <label className="w-full aspect-square flex flex-col items-center justify-center border-2 border-dashed border-colorborder rounded-xl cursor-pointer hover:border-red">
              <span className="text-textfont">Klik untuk unggah</span>
              <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
            </label>
          ) : (
            <div className="flex flex-col items-center gap-3">
              <div className="w-full aspect-square border border-colorborder rounded-xl overflow-hidden bg-gray">
                <img src={preview} alt="Preview" className="w-full h-full object-contain" />
              </div>
              <button
                type="button"
                onClick={() => {
                  setImage(null);
                  setPreview(null);
                }}
                className="px-4 py-2 text-sm font-medium border border-colorborder rounded-md text-black hover:bg-gray-3"
              >
                Ganti Foto
              </button>
            </div>
          )}

          <p className="text-xs text-textfont mt-2 text-center">Maksimal ukuran foto: 2MB</p>
        </div>

        {/* Form Fields */}
        <div className="lg:col-span-2 space-y-6 bg-white border border-colorborder rounded-2xl shadow-card p-6">
          <div className="h-1 w-full bg-gradient-to-r from-red to-black rounded"></div>

          {/* Judul & Deskripsi */}
          <div className="mt-4">
            <label className="block text-sm font-semibold text-graydark">Judul Reward</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="mt-1 border border-colorborder rounded px-3 py-2 w-full text-black placeholder:text-graylight focus:outline-none focus:ring-2 focus:ring-primaryBrandSecond"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-graydark">Deskripsi</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="mt-1 border border-colorborder rounded px-3 py-2 w-full text-black placeholder:text-graylight focus:outline-none focus:ring-2 focus:ring-primaryBrandSecond"
              placeholder="Opsional"
              rows={4}
            />
          </div>

          {/* Points & Stok */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-graydark">Poin (points_cost)</label>
              <input
                type="number"
                min={0}
                value={pointsCost}
                onChange={(e) => setPointsCost(e.target.value.replace(/[^0-9]/g, ''))}
                className="mt-1 border border-colorborder rounded px-3 py-2 w-full text-black focus:outline-none focus:ring-2 focus:ring-primaryBrandSecond"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-graydark">Stok (opsional)</label>
              <input
                type="number"
                min={0}
                value={stock}
                onChange={(e) => setStock(e.target.value.replace(/[^0-9]/g, ''))}
                className="mt-1 border border-colorborder rounded px-3 py-2 w-full text-black placeholder:text-graylight focus:outline-none focus:ring-2 focus:ring-primaryBrandSecond"
                placeholder="Kosongkan jika tanpa batas"
              />
            </div>
          </div>

          {/* Kategori */}
          <div>
            <label className="block text-sm font-semibold text-graydark">Kategori (opsional)</label>
            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="mt-1 border border-colorborder rounded px-3 py-2 w-full text-black focus:outline-none focus:ring-2 focus:ring-primaryBrandSecond"
            >
              <option value="">Pilih Kategori</option>
              {categories.map((cat) => (
                <option key={cat.id} value={String(cat.id)}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          {/* Tombol */}
          <div className="flex justify-end gap-3">
            <button
              type="button"
              className="px-6 py-3 border border-colorborder rounded-md text-black hover:bg-gray-3"
              onClick={() => {
                setTitle('');
                setDescription('');
                setPointsCost('');
                setStock('');
                setCategoryId('');
                setImage(null);
                setPreview(null);
              }}
            >
              Reset
            </button>
            <button
              type="submit"
              className="px-6 py-3 text-white rounded-md bg-gradient-to-r from-red to-black"
            >
              Simpan Reward
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};

export default AddProduct;
