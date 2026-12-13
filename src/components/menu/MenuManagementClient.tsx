"use client";

import React, { useMemo, useRef, useState } from "react";
import {
  CheckCircle2,
  Edit3,
  ImageIcon,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  UploadCloud,
  UtensilsCrossed,
  X,
  XCircle,
} from "lucide-react";
import type {
  MenuAvailability,
  MenuItem,
  StaffProfile,
} from "@/types/sodapos";
import { formatRupiah } from "@/lib/format";
import { AppShell } from "@/components/AppShell";
import { useToast } from "@/components/ToastProvider";
import { MenuImage } from "@/components/MenuImage";

interface MenuManagementClientProps {
  staff: StaffProfile;
  initialMenus: MenuItem[];
}

const IMAGE_PRESETS = [
  { label: "Rice Bowl Sambal Matah", value: "/images/menu/rice-bowl-matah.jpg" },
  { label: "Beef Teriyaki Bowl", value: "/images/menu/beef-teriyaki.jpg" },
  { label: "Mie Goreng Spesial", value: "/images/menu/mie-goreng.jpg" },
  { label: "Es Kopi Susu Aren", value: "/images/menu/es-kopi-aren.jpg" },
  { label: "Dimsum Mentai", value: "/images/menu/dimsum-mentai.jpg" },
  { label: "Chicken Katsu Curry", value: "/images/menu/katsu-curry.jpg" },
  { label: "Matcha Latte Iced", value: "/images/menu/matcha-latte.jpg" },
  { label: "Tahu Crispy Lada Garam", value: "/images/menu/tahu-crispy.jpg" },
  { label: "Ilustrasi Default", value: "/images/menu/default-dish.svg" },
];

const CATEGORIES = ["Rice Bowl", "Mie & Wok", "Snack", "Minuman", "Makanan"];

