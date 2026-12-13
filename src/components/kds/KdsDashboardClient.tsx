"use client";

import React, { useMemo, useState } from "react";
import {
  Bell,
  CheckCheck,
  CheckCircle2,
  ChefHat,
  Clock,
  Flame,
  PackageCheck,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  User,
  Webhook,
} from "lucide-react";
import type {
  MenuItem,
  OrderRecord,
  OrderStatus,
  PlatformMitra,
  StaffProfile,
} from "@/types/sodapos";
import {
  formatRelativeMinutes,
  formatRupiah,
  formatTimeOnly,
  getPlatformStyle,
  getStatusMeta,
} from "@/lib/format";
import { AppShell } from "@/components/AppShell";
import { useToast } from "@/components/ToastProvider";
import { SimulateOrderModal } from "./SimulateOrderModal";

interface KdsDashboardClientProps {
  staff: StaffProfile;
  initialOrders: OrderRecord[];
  platforms: PlatformMitra[];
  menus: MenuItem[];
}

const STATUS_COLUMNS: {
  status: OrderStatus;
  title: string;
  emptyText: string;
  accentBar: string;
  badgeClass: string;
  columnBg: string;
}[] = [
    {
      status: "Menunggu",
      title: "Pesanan Masuk",
      emptyText: "Belum ada pesanan baru menunggu konfirmasi.",
      accentBar: "bg-amber-400",
      badgeClass: "bg-amber-100 text-amber-900 border border-amber-300",
      columnBg: "bg-[#FFFBEB]/60 border-[#FDE68A]",
    },
    {
      status: "Sedang Disiapkan",
      title: "Sedang Dimasak",
      emptyText: "Dapur sedang kosong, belum ada pesanan dimasak.",
      accentBar: "bg-purple-400",
      badgeClass: "bg-purple-100 text-purple-900 border border-purple-300",
      columnBg: "bg-[#F5F3FF]/60 border-[#DDD6FE]",
    },
    {
      status: "Siap Pick-up",
      title: "Siap Diambil Ojol",
      emptyText: "Tidak ada pesanan yang menunggu driver Ojol.",
      accentBar: "bg-emerald-400",
      badgeClass: "bg-emerald-100 text-emerald-900 border border-emerald-300",
      columnBg: "bg-[#ECFDF5]/60 border-[#A7F3D0]",
    },
    {
      status: "Selesai",
      title: "Selesai",
      emptyText: "Belum ada pesanan yang diserahkan hari ini.",
      accentBar: "bg-[#F472B6]",
      badgeClass: "bg-[#FCE7F3] text-[#9D174D] border border-[#F9A8D4]",
      columnBg: "bg-[#FDF2F5]/80 border-[#FBCFE8]",
    },
  ];

