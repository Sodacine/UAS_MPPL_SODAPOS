"use client";

import React, { useState } from "react";
import {
  Check,
  Plus,
  Send,
  Sparkles,
  Trash2,
  Webhook,
  X,
} from "lucide-react";
import type { MenuItem, OrderRecord, PlatformMitra } from "@/types/sodapos";
import { formatRupiah, getPlatformStyle } from "@/lib/format";
import { useToast } from "@/components/ToastProvider";
import { MenuImage } from "@/components/MenuImage";

interface SimulateOrderModalProps {
  open: boolean;
  onClose: () => void;
  platforms: PlatformMitra[];
  menus: MenuItem[];
  onOrderCreated: (order: OrderRecord) => void;
}

interface DraftLine {
  id_menu: number;
  qty: number;
  catatan_khusus: string;
}

const QUICK_NOTES = [
  "Pedas sedang",
  "Tanpa daun bawang",
  "Sambal dipisah",
  "Less sugar",
  "Ekstra alat makan",
];

export function SimulateOrderModal({
  open,
  onClose,
  platforms,
  menus,
  onOrderCreated,
}: SimulateOrderModalProps) {
  const { showToast } = useToast();
  const availableMenus = menus.filter(
    (m) => m.status_ketersediaan === "Tersedia"
  );

  const [selectedPlatformId, setSelectedPlatformId] = useState<number>(
    platforms[0]?.id_platform ?? 1
  );
  const [lines, setLines] = useState<DraftLine[]>(() =>
    availableMenus[0]
      ? [
          {
            id_menu: availableMenus[0].id_menu,
            qty: 1,
            catatan_khusus: "Pedas sedang",
          },
        ]
      : []
  );
  const [submitting, setSubmitting] = useState(false);

  if (!open) return null;

  const menuMap = new Map(menus.map((m) => [m.id_menu, m]));
  const totalEstimated = lines.reduce((sum, line) => {
    const m = menuMap.get(line.id_menu);
    return sum + (m ? m.harga * line.qty : 0);
  }, 0);

  function addOrIncrementMenu(menu: MenuItem) {
    if (menu.status_ketersediaan === "Habis") return;
    setLines((prev) => {
      const existingIdx = prev.findIndex((l) => l.id_menu === menu.id_menu);
      if (existingIdx >= 0) {
        return prev.map((l, i) =>
          i === existingIdx ? { ...l, qty: l.qty + 1 } : l
        );
      }
      return [
        ...prev,
        { id_menu: menu.id_menu, qty: 1, catatan_khusus: "" },
      ];
    });
  }

  function addLine() {
    const firstAvail = availableMenus[0];
    if (!firstAvail) return;
    setLines((prev) => [
      ...prev,
      { id_menu: firstAvail.id_menu, qty: 1, catatan_khusus: "" },
    ]);
  }

  function removeLine(idx: number) {
    setLines((prev) => prev.filter((_, i) => i !== idx));
  }

  function updateLine(idx: number, patch: Partial<DraftLine>) {
    setLines((prev) =>
      prev.map((item, i) => (i === idx ? { ...item, ...patch } : item))
    );
  }

  function fillRandomDemoOrder() {
    if (platforms.length === 0 || availableMenus.length === 0) return;
    const randomPlatform =
      platforms[Math.floor(Math.random() * platforms.length)];
    setSelectedPlatformId(randomPlatform.id_platform);

    const shuffled = [...availableMenus].sort(() => Math.random() - 0.5);
    const count = Math.min(2, shuffled.length);
    const picked = shuffled.slice(0, count).map((menu, i) => ({
      id_menu: menu.id_menu,
      qty: i === 0 ? 2 : 1,
      catatan_khusus:
        QUICK_NOTES[Math.floor(Math.random() * QUICK_NOTES.length)],
    }));
    setLines(picked);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (lines.length === 0) {
      showToast({
        title: "Pesanan Kosong",
        message: "Pilih minimal 1 menu yang tersedia.",
        variant: "error",
      });
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/orders/simulate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id_platform: selectedPlatformId,
          items: lines,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast({
          title: "Simulasi Webhook Gagal",
          message: data.error || "Terjadi kesalahan saat membuat order.",
          variant: "error",
        });
        return;
      }

      const order: OrderRecord = data.order;
      onOrderCreated(order);

      showToast({
        title: `Order Baru Masuk (${order.platform.nama_platform})`,
        message: `Kode ${order.id_pesanan} • Total ${formatRupiah(order.total_pembayaran)}`,
        variant: "order",
        details: order.detail_pesanan.map(
          (d) =>
            `${d.qty}x ${d.menu.nama_menu}${d.catatan_khusus ? ` (${d.catatan_khusus})` : ""}`
        ),
      });

      onClose();
    } catch {
      showToast({
        title: "Koneksi Gagal",
        message: "Tidak dapat mengirim simulasi order ke server.",
        variant: "error",
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#500724]/45 backdrop-blur-xs">
      <div className="bg-white rounded-3xl shadow-2xl border border-[#F9A8D4] w-full max-w-3xl max-h-[92vh] flex flex-col overflow-hidden">
        {/* Modal Header */}
        <div className="bg-gradient-to-r from-[#FCE7F3] via-[#FFF7F9] to-[#FCE7F3] text-[#331824] px-6 py-4 flex items-center justify-between border-b border-[#FBCFE8]">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-xl bg-[#F472B6] text-[#500724] flex items-center justify-center shadow-xs">
              <Webhook className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-extrabold">
                Simulasi Webhook Order Masuk (API Mitra)
              </h3>
              <p className="text-xs text-[#6B7280]">
                Uji penerimaan order real-time dari GoFood, GrabFood, atau
                ShopeeFood
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#9D174D] hover:bg-[#FBCFE8]/50 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="flex-1 overflow-y-auto p-6 space-y-6"
        >
          {/* Platform Picker */}
          <div>
            <div className="flex items-center justify-between mb-2.5">
              <label className="text-xs font-bold uppercase tracking-wider text-[#9D174D]">
                1. Pilih Platform Mitra
              </label>
              <button
                type="button"
                onClick={fillRandomDemoOrder}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#9D174D] hover:text-[#EC4899] bg-[#FCE7F3] hover:bg-[#FBCFE8] px-3 py-1.5 rounded-xl border border-[#F9A8D4] cursor-pointer transition"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Isi Order Acak (Demo Cepat)
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {platforms.map((platform) => {
                const selected = platform.id_platform === selectedPlatformId;
                const style = getPlatformStyle(platform.nama_platform);
                return (
                  <button
                    key={platform.id_platform}
                    type="button"
                    onClick={() => setSelectedPlatformId(platform.id_platform)}
                    className={`relative flex items-center justify-between p-3.5 rounded-2xl border-2 text-left transition cursor-pointer ${
                      selected
                        ? "border-[#EC4899] bg-[#FFF7F9] shadow-sm"
                        : "border-[#FBCFE8] hover:border-[#F9A8D4] bg-white"
                    }`}
                  >
                    <div>
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-md text-[11px] font-bold ${style.badge}`}
                      >
                        {platform.nama_platform}
                      </span>
                      <p className="text-xs text-[#6B7280] mt-1.5 font-semibold">
                        Komisi Mitra: {platform.fee_komisi}%
                      </p>
                    </div>
                    {selected && (
                      <div className="h-6 w-6 rounded-full bg-[#F472B6] text-[#500724] flex items-center justify-center">
                        <Check className="h-3.5 w-3.5" />
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Visual Menu Gallery Picker */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#9D174D] mb-2.5">
              2. Klik Foto Menu untuk Menambahkan ke Order
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {menus.map((m) => {
                const isHabis = m.status_ketersediaan === "Habis";
                const inDraft = lines.find((l) => l.id_menu === m.id_menu);
                return (
                  <button
                    key={m.id_menu}
                    type="button"
                    disabled={isHabis}
                    onClick={() => addOrIncrementMenu(m)}
                    className={`group text-left rounded-xl border overflow-hidden transition ${
                      isHabis
                        ? "border-rose-200 bg-rose-50/40 opacity-60 cursor-not-allowed"
                        : inDraft
                          ? "border-[#EC4899] ring-2 ring-[#F9A8D4] bg-[#FFF7F9] cursor-pointer"
                          : "border-[#FBCFE8] hover:border-[#F472B6] bg-white cursor-pointer"
                    }`}
                  >
                    <div className="relative aspect-video w-full bg-[#FDF2F5] overflow-hidden">
                      <MenuImage
                        src={m.gambar_url}
                        alt={m.nama_menu}
                        className={`h-full w-full object-cover transition ${
                          isHabis ? "grayscale" : "group-hover:scale-105"
                        }`}
                      />
                      {inDraft && (
                        <span className="absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded-full bg-[#F472B6] text-[#500724] text-[10px] font-extrabold shadow">
                          {inDraft.qty}x
                        </span>
                      )}
                      {isHabis && (
                        <span className="absolute inset-0 bg-rose-950/40 flex items-center justify-center text-[10px] font-extrabold text-white uppercase tracking-wider">
                          Habis
                        </span>
                      )}
                    </div>
                    <div className="p-2">
                      <p className="text-[11px] font-bold text-[#331824] line-clamp-1">
                        {m.nama_menu}
                      </p>
                      <p className="text-[11px] font-extrabold text-[#9D174D] mt-0.5">
                        {formatRupiah(m.harga)}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Selected Lines & Notes */}
          <div>
            <div className="flex items-center justify-between mb-2.5">
              <label className="text-xs font-bold uppercase tracking-wider text-[#9D174D]">
                3. Rincian Item &amp; Catatan Khusus
              </label>
              <button
                type="button"
                onClick={addLine}
                disabled={availableMenus.length === 0}
                className="inline-flex items-center gap-1 text-xs font-bold text-[#9D174D] bg-[#FCE7F3] hover:bg-[#FBCFE8] px-3 py-1.5 rounded-xl border border-[#F9A8D4] transition cursor-pointer disabled:opacity-50"
              >
                <Plus className="h-3.5 w-3.5" />
                Tambah Baris
              </button>
            </div>

            {availableMenus.length === 0 ? (
              <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-800">
                Semua menu saat ini berstatus <strong>Habis</strong>. Aktifkan
                ketersediaan menu di halaman Manajemen Menu terlebih dahulu.
              </div>
            ) : (
              <div className="space-y-3">
                {lines.map((line, idx) => {
                  const chosenMenu = menuMap.get(line.id_menu);
                  return (
                    <div
                      key={idx}
                      className="p-3.5 rounded-2xl border border-[#FBCFE8] bg-[#FFF7F9] space-y-3"
                    >
                      <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center">
                        <div className="h-14 w-24 rounded-xl overflow-hidden border border-[#FBCFE8] bg-white shrink-0">
                          <MenuImage
                            src={chosenMenu?.gambar_url}
                            alt={chosenMenu?.nama_menu || "Menu"}
                            className="h-full w-full object-cover"
                          />
                        </div>

                        <div className="flex-1 w-full">
                          <label className="block text-[11px] font-bold text-[#6B7280] mb-1">
                            Pilih Menu
                          </label>
                          <select
                            value={line.id_menu}
                            onChange={(e) =>
                              updateLine(idx, {
                                id_menu: Number(e.target.value),
                              })
                            }
                            className="w-full px-3 py-2 rounded-xl border border-[#FBCFE8] bg-white text-sm font-bold text-[#331824] focus:outline-none focus:ring-2 focus:ring-[#F472B6]"
                          >
                            {menus.map((m) => (
                              <option
                                key={m.id_menu}
                                value={m.id_menu}
                                disabled={m.status_ketersediaan === "Habis"}
                              >
                                {m.nama_menu} — {formatRupiah(m.harga)}
                                {m.status_ketersediaan === "Habis"
                                  ? " (HABIS)"
                                  : ""}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="w-full sm:w-24">
                          <label className="block text-[11px] font-bold text-[#6B7280] mb-1">
                            Jumlah (Qty)
                          </label>
                          <input
                            type="number"
                            min={1}
                            max={50}
                            value={line.qty}
                            onChange={(e) =>
                              updateLine(idx, {
                                qty: Math.max(1, Number(e.target.value) || 1),
                              })
                            }
                            className="w-full px-3 py-2 rounded-xl border border-[#FBCFE8] bg-white text-sm font-extrabold text-[#331824] focus:outline-none focus:ring-2 focus:ring-[#F472B6]"
                          />
                        </div>

                        <div className="flex items-center justify-between w-full sm:w-auto gap-2 pt-1 sm:pt-4">
                          <div className="text-right">
                            <p className="text-[11px] text-[#6B7280]">
                              Subtotal
                            </p>
                            <p className="text-sm font-extrabold text-[#9D174D]">
                              {formatRupiah(
                                (chosenMenu?.harga ?? 0) * line.qty
                              )}
                            </p>
                          </div>
                          {lines.length > 1 && (
                            <button
                              type="button"
                              onClick={() => removeLine(idx)}
                              className="p-2 rounded-xl text-rose-600 hover:bg-rose-100 cursor-pointer"
                              aria-label="Hapus item"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                      </div>

                      <div>
                        <input
                          type="text"
                          value={line.catatan_khusus}
                          onChange={(e) =>
                            updateLine(idx, { catatan_khusus: e.target.value })
                          }
                          placeholder="Catatan khusus (mis. Pedas sedang, Tanpa daun bawang)"
                          className="w-full px-3 py-1.5 rounded-xl border border-[#FBCFE8] bg-white text-xs text-[#331824] focus:outline-none focus:ring-2 focus:ring-[#F472B6]"
                        />
                        <div className="flex flex-wrap gap-1.5 mt-1.5">
                          {QUICK_NOTES.map((note) => (
                            <button
                              key={note}
                              type="button"
                              onClick={() =>
                                updateLine(idx, { catatan_khusus: note })
                              }
                              className="text-[11px] px-2.5 py-0.5 rounded-full bg-white border border-[#FBCFE8] text-[#9D174D] hover:bg-[#FCE7F3] cursor-pointer font-medium"
                            >
                              + {note}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </form>

        {/* Footer */}
        <div className="px-6 py-4 bg-[#FFF7F9] border-t border-[#FBCFE8] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <p className="text-xs text-[#6B7280] font-semibold">
              Estimasi Total Pembayaran
            </p>
            <p className="text-lg font-extrabold text-[#9D174D]">
              {formatRupiah(totalEstimated)}
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl border border-[#FBCFE8] bg-white text-[#331824] text-sm font-bold hover:bg-[#FDF2F5] cursor-pointer"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={handleSubmit}
              disabled={submitting || availableMenus.length === 0}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#F472B6] hover:bg-[#EC4899] text-[#500724] hover:text-white text-sm font-extrabold shadow-lg shadow-pink-300/40 cursor-pointer disabled:opacity-50 transition"
            >
              <Send className="h-4 w-4" />
              {submitting ? "Mengirim..." : "Kirim Order Masuk"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