export function MenuManagementClient({
  staff,
  initialMenus,
}: MenuManagementClientProps) {
  const { showToast } = useToast();
  const [menus, setMenus] = useState<MenuItem[]>(initialMenus);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | MenuAvailability>(
    "ALL"
  );
  const [togglingId, setTogglingId] = useState<number | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingMenu, setEditingMenu] = useState<MenuItem | null>(null);
  const [deletingMenu, setDeletingMenu] = useState<MenuItem | null>(null);
  const [saving, setSaving] = useState(false);

  // Form fields
  const [namaMenu, setNamaMenu] = useState("");
  const [deskripsi, setDeskripsi] = useState("");
  const [harga, setHarga] = useState("25000");
  const [kategori, setKategori] = useState("Rice Bowl");
  const [statusKetersediaan, setStatusKetersediaan] =
    useState<MenuAvailability>("Tersedia");
  const [gambarUrl, setGambarUrl] = useState(
    "/images/menu/rice-bowl-matah.jpg"
  );
  const [previewError, setPreviewError] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  async function handleImageFileUpload(file: File) {
    if (!file.type.startsWith("image/")) {
      showToast({
        title: "Format Tidak Valid",
        message: "Pilih file gambar (JPG, PNG, WEBP, atau GIF).",
        variant: "error",
      });
      return;
    }

    setUploadingImage(true);
    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();

      if (!res.ok) {
        showToast({
          title: "Gagal Mengunggah",
          message: data.error || "Terjadi kesalahan saat mengunggah gambar.",
          variant: "error",
        });
        return;
      }

      setGambarUrl(data.url);
      setPreviewError(false);
      showToast({
        title: "Gambar Diunggah",
        message: "Foto menu berhasil dimuat dari perangkat Anda.",
        variant: "success",
      });
    } catch {
      showToast({
        title: "Koneksi Gagal",
        message: "Tidak dapat mengunggah gambar ke server.",
        variant: "error",
      });
    } finally {
      setUploadingImage(false);
    }
  }

  function openCreateModal() {
    setEditingMenu(null);
    setNamaMenu("");
    setDeskripsi("");
    setHarga("25000");
    setKategori("Rice Bowl");
    setStatusKetersediaan("Tersedia");
    setGambarUrl("/images/menu/rice-bowl-matah.jpg");
    setPreviewError(false);
    setModalOpen(true);
  }

  function openEditModal(menu: MenuItem) {
    setEditingMenu(menu);
    setNamaMenu(menu.nama_menu);
    setDeskripsi(menu.deskripsi);
    setHarga(String(menu.harga));
    setKategori(menu.kategori || "Makanan");
    setStatusKetersediaan(menu.status_ketersediaan);
    setGambarUrl(menu.gambar_url || "/images/menu/default-dish.svg");
    setPreviewError(false);
    setModalOpen(true);
  }

  async function handleToggleAvailability(menu: MenuItem) {
    const nextStatus: MenuAvailability =
      menu.status_ketersediaan === "Tersedia" ? "Habis" : "Tersedia";
    setTogglingId(menu.id_menu);
    try {
      const res = await fetch(`/api/menu/${menu.id_menu}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status_ketersediaan: nextStatus }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast({
          title: "Gagal Sinkronisasi",
          message: data.error || "Gagal mengubah status ketersediaan.",
          variant: "error",
        });
        return;
      }

      setMenus((prev) =>
        prev.map((m) => (m.id_menu === menu.id_menu ? data.menu : m))
      );

      showToast({
        title: `Sinkronisasi Mitra Berhasil (${nextStatus})`,
        message: data.message,
        variant: "success",
      });
    } catch {
      showToast({
        title: "Koneksi Gagal",
        message: "Tidak dapat menghubungi server.",
        variant: "error",
      });
    } finally {
      setTogglingId(null);
    }
  }

  async function handleSaveMenu(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);

    const payload = {
      nama_menu: namaMenu,
      deskripsi,
      harga: Number(harga),
      kategori,
      status_ketersediaan: statusKetersediaan,
      gambar_url: gambarUrl,
    };

    try {
      const url = editingMenu
        ? `/api/menu/${editingMenu.id_menu}`
        : "/api/menu";
      const method = editingMenu ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();

      if (!res.ok) {
        showToast({
          title: "Validasi Gagal",
          message: data.error || "Periksa kembali data menu.",
          variant: "error",
        });
        return;
      }

      if (editingMenu) {
        setMenus((prev) =>
          prev.map((m) =>
            m.id_menu === editingMenu.id_menu ? data.menu : m
          )
        );
      } else {
        setMenus((prev) => [...prev, data.menu]);
      }

      showToast({
        title: editingMenu ? "Menu Diperbarui" : "Menu Ditambahkan",
        message: data.message,
        variant: "success",
      });
      setModalOpen(false);
    } catch {
      showToast({
        title: "Gagal Menyimpan",
        message: "Terjadi kesalahan jaringan.",
        variant: "error",
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleConfirmDelete() {
    if (!deletingMenu) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/menu/${deletingMenu.id_menu}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) {
        showToast({
          title: "Tidak Dapat Menghapus",
          message: data.error || "Gagal menghapus menu.",
          variant: "error",
        });
        setDeletingMenu(null);
        return;
      }

      setMenus((prev) =>
        prev.filter((m) => m.id_menu !== deletingMenu.id_menu)
      );
      showToast({
        title: "Menu Dihapus",
        message: `"${deletingMenu.nama_menu}" telah dihapus dari daftar menu.`,
        variant: "info",
      });
      setDeletingMenu(null);
    } catch {
      showToast({
        title: "Gagal Menghapus",
        message: "Terjadi kesalahan saat menghapus menu.",
        variant: "error",
      });
    } finally {
      setSaving(false);
    }
  }

  const filteredMenus = useMemo(() => {
    const q = search.trim().toLowerCase();
    return menus.filter((m) => {
      const matchesStatus =
        statusFilter === "ALL" || m.status_ketersediaan === statusFilter;
      const matchesQuery =
        !q ||
        m.nama_menu.toLowerCase().includes(q) ||
        m.deskripsi.toLowerCase().includes(q) ||
        m.kategori.toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [menus, search, statusFilter]);

  const totalTersedia = menus.filter(
    (m) => m.status_ketersediaan === "Tersedia"
  ).length;
  const totalHabis = menus.filter(
    (m) => m.status_ketersediaan === "Habis"
  ).length;

  return (
    <AppShell
      staff={staff}
      title="Manajemen Menu & Ketersediaan"
      subtitle="Kelola foto, harga, dan stok menu cloud kitchen dengan sinkronisasi instan ke GoFood, GrabFood, & ShopeeFood."
      headerRight={
        <button
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#F472B6] hover:bg-[#EC4899] text-[#500724] hover:text-white text-xs sm:text-sm font-extrabold shadow-md shadow-pink-300/40 cursor-pointer transition"
        >
          <Plus className="h-4 w-4" />
          Tambah Menu Baru
        </button>
      }
    >
      {/* Summary & Filters */}
      <div className="bg-white rounded-2xl border border-[#F9A8D4] p-4 mb-6 shadow-[0_4px_20px_-4px_rgba(244,114,182,0.14)] flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setStatusFilter("ALL")}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer transition ${
              statusFilter === "ALL"
                ? "bg-[#FCE7F3] text-[#9D174D] border border-[#F9A8D4]"
                : "bg-[#FFF7F9] text-[#6B7280] hover:bg-[#FDF2F5]"
            }`}
          >
            Semua Menu ({menus.length})
          </button>
          <button
            onClick={() => setStatusFilter("Tersedia")}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer transition ${
              statusFilter === "Tersedia"
                ? "bg-emerald-500 text-white shadow-xs"
                : "bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100"
            }`}
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            Tersedia ({totalTersedia})
          </button>
          <button
            onClick={() => setStatusFilter("Habis")}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer transition ${
              statusFilter === "Habis"
                ? "bg-rose-500 text-white shadow-xs"
                : "bg-rose-50 text-rose-800 border border-rose-200 hover:bg-rose-100"
            }`}
          >
            <XCircle className="h-3.5 w-3.5" />
            Habis ({totalHabis})
          </button>
        </div>

        <div className="relative w-full md:w-72">
          <Search className="h-4 w-4 text-[#EC4899] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama menu atau kategori..."
            className="w-full pl-10 pr-4 py-2 rounded-xl border border-[#FBCFE8] bg-[#FFF7F9] text-sm text-[#331824] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#F472B6]"
          />
        </div>
      </div>

      {/* Menu Grid */}
      {filteredMenus.length === 0 ? (
        <div className="bg-white rounded-2xl border-2 border-dashed border-[#F9A8D4] p-12 text-center">
          <UtensilsCrossed className="h-10 w-10 text-[#F472B6] mx-auto mb-3" />
          <h3 className="text-base font-extrabold text-[#331824]">
            Menu Tidak Ditemukan
          </h3>
          <p className="text-sm text-[#6B7280] mt-1">
            Coba ubah kata kunci pencarian atau tambahkan menu kuliner baru.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {filteredMenus.map((menu) => {
            const isAvailable = menu.status_ketersediaan === "Tersedia";
            const isToggling = togglingId === menu.id_menu;

            return (
              <article
                key={menu.id_menu}
                className={`bg-white rounded-2xl border shadow-[0_6px_22px_-6px_rgba(244,114,182,0.18)] hover:shadow-[0_12px_28px_-6px_rgba(244,114,182,0.28)] transition overflow-hidden flex flex-col justify-between ${
                  isAvailable
                    ? "border-[#F9A8D4]"
                    : "border-rose-300 bg-rose-50/30"
                }`}
              >
                <div>
                  {/* Real Food Photo Header */}
                  <div className="relative aspect-video w-full bg-[#FDF2F5] overflow-hidden rounded-t-2xl">
                    <MenuImage
                      src={menu.gambar_url}
                      alt={menu.nama_menu}
                      className={`h-full w-full object-cover transition duration-300 ${
                        isAvailable ? "hover:scale-105" : "grayscale opacity-65"
                      }`}
                    />
                    <span className="absolute top-3 left-3 px-2.5 py-1 rounded-lg bg-white/90 backdrop-blur-xs text-[#9D174D] border border-[#FBCFE8] text-[11px] font-bold shadow-xs">
                      {menu.kategori}
                    </span>
                    <span
                      className={`absolute top-3 right-3 px-2.5 py-1 rounded-full text-[11px] font-extrabold shadow-xs border ${
                        isAvailable
                          ? "bg-emerald-500 text-white border-emerald-400"
                          : "bg-rose-500 text-white border-rose-400"
                      }`}
                    >
                      {menu.status_ketersediaan}
                    </span>
                  </div>

                  {/* Body */}
                  <div className="p-4">
                    <h3 className="text-base font-extrabold text-[#331824] leading-snug">
                      {menu.nama_menu}
                    </h3>
                    <p className="text-xs text-[#6B7280] mt-1.5 line-clamp-2 leading-relaxed">
                      {menu.deskripsi}
                    </p>
                    <p className="text-lg font-extrabold text-[#9D174D] mt-3">
                      {formatRupiah(menu.harga)}
                    </p>
                  </div>
                </div>

                {/* Actions Footer */}
                <div className="px-4 pb-4 pt-3 border-t border-[#FCE7F3] space-y-2.5">
                  {/* 1-Click Availability Toggle */}
                  <button
                    disabled={isToggling}
                    onClick={() => handleToggleAvailability(menu)}
                    className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-bold border transition cursor-pointer disabled:opacity-60 ${
                      isAvailable
                        ? "bg-emerald-50 border-emerald-200 text-emerald-900 hover:bg-emerald-100"
                        : "bg-rose-50 border-rose-200 text-rose-900 hover:bg-rose-100"
                    }`}
                  >
                    <span className="flex items-center gap-1.5">
                      <RefreshCw
                        className={`h-3.5 w-3.5 ${
                          isToggling ? "animate-spin" : ""
                        }`}
                      />
                      {isToggling
                        ? "Menyinkronkan..."
                        : isAvailable
                          ? "Tandai Habis (Sync Mitra)"
                          : "Aktifkan Tersedia (Sync Mitra)"}
                    </span>
                    <span
                      className={`h-5 w-9 rounded-full p-0.5 transition flex items-center ${
                        isAvailable
                          ? "bg-emerald-500 justify-end"
                          : "bg-rose-300 justify-start"
                      }`}
                    >
                      <span className="h-4 w-4 rounded-full bg-white shadow-xs" />
                    </span>
                  </button>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => openEditModal(menu)}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-[#FCE7F3] hover:bg-[#FBCFE8] text-[#9D174D] text-xs font-bold cursor-pointer transition"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                      Edit
                    </button>
                    <button
                      onClick={() => setDeletingMenu(menu)}
                      className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold cursor-pointer transition"
                      aria-label={`Hapus ${menu.nama_menu}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Hapus
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Create / Edit Modal with Image URL Input & Live Preview */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#500724]/40 backdrop-blur-xs">
          <div className="bg-white rounded-3xl shadow-2xl border border-[#F9A8D4] w-full max-w-lg max-h-[92vh] flex flex-col overflow-hidden">
            <div className="bg-gradient-to-r from-[#FCE7F3] to-[#FDF2F5] text-[#331824] px-6 py-4 flex items-center justify-between border-b border-[#FBCFE8]">
              <h3 className="text-base font-extrabold">
                {editingMenu ? "Edit Data Menu" : "Tambah Menu Baru"}
              </h3>
              <button
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg text-[#9D174D] hover:bg-[#FBCFE8]/50 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form
              onSubmit={handleSaveMenu}
              className="p-6 space-y-4 overflow-y-auto"
            >
              {/* Live Photo Preview */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#9D174D] flex items-center gap-1.5">
                    <ImageIcon className="h-3.5 w-3.5" />
                    Pratinjau Foto Menu
                  </span>
                  {previewError && (
                    <span className="text-[11px] font-semibold text-rose-600">
                      URL gambar gagal dimuat — menampilkan gambar fallback
                    </span>
                  )}
                </div>
                <div className="relative h-40 w-full rounded-2xl overflow-hidden border border-[#FBCFE8] bg-[#FFF7F9]">
                  <MenuImage
                    src={gambarUrl}
                    alt={namaMenu || "Pratinjau menu"}
                    className="h-full w-full object-cover"
                    onStatusChange={setPreviewError}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#331824] mb-1.5">
                  Upload Foto (File Explorer / Drag &amp; Drop)
                </label>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      handleImageFileUpload(file);
                    }
                    e.target.value = "";
                  }}
                />
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => fileInputRef.current?.click()}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      fileInputRef.current?.click();
                    }
                  }}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragging(true);
                  }}
                  onDragLeave={(e) => {
                    e.preventDefault();
                    setIsDragging(false);
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    setIsDragging(false);
                    const file = e.dataTransfer.files?.[0];
                    if (file) {
                      handleImageFileUpload(file);
                    }
                  }}
                  className={`rounded-2xl border-2 border-dashed p-4 text-center cursor-pointer transition ${
                    isDragging
                      ? "border-[#EC4899] bg-[#FCE7F3]"
                      : "border-[#F9A8D4] bg-[#FFF7F9] hover:border-[#EC4899] hover:bg-[#FDF2F5]"
                  }`}
                >
                  <UploadCloud className="h-6 w-6 text-[#EC4899] mx-auto mb-1.5" />
                  <p className="text-xs font-bold text-[#331824]">
                    {uploadingImage
                      ? "Mengunggah gambar..."
                      : "Klik untuk pilih dari File Explorer, atau seret & lepas gambar ke sini"}
                  </p>
                  <p className="text-[11px] text-[#6B7280] mt-0.5">
                    JPG, PNG, WEBP, GIF (maks. 5 MB)
                  </p>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#331824] mb-1">
                  Atau URL Gambar Menu (Unsplash / Path Lokal)
                </label>
                <input
                  type="text"
                  value={gambarUrl}
                  onChange={(e) => setGambarUrl(e.target.value)}
                  placeholder="https://images.unsplash.com/... atau /images/menu/rice-bowl-matah.jpg"
                  className="w-full px-3.5 py-2 rounded-xl border border-[#FBCFE8] bg-[#FFF7F9] text-xs font-medium text-[#331824] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#F472B6]"
                />
                <div className="mt-2">
                  <select
                    value={
                      IMAGE_PRESETS.some((p) => p.value === gambarUrl)
                        ? gambarUrl
                        : ""
                    }
                    onChange={(e) => {
                      if (e.target.value) setGambarUrl(e.target.value);
                    }}
                    className="w-full px-3 py-1.5 rounded-xl border border-[#FBCFE8] bg-white text-xs font-semibold text-[#9D174D] focus:outline-none focus:ring-2 focus:ring-[#F472B6]"
                  >
                    <option value="">
                      -- Atau pilih cepat dari galeri lokal SODAPOS --
                    </option>
                    {IMAGE_PRESETS.map((img) => (
                      <option key={img.value} value={img.value}>
                        {img.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#331824] mb-1">
                  Nama Menu
                </label>
                <input
                  type="text"
                  required
                  value={namaMenu}
                  onChange={(e) => setNamaMenu(e.target.value)}
                  placeholder="Contoh: Rice Bowl Ayam Sambal Matah"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#FBCFE8] bg-[#FFF7F9] text-sm font-semibold text-[#331824] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#F472B6]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#331824] mb-1">
                    Harga (Rp)
                  </label>
                  <input
                    type="number"
                    required
                    min={1000}
                    step={500}
                    value={harga}
                    onChange={(e) => setHarga(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#FBCFE8] bg-[#FFF7F9] text-sm font-bold text-[#331824] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#F472B6]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#331824] mb-1">
                    Kategori
                  </label>
                  <select
                    value={kategori}
                    onChange={(e) => setKategori(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#FBCFE8] text-sm font-semibold text-[#331824] bg-[#FFF7F9] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#F472B6]"
                  >
                    {CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#331824] mb-1">
                  Deskripsi Menu
                </label>
                <textarea
                  required
                  rows={2}
                  value={deskripsi}
                  onChange={(e) => setDeskripsi(e.target.value)}
                  placeholder="Jelaskan komposisi atau keunggulan menu..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#FBCFE8] bg-[#FFF7F9] text-sm text-[#331824] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#F472B6]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#331824] mb-1">
                  Status Ketersediaan
                </label>
                <select
                  value={statusKetersediaan}
                  onChange={(e) =>
                    setStatusKetersediaan(e.target.value as MenuAvailability)
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#FBCFE8] text-sm font-bold text-[#331824] bg-[#FFF7F9] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#F472B6]"
                >
                  <option value="Tersedia">Tersedia</option>
                  <option value="Habis">Habis</option>
                </select>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-[#FBCFE8] text-sm font-bold text-[#331824] hover:bg-[#FFF7F9] cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2.5 rounded-xl bg-[#F472B6] hover:bg-[#EC4899] text-[#500724] hover:text-white text-sm font-extrabold cursor-pointer disabled:opacity-50 transition"
                >
                  {saving
                    ? "Menyimpan..."
                    : editingMenu
                      ? "Simpan Perubahan"
                      : "Tambah Menu"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deletingMenu && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#500724]/40 backdrop-blur-xs">
          <div className="bg-white rounded-3xl shadow-2xl border border-[#F9A8D4] w-full max-w-sm p-6 space-y-4">
            <h3 className="text-base font-extrabold text-[#331824]">
              Hapus Menu?
            </h3>
            <p className="text-sm text-[#6B7280]">
              Anda yakin ingin menghapus{" "}
              <strong className="text-[#331824]">
                {deletingMenu.nama_menu}
              </strong>
              ? Tindakan ini tidak dapat dibatalkan.
            </p>
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setDeletingMenu(null)}
                className="px-4 py-2 rounded-xl border border-[#FBCFE8] text-sm font-bold text-[#331824] cursor-pointer"
              >
                Batal
              </button>
              <button
                disabled={saving}
                onClick={handleConfirmDelete}
                className="px-4 py-2 rounded-xl bg-rose-500 hover:bg-rose-600 text-white text-sm font-bold cursor-pointer disabled:opacity-50"
              >
                {saving ? "Menghapus..." : "Ya, Hapus"}
              </button>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