export function KdsDashboardClient({
  staff,
  initialOrders,
  platforms,
  menus,
}: KdsDashboardClientProps) {
  const { showToast } = useToast();
  const [orders, setOrders] = useState<OrderRecord[]>(initialOrders);
  const [activeTab, setActiveTab] = useState<"ALL" | OrderStatus>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [ojolVerifyInput, setOjolVerifyInput] = useState("");
  const [verifyingOrder, setVerifyingOrder] = useState<OrderRecord | null>(
    null
  );
  const [verifyModalCode, setVerifyModalCode] = useState("");
  const [busyOrderId, setBusyOrderId] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [simulatorOpen, setSimulatorOpen] = useState(false);

  async function refreshOrders() {
    setRefreshing(true);
    try {
      const res = await fetch("/api/orders", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setOrders(data.orders);
      }
    } catch {
      showToast({
        title: "Gagal Memuat",
        message: "Tidak dapat menyegarkan daftar pesanan.",
        variant: "error",
      });
    } finally {
      setRefreshing(false);
    }
  }

  async function updateOrderStatus(
    orderId: string,
    nextStatus: OrderStatus,
    verifyCode?: string
  ) {
    setBusyOrderId(orderId);
    try {
      const res = await fetch(
        `/api/orders/${encodeURIComponent(orderId)}/status`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            status_pesanan: nextStatus,
            verifyCode,
          }),
        }
      );

      const data = await res.json();
      if (!res.ok) {
        showToast({
          title: "Gagal Mengubah Status",
          message: data.error || "Terjadi kesalahan.",
          variant: "error",
        });
        return false;
      }

      const updated: OrderRecord = data.order;
      setOrders((prev) =>
        prev.map((o) => (o.id_pesanan === updated.id_pesanan ? updated : o))
      );

      showToast({
        title:
          nextStatus === "Sedang Disiapkan"
            ? "Pesanan Diterima Dapur"
            : nextStatus === "Siap Pick-up"
              ? "Notifikasi Ojol Terkirim"
              : "Serah Terima Berhasil",
        message: data.message,
        variant: "success",
      });

      return true;
    } catch {
      showToast({
        title: "Koneksi Terputus",
        message: "Gagal menghubungi server untuk update status.",
        variant: "error",
      });
      return false;
    } finally {
      setBusyOrderId(null);
    }
  }

  async function handleQuickOjolVerify(e: React.FormEvent) {
    e.preventDefault();
    const code = ojolVerifyInput.trim().toUpperCase();
    if (!code) return;

    const target = orders.find(
      (o) =>
        o.status_pesanan === "Siap Pick-up" &&
        o.id_pesanan.toUpperCase() === code
    );

    if (!target) {
      showToast({
        title: "Kode Tidak Ditemukan",
        message: `Tidak ada pesanan "Siap Pick-up" dengan kode ${code}.`,
        variant: "error",
      });
      return;
    }

    const ok = await updateOrderStatus(target.id_pesanan, "Selesai", code);
    if (ok) {
      setOjolVerifyInput("");
    }
  }

  const filteredOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return orders;
    return orders.filter(
      (o) =>
        o.id_pesanan.toLowerCase().includes(q) ||
        o.platform.nama_platform.toLowerCase().includes(q) ||
        o.detail_pesanan.some((d) =>
          d.menu.nama_menu.toLowerCase().includes(q)
        )
    );
  }, [orders, searchQuery]);

  const grouped = useMemo(() => {
    const map: Record<OrderStatus, OrderRecord[]> = {
      Menunggu: [],
      "Sedang Disiapkan": [],
      "Siap Pick-up": [],
      Selesai: [],
    };
    for (const o of filteredOrders) {
      if (map[o.status_pesanan]) {
        map[o.status_pesanan].push(o);
      }
    }
    return map;
  }, [filteredOrders]);

  const visibleColumns =
    activeTab === "ALL"
      ? STATUS_COLUMNS
      : STATUS_COLUMNS.filter((c) => c.status === activeTab);

  return (
    <AppShell
      staff={staff}
      title="Kitchen Display System"
      subtitle="Pantau antrean pesanan multi-platform secara real-time dari masuk hingga serah terima Ojol."
      headerRight={
        <div className="flex items-center gap-2.5">
          <button
            onClick={refreshOrders}
            disabled={refreshing}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#FBCFE8] bg-white hover:bg-[#FDF2F5] text-[#331824] text-xs sm:text-sm font-bold cursor-pointer disabled:opacity-50 transition"
          >
            <RefreshCw
              className={`h-4 w-4 text-[#EC4899] ${refreshing ? "animate-spin" : ""}`}
            />
            <span className="hidden sm:inline">Refresh</span>
          </button>
          <button
            onClick={() => setSimulatorOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#F472B6] hover:bg-[#EC4899] text-[#500724] hover:text-white text-xs sm:text-sm font-extrabold shadow-md shadow-pink-300/40 cursor-pointer transition"
          >
            <Webhook className="h-4 w-4" />
            Simulasi Order Masuk (API Mitra)
          </button>
        </div>
      }
    >
      {/* Top Toolbar: Status Summary Tabs + Search + Ojol Verification */}
      <div className="space-y-4 mb-6">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {STATUS_COLUMNS.map((col) => {
            const count = grouped[col.status].length;
            const isSelected = activeTab === col.status;
            return (
              <button
                key={col.status}
                onClick={() => setActiveTab(isSelected ? "ALL" : col.status)}
                className={`text-left rounded-2xl p-4 border transition cursor-pointer bg-white shadow-[0_4px_20px_-4px_rgba(244,114,182,0.14)] ${isSelected
                    ? "border-[#EC4899] ring-2 ring-[#F9A8D4]"
                    : "border-[#F9A8D4] hover:border-[#EC4899]"
                  }`}
              >
                <div className="flex items-center justify-between">
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${col.badgeClass}`}
                  >
                    {col.title}
                  </span>
                  {col.status === "Menunggu" && count > 0 && (
                    <span className="flex h-2.5 w-2.5 relative">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75" />
                      <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-amber-500" />
                    </span>
                  )}
                </div>
                <div className="mt-2.5 flex items-baseline justify-between">
                  <span className="text-2xl font-extrabold text-[#331824]">
                    {count}
                  </span>
                  <span className="text-[11px] font-semibold text-[#6B7280]">
                    {isSelected ? "Klik untuk semua" : "Klik filter"}
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Search & Quick Ojol Code Handover Bar */}
        <div className="flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between bg-white p-3.5 rounded-2xl border border-[#F9A8D4] shadow-[0_4px_20px_-4px_rgba(244,114,182,0.12)]">
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setActiveTab("ALL")}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition ${activeTab === "ALL"
                  ? "bg-[#FCE7F3] text-[#9D174D] border border-[#F9A8D4]"
                  : "bg-[#FFF7F9] text-[#6B7280] hover:bg-[#FDF2F5] hover:text-[#331824]"
                }`}
            >
              Semua Kolom ({filteredOrders.length})
            </button>
            {STATUS_COLUMNS.map((c) => (
              <button
                key={c.status}
                onClick={() => setActiveTab(c.status)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition ${activeTab === c.status
                    ? "bg-[#FCE7F3] text-[#9D174D] border border-[#F9A8D4]"
                    : "bg-[#FFF7F9] text-[#6B7280] hover:bg-[#FDF2F5] hover:text-[#331824]"
                  }`}
              >
                {c.title} ({grouped[c.status].length})
              </button>
            ))}
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5">
            <div className="relative">
              <Search className="h-4 w-4 text-[#EC4899] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari kode / menu..."
                className="w-full sm:w-48 pl-9 pr-3 py-2 rounded-xl border border-[#FBCFE8] bg-[#FFF7F9] text-xs font-semibold text-[#331824] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#F472B6]"
              />
            </div>

            <form
              onSubmit={handleQuickOjolVerify}
              className="flex items-center gap-1.5"
            >
              <div className="relative flex-1">
                <ShieldCheck className="h-4 w-4 text-emerald-600 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={ojolVerifyInput}
                  onChange={(e) => setOjolVerifyInput(e.target.value)}
                  placeholder="Verifikasi Kode Ojol (mis. SPF-1005)"
                  className="w-full sm:w-64 pl-9 pr-3 py-2 rounded-xl border border-emerald-200 bg-emerald-50/50 text-xs font-mono font-bold text-[#331824] placeholder:font-sans placeholder:font-normal focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-400"
                />
              </div>
              <button
                type="submit"
                disabled={!ojolVerifyInput.trim()}
                className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50 shrink-0 transition"
              >
                Serah Terima
              </button>
            </form>
          </div>
        </div>
      </div>

      {/* Kanban Columns */}
      <div
        className={`grid gap-5 ${activeTab === "ALL"
            ? "grid-cols-1 md:grid-cols-2 xl:grid-cols-4"
            : "grid-cols-1 md:grid-cols-2 xl:grid-cols-3"
          }`}
      >
        {visibleColumns.map((col) => {
          const list = grouped[col.status];
          return (
            <section
              key={col.status}
              className={`flex flex-col rounded-2xl border overflow-hidden ${col.columnBg} ${activeTab !== "ALL" ? "md:col-span-2 xl:col-span-3" : ""
                }`}
            >
              <div className="bg-white px-4 py-3 border-b border-[#FBCFE8] flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <span className={`h-3 w-3 rounded-full ${col.accentBar}`} />
                  <h2 className="text-sm font-extrabold text-[#331824]">
                    {col.title}
                  </h2>
                </div>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-xs font-extrabold ${col.badgeClass}`}
                >
                  {list.length}
                </span>
              </div>

              <div
                className={`p-3 space-y-3 flex-1 ${activeTab !== "ALL"
                    ? "grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3 space-y-0"
                    : ""
                  }`}
              >
                {list.length === 0 ? (
                  <div className="col-span-full flex flex-col items-center justify-center text-center py-10 px-4 rounded-xl border-2 border-dashed border-[#F9A8D4] bg-white/80">
                    <Sparkles className="h-7 w-7 text-[#F472B6] mb-2" />
                    <p className="text-xs font-semibold text-[#6B7280]">
                      {col.emptyText}
                    </p>
                  </div>
                ) : (
                  list.map((order) => {
                    const pStyle = getPlatformStyle(
                      order.platform.nama_platform
                    );
                    const sMeta = getStatusMeta(order.status_pesanan);
                    const isBusy = busyOrderId === order.id_pesanan;

                    return (
                      <article
                        key={order.id_pesanan}
                        className={`bg-white rounded-2xl border border-[#F9A8D4] border-t-4 ${pStyle.borderTop} shadow-[0_6px_18px_-6px_rgba(244,114,182,0.18)] hover:shadow-[0_10px_24px_-6px_rgba(244,114,182,0.28)] transition flex flex-col justify-between overflow-hidden`}
                      >
                        <div className="p-4 space-y-3">
                          {/* Card Top Row */}
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <span
                                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold ${pStyle.badge}`}
                              >
                                {order.platform.nama_platform}
                              </span>
                              <h3 className="text-lg font-mono font-extrabold text-[#331824] mt-1 tracking-tight">
                                {order.id_pesanan}
                              </h3>
                            </div>
                            <div className="text-right">
                              <span
                                className={`inline-block px-2 py-0.5 rounded-full border text-[10px] font-bold ${sMeta.badge}`}
                              >
                                {order.status_pesanan}
                              </span>
                              <p className="text-[11px] text-[#6B7280] mt-1 flex items-center justify-end gap-1">
                                <Clock className="h-3 w-3 text-[#EC4899]" />
                                {formatTimeOnly(order.waktu_pesanan)} •{" "}
                                {formatRelativeMinutes(order.waktu_pesanan)}
                              </p>
                            </div>
                          </div>

                          {/* Order Items */}
                          <div className="border-t border-b border-[#FCE7F3] py-2.5 space-y-2">
                            {order.detail_pesanan.map((item) => (
                              <div key={item.id_detail} className="text-sm">
                                <div className="flex items-start justify-between gap-2">
                                  <span className="font-bold text-[#331824]">
                                    <span className="inline-flex items-center justify-center h-5 min-w-5 px-1.5 rounded bg-[#FCE7F3] text-[#9D174D] border border-[#F9A8D4] text-xs font-extrabold mr-1.5">
                                      {item.qty}x
                                    </span>
                                    {item.menu.nama_menu}
                                  </span>
                                  <span className="text-xs font-semibold text-[#6B7280] shrink-0">
                                    {formatRupiah(item.subtotal)}
                                  </span>
                                </div>
                                {item.catatan_khusus && (
                                  <p className="mt-1 ml-7 px-2.5 py-1 rounded-lg bg-amber-50 border border-amber-200 text-[11px] font-semibold text-amber-900">
                                    Catatan: {item.catatan_khusus}
                                  </p>
                                )}
                              </div>
                            ))}
                          </div>

                          {/* Card Metadata */}
                          <div className="flex items-center justify-between text-xs">
                            <span className="flex items-center gap-1 text-[#6B7280] font-semibold">
                              <User className="h-3.5 w-3.5 text-[#EC4899]" />
                              {order.staff
                                ? order.staff.nama_staff
                                : "Menunggu staf"}
                            </span>
                            <span className="font-extrabold text-[#9D174D] text-sm">
                              {formatRupiah(order.total_pembayaran)}
                            </span>
                          </div>
                        </div>

                        {/* Card Action Footer */}
                        {order.status_pesanan === "Menunggu" && (
                          <div className="px-4 pb-4">
                            <button
                              disabled={isBusy}
                              onClick={() =>
                                updateOrderStatus(
                                  order.id_pesanan,
                                  "Sedang Disiapkan"
                                )
                              }
                              className="w-full flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-[#F472B6] hover:bg-[#EC4899] text-[#500724] hover:text-white font-extrabold text-xs sm:text-sm shadow-sm cursor-pointer transition disabled:opacity-50"
                            >
                              <Flame className="h-4 w-4" />
                              {isBusy ? "Memproses..." : "Terima Pesanan"}
                            </button>
                          </div>
                        )}

                        {order.status_pesanan === "Sedang Disiapkan" && (
                          <div className="px-4 pb-4">
                            <button
                              disabled={isBusy}
                              onClick={() =>
                                updateOrderStatus(
                                  order.id_pesanan,
                                  "Siap Pick-up"
                                )
                              }
                              className="w-full flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-purple-500 hover:bg-purple-600 text-white font-bold text-xs sm:text-sm shadow-sm cursor-pointer transition disabled:opacity-50"
                            >
                              <Bell className="h-4 w-4" />
                              {isBusy ? "Mengirim..." : "Pesanan Siap"}
                            </button>
                          </div>
                        )}

                        {order.status_pesanan === "Siap Pick-up" && (
                          <div className="px-4 pb-4">
                            <button
                              disabled={isBusy}
                              onClick={() => {
                                setVerifyingOrder(order);
                                setVerifyModalCode("");
                              }}
                              className="w-full flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-xs sm:text-sm shadow-sm cursor-pointer transition disabled:opacity-50"
                            >
                              <PackageCheck className="h-4 w-4" />
                              Pesanan Selesai (Serah Terima)
                            </button>
                          </div>
                        )}

                        {order.status_pesanan === "Selesai" && (
                          <div className="px-4 py-2.5 bg-[#FCE7F3]/70 border-t border-[#FBCFE8] flex items-center justify-center gap-1.5 text-xs font-bold text-[#9D174D]">
                            <CheckCircle2 className="h-4 w-4" />
                            Telah Diserahkan ke Driver Ojol
                          </div>
                        )}
                      </article>
                    );
                  })
                )}
              </div>
            </section>
          );
        })}
      </div>

      {/* Modal Verifikasi Driver Ojol */}
      {verifyingOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#500724]/40 backdrop-blur-xs">
          <div className="bg-white rounded-3xl shadow-2xl border border-[#F9A8D4] w-full max-w-md overflow-hidden">
            <div className="bg-gradient-to-r from-[#FCE7F3] to-[#FDF2F5] text-[#331824] px-6 py-4 flex items-center gap-3 border-b border-[#FBCFE8]">
              <div className="h-9 w-9 rounded-xl bg-[#F472B6] text-[#500724] flex items-center justify-center">
                <ChefHat className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-base font-extrabold">
                  Verifikasi Serah Terima Ojol
                </h3>
                <p className="text-xs text-[#6B7280]">
                  Pastikan kode pesanan yang disebut driver sesuai.
                </p>
              </div>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const ok = await updateOrderStatus(
                  verifyingOrder.id_pesanan,
                  "Selesai",
                  verifyModalCode
                );
                if (ok) {
                  setVerifyingOrder(null);
                }
              }}
              className="p-6 space-y-4"
            >
              <div className="p-4 rounded-2xl bg-[#FFF7F9] border border-[#FBCFE8] text-center">
                <p className="text-xs text-[#6B7280] font-bold uppercase">
                  Kode Pesanan ({verifyingOrder.platform.nama_platform})
                </p>
                <p className="text-2xl font-mono font-extrabold text-[#9D174D] mt-1">
                  {verifyingOrder.id_pesanan}
                </p>
                <p className="text-xs text-[#6B7280] mt-1">
                  {verifyingOrder.detail_pesanan
                    .map((d) => `${d.qty}x ${d.menu.nama_menu}`)
                    .join(", ")}
                </p>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#331824] mb-1.5">
                  Ketik Ulang Kode Pesanan untuk Verifikasi
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    required
                    autoFocus
                    value={verifyModalCode}
                    onChange={(e) => setVerifyModalCode(e.target.value)}
                    placeholder={verifyingOrder.id_pesanan}
                    className="flex-1 px-3.5 py-2.5 rounded-xl border border-[#FBCFE8] bg-[#FFF7F9] font-mono font-bold text-sm uppercase text-[#331824] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#F472B6]"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setVerifyModalCode(verifyingOrder.id_pesanan)
                    }
                    className="px-3 py-2 rounded-xl bg-[#FCE7F3] hover:bg-[#FBCFE8] text-xs font-bold text-[#9D174D] cursor-pointer"
                  >
                    Cocokkan
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setVerifyingOrder(null)}
                  className="px-4 py-2.5 rounded-xl border border-[#FBCFE8] text-sm font-bold text-[#331824] hover:bg-[#FFF7F9] cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={busyOrderId === verifyingOrder.id_pesanan}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#F472B6] hover:bg-[#EC4899] text-[#500724] hover:text-white text-sm font-extrabold cursor-pointer disabled:opacity-50 transition"
                >
                  <CheckCheck className="h-4 w-4" />
                  Konfirmasi Selesai
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Simulator Modal */}
      <SimulateOrderModal
        open={simulatorOpen}
        onClose={() => setSimulatorOpen(false)}
        platforms={platforms}
        menus={menus}
        onOrderCreated={(newOrder) => {
          setOrders((prev) => [newOrder, ...prev]);
        }}
      />
    </AppShell>
  );
}
