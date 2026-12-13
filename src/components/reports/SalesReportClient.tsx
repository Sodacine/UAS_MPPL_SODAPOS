"use client";

import React, { useMemo, useState } from "react";
import * as XLSX from "xlsx";
import {
  Banknote,
  Calendar,
  Download,
  FileSpreadsheet,
  Percent,
  Printer,
  Receipt,
  ShoppingBag,
  TrendingUp,
} from "lucide-react";
import type { ReportResponse, StaffProfile } from "@/types/sodapos";
import {
  formatDateTime,
  formatRupiah,
  getPlatformStyle,
} from "@/lib/format";
import { AppShell } from "@/components/AppShell";
import { useToast } from "@/components/ToastProvider";

interface SalesReportClientProps {
  staff: StaffProfile;
  initialReport: ReportResponse;
}

type DateRangePreset = "today" | "7d" | "month" | "custom";

const PASTEL_CHART_COLORS: Record<string, { main: string; light: string }> = {
  GoFood: { main: "#F472B6", light: "#FBCFE8" }, // Pastel Pink
  GrabFood: { main: "#C084FC", light: "#E9D5FF" }, // Lavender
  ShopeeFood: { main: "#FB7185", light: "#FECDD3" }, // Rose / Coral
};

function getChartColors(namaPlatform: string) {
  return (
    PASTEL_CHART_COLORS[namaPlatform] || { main: "#FDA4AF", light: "#FFE4E6" }
  );
}

export function SalesReportClient({
  staff,
  initialReport,
}: SalesReportClientProps) {
  const { showToast } = useToast();
  const [report, setReport] = useState<ReportResponse>(initialReport);
  const [range, setRange] = useState<DateRangePreset>("7d");
  const [customStart, setCustomStart] = useState(() =>
    new Date(Date.now() - 6 * 86400000).toISOString().slice(0, 10)
  );
  const [customEnd, setCustomEnd] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [loading, setLoading] = useState(false);

  async function fetchReport(
    nextRange: DateRangePreset,
    start = customStart,
    end = customEnd
  ) {
    setLoading(true);
    try {
      const params = new URLSearchParams({ range: nextRange });
      if (nextRange === "custom") {
        params.set("start", start);
        params.set("end", end);
      }
      const res = await fetch(`/api/reports?${params.toString()}`, {
        cache: "no-store",
      });
      if (!res.ok) {
        showToast({
          title: "Gagal Memuat Laporan",
          message: "Terjadi kesalahan saat mengambil data laporan.",
          variant: "error",
        });
        return;
      }
      const data: ReportResponse = await res.json();
      setReport(data);
    } catch {
      showToast({
        title: "Koneksi Gagal",
        message: "Tidak dapat menghubungi server.",
        variant: "error",
      });
    } finally {
      setLoading(false);
    }
  }

  function handlePresetClick(preset: DateRangePreset) {
    setRange(preset);
    if (preset !== "custom") {
      fetchReport(preset);
    }
  }

  function handleExportExcel() {
    if (report.transactions.length === 0) {
      showToast({
        title: "Tidak Ada Data",
        message: "Belum ada transaksi selesai untuk diekspor.",
        variant: "info",
      });
      return;
    }

    const summaryRows = [
      {
        Metrik: "Total Pendapatan Kotor",
        Nilai: report.summary.totalPendapatanKotor,
      },
      {
        Metrik: "Total Potongan Komisi Platform",
        Nilai: report.summary.totalPotonganKomisi,
      },
      {
        Metrik: "Pendapatan Bersih",
        Nilai: report.summary.pendapatanBersih,
      },
      {
        Metrik: "Total Transaksi Selesai",
        Nilai: report.summary.totalTransaksi,
      },
    ];

    const platformRows = report.platformComparison.map((p) => ({
      Platform: p.nama_platform,
      "Fee Komisi (%)": p.fee_komisi,
      "Jumlah Pesanan": p.jumlahPesanan,
      "Pendapatan Kotor (Rp)": p.pendapatanKotor,
      "Potongan Komisi (Rp)": p.potonganKomisi,
      "Pendapatan Bersih (Rp)": p.pendapatanBersih,
    }));

    const txRows = report.transactions.map((t) => ({
      "ID Pesanan": t.id_pesanan,
      "Waktu Pesanan": formatDateTime(t.waktu_pesanan),
      "Platform Mitra": t.platform.nama_platform,
      "Daftar Item": t.detail_pesanan
        .map((d) => `${d.qty}x ${d.menu.nama_menu}`)
        .join("; "),
      "Total Pembayaran (Rp)": t.total_pembayaran,
      "Komisi Platform (Rp)": t.komisi_nominal,
      "Pendapatan Bersih (Rp)": t.pendapatan_bersih,
      "Staf Penanggung Jawab": t.staff?.nama_staff || "-",
    }));

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(
      wb,
      XLSX.utils.json_to_sheet(txRows),
      "Rincian Transaksi"
    );
    XLSX.utils.book_append_sheet(
      wb,
      XLSX.utils.json_to_sheet(platformRows),
      "Per Platform"
    );
    XLSX.utils.book_append_sheet(
      wb,
      XLSX.utils.json_to_sheet(summaryRows),
      "Ringkasan KPI"
    );

    const filename = `Laporan-SODAPOS-${range}-${new Date().toISOString().slice(0, 10)}.xlsx`;
    XLSX.writeFile(wb, filename);

    showToast({
      title: "Export Excel Berhasil",
      message: `File ${filename} berhasil diunduh.`,
      variant: "success",
    });
  }

  function handleExportCsv() {
    if (report.transactions.length === 0) {
      showToast({
        title: "Tidak Ada Data",
        message: "Belum ada transaksi selesai untuk diekspor.",
        variant: "info",
      });
      return;
    }

    const header = [
      "ID Pesanan",
      "Waktu",
      "Platform Mitra",
      "Daftar Item",
      "Total Pembayaran",
      "Potongan Komisi",
      "Pendapatan Bersih",
      "Staf",
    ];

    const escapeCsv = (val: string | number) =>
      `"${String(val).replace(/"/g, '""')}"`;

    const rows = report.transactions.map((t) => [
      t.id_pesanan,
      formatDateTime(t.waktu_pesanan),
      t.platform.nama_platform,
      t.detail_pesanan.map((d) => `${d.qty}x ${d.menu.nama_menu}`).join("; "),
      t.total_pembayaran,
      t.komisi_nominal,
      t.pendapatan_bersih,
      t.staff?.nama_staff || "-",
    ]);

    const csvContent =
      "\uFEFF" +
      [header, ...rows].map((row) => row.map(escapeCsv).join(",")).join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `Laporan-SODAPOS-${range}-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);

    showToast({
      title: "Export CSV Berhasil",
      message: "Laporan CSV berhasil diunduh.",
      variant: "success",
    });
  }

  function handleExportPdf() {
    window.print();
  }

  const platformComparison = report.platformComparison;

  const maxRevenue = useMemo(() => {
    return Math.max(
      ...platformComparison.map((p) => p.pendapatanKotor),
      1
    );
  }, [platformComparison]);

  const totalPlatformOrders = useMemo(
    () => platformComparison.reduce((sum, p) => sum + p.jumlahPesanan, 0),
    [platformComparison]
  );

  const donutSegments = useMemo(() => {
    const radius = 56;
    const circumference = 2 * Math.PI * radius;
    return platformComparison.reduce<
      Array<
        (typeof platformComparison)[number] & {
          ratio: number;
          strokeDasharray: string;
          strokeDashoffset: number;
          color: string;
          nextOffset: number;
        }
      >
    >((acc, p) => {
      const currentOffset =
        acc.length > 0 ? acc[acc.length - 1].nextOffset : 0;
      const ratio =
        totalPlatformOrders > 0 ? p.jumlahPesanan / totalPlatformOrders : 0;
      const strokeLength = ratio * circumference;
      acc.push({
        ...p,
        ratio,
        strokeDasharray: `${strokeLength} ${circumference - strokeLength}`,
        strokeDashoffset: -currentOffset,
        color: getChartColors(p.nama_platform).main,
        nextOffset: currentOffset + strokeLength,
      });
      return acc;
    }, []);
  }, [platformComparison, totalPlatformOrders]);

  const rangeLabel = {
    today: "Hari Ini",
    "7d": "7 Hari Terakhir",
    month: "Bulan Ini",
    custom: `${customStart} s/d ${customEnd}`,
  }[range];

  return (
    <AppShell
      staff={staff}
      title="Rekapitulasi Laporan Penjualan"
      subtitle="Analisis pendapatan kotor, potongan komisi platform mitra, pendapatan bersih, dan rincian transaksi selesai."
      headerRight={
        <div className="flex flex-wrap items-center gap-2 print:hidden">
          <button
            onClick={handleExportPdf}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#FBCFE8] bg-white hover:bg-[#FDF2F5] text-[#331824] text-xs sm:text-sm font-bold cursor-pointer transition"
          >
            <Printer className="h-4 w-4 text-[#EC4899]" />
            Export PDF
          </button>
          <button
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#FBCFE8] bg-white hover:bg-[#FDF2F5] text-[#331824] text-xs sm:text-sm font-bold cursor-pointer transition"
          >
            <Download className="h-4 w-4 text-[#EC4899]" />
            Export CSV
          </button>
          <button
            onClick={handleExportExcel}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#F472B6] hover:bg-[#EC4899] text-[#500724] hover:text-white text-xs sm:text-sm font-extrabold shadow-md shadow-pink-300/40 cursor-pointer transition"
          >
            <FileSpreadsheet className="h-4 w-4" />
            Export Excel (.xlsx)
          </button>
        </div>
      }
    >
      {/* Print-Only Formal Report Header */}
      <div className="hidden print:block mb-6 border-b-2 border-[#331824] pb-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-extrabold">
              SODAPOS — Laporan Penjualan Cloud Kitchen
            </h1>
            <p className="text-sm text-slate-600">
              Periode: {rangeLabel} • Status: Pesanan Selesai
            </p>
          </div>
          <div className="text-right text-xs text-slate-600">
            <p>Dicetak oleh: {staff.nama_staff}</p>
            <p>Tanggal Cetak: {formatDateTime(new Date().toISOString())}</p>
          </div>
        </div>
      </div>

      {/* Date Range Filter Bar */}
      <div className="bg-white rounded-2xl border border-[#F9A8D4] p-4 mb-6 shadow-[0_4px_20px_-4px_rgba(244,114,182,0.14)] flex flex-col lg:flex-row lg:items-center justify-between gap-4 print:hidden">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#9D174D] mr-1">
            <Calendar className="h-4 w-4 text-[#EC4899]" />
            Periode:
          </span>
          {(
            [
              { id: "today", label: "Hari Ini" },
              { id: "7d", label: "7 Hari Terakhir" },
              { id: "month", label: "Bulan Ini" },
              { id: "custom", label: "Custom Date Range" },
            ] as { id: DateRangePreset; label: string }[]
          ).map((item) => (
            <button
              key={item.id}
              onClick={() => handlePresetClick(item.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer transition ${
                range === item.id
                  ? "bg-[#FCE7F3] text-[#9D174D] border border-[#F9A8D4]"
                  : "bg-[#FFF7F9] text-[#6B7280] hover:bg-[#FDF2F5] hover:text-[#331824]"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {range === "custom" && (
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="date"
              value={customStart}
              onChange={(e) => setCustomStart(e.target.value)}
              className="px-3 py-1.5 rounded-xl border border-[#FBCFE8] bg-[#FFF7F9] text-xs font-bold text-[#331824]"
            />
            <span className="text-xs text-[#6B7280] font-bold">s/d</span>
            <input
              type="date"
              value={customEnd}
              onChange={(e) => setCustomEnd(e.target.value)}
              className="px-3 py-1.5 rounded-xl border border-[#FBCFE8] bg-[#FFF7F9] text-xs font-bold text-[#331824]"
            />
            <button
              onClick={() => fetchReport("custom", customStart, customEnd)}
              disabled={loading}
              className="px-4 py-1.5 rounded-xl bg-[#F472B6] hover:bg-[#EC4899] text-[#500724] hover:text-white text-xs font-extrabold cursor-pointer disabled:opacity-50 transition"
            >
              {loading ? "Memuat..." : "Terapkan"}
            </button>
          </div>
        )}
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
        <div className="bg-white rounded-2xl border border-[#F9A8D4] p-5 shadow-[0_6px_22px_-6px_rgba(244,114,182,0.16)]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-[#6B7280]">
              Pendapatan Kotor
            </span>
            <div className="h-9 w-9 rounded-xl bg-[#FCE7F3] text-[#9D174D] flex items-center justify-center">
              <Banknote className="h-5 w-5" />
            </div>
          </div>
          <p className="text-2xl font-extrabold text-[#331824] mt-3">
            {formatRupiah(report.summary.totalPendapatanKotor)}
          </p>
          <p className="text-xs text-[#6B7280] mt-1">
            Total omzet pesanan selesai ({rangeLabel})
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-[#F9A8D4] p-5 shadow-[0_6px_22px_-6px_rgba(244,114,182,0.16)]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-[#6B7280]">
              Potongan Komisi Mitra
            </span>
            <div className="h-9 w-9 rounded-xl bg-rose-100 text-rose-700 flex items-center justify-center">
              <Percent className="h-5 w-5" />
            </div>
          </div>
          <p className="text-2xl font-extrabold text-rose-600 mt-3">
            - {formatRupiah(report.summary.totalPotonganKomisi)}
          </p>
          <p className="text-xs text-[#6B7280] mt-1">
            Akumulasi fee_komisi platform ojol
          </p>
        </div>

        <div className="bg-gradient-to-br from-white to-[#FCE7F3]/70 rounded-2xl border border-[#F472B6] p-5 shadow-[0_8px_24px_-6px_rgba(244,114,182,0.25)]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-[#9D174D]">
              Pendapatan Bersih
            </span>
            <div className="h-9 w-9 rounded-xl bg-[#F472B6] text-[#500724] flex items-center justify-center">
              <TrendingUp className="h-5 w-5" />
            </div>
          </div>
          <p className="text-2xl font-extrabold text-[#9D174D] mt-3">
            {formatRupiah(report.summary.pendapatanBersih)}
          </p>
          <p className="text-xs text-[#9D174D]/80 mt-1">
            Diterima bersih oleh cloud kitchen
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-[#F9A8D4] p-5 shadow-[0_6px_22px_-6px_rgba(244,114,182,0.16)]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-[#6B7280]">
              Transaksi Selesai
            </span>
            <div className="h-9 w-9 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center">
              <ShoppingBag className="h-5 w-5" />
            </div>
          </div>
          <p className="text-2xl font-extrabold text-[#331824] mt-3">
            {report.summary.totalTransaksi} Order
          </p>
          <p className="text-xs text-[#6B7280] mt-1">
            Hanya menghitung status &quot;Selesai&quot;
          </p>
        </div>
      </div>

      {/* Charts Row: Pastel Pink, Rose, Coral & Lavender Palette */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        {/* Bar Chart */}
        <section className="lg:col-span-2 bg-white rounded-2xl border border-[#F9A8D4] p-6 shadow-[0_6px_22px_-6px_rgba(244,114,182,0.16)]">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="text-base font-extrabold text-[#331824]">
                Perbandingan Pendapatan per Platform Mitra
              </h2>
              <p className="text-xs text-[#6B7280]">
                GoFood vs GrabFood vs ShopeeFood (Palet Pastel Pink, Lavender
                &amp; Rose)
              </p>
            </div>
          </div>

          <div className="space-y-5">
            {platformComparison.map((p) => {
              const pStyle = getPlatformStyle(p.nama_platform);
              const chartColor = getChartColors(p.nama_platform);
              const grossWidth = Math.round(
                (p.pendapatanKotor / maxRevenue) * 100
              );
              const netWidth = Math.round(
                (p.pendapatanBersih / maxRevenue) * 100
              );

              return (
                <div key={p.id_platform} className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2">
                      <span
                        className={`px-2.5 py-0.5 rounded-md font-bold ${pStyle.badge}`}
                      >
                        {p.nama_platform}
                      </span>
                      <span className="text-[#6B7280] font-semibold">
                        Fee {p.fee_komisi}% • {p.jumlahPesanan} pesanan
                      </span>
                    </div>
                    <div className="font-bold text-[#331824]">
                      {formatRupiah(p.pendapatanKotor)}{" "}
                      <span className="text-[#9D174D] font-bold">
                        (Bersih: {formatRupiah(p.pendapatanBersih)})
                      </span>
                    </div>
                  </div>

                  {/* Pastel Bar visual */}
                  <div className="space-y-1.5">
                    <div className="h-4 w-full rounded-full bg-[#FFF7F9] border border-[#FCE7F3] overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${Math.max(grossWidth, p.pendapatanKotor > 0 ? 4 : 0)}%`,
                          backgroundColor: chartColor.light,
                        }}
                      />
                    </div>
                    <div className="h-4 w-full rounded-full overflow-hidden -mt-5.5 relative">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${Math.max(netWidth, p.pendapatanBersih > 0 ? 4 : 0)}%`,
                          backgroundColor: chartColor.main,
                        }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-5 pt-4 border-t border-[#FCE7F3] flex items-center gap-5 text-xs text-[#6B7280]">
            <span className="flex items-center gap-1.5">
              <span className="h-3 w-3 rounded-sm bg-[#FBCFE8] inline-block" />
              Pendapatan Kotor
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-3 w-3 rounded-sm bg-[#F472B6] inline-block" />
              Pendapatan Bersih (Setelah Komisi)
            </span>
          </div>
        </section>

        {/* Donut Chart */}
        <section className="bg-white rounded-2xl border border-[#F9A8D4] p-6 shadow-[0_6px_22px_-6px_rgba(244,114,182,0.16)] flex flex-col justify-between">
          <div>
            <h2 className="text-base font-extrabold text-[#331824]">
              Distribusi Order Mitra
            </h2>
            <p className="text-xs text-[#6B7280]">
              Proporsi jumlah pesanan selesai
            </p>
          </div>

          <div className="my-5 flex items-center justify-center relative">
            <svg width="160" height="160" viewBox="0 0 160 160">
              <circle
                cx="80"
                cy="80"
                r="56"
                fill="none"
                stroke="#FCE7F3"
                strokeWidth="20"
              />
              {totalPlatformOrders > 0 &&
                donutSegments.map((seg) => (
                  <circle
                    key={seg.id_platform}
                    cx="80"
                    cy="80"
                    r="56"
                    fill="none"
                    stroke={seg.color}
                    strokeWidth="20"
                    strokeDasharray={seg.strokeDasharray}
                    strokeDashoffset={seg.strokeDashoffset}
                    transform="rotate(-90 80 80)"
                  />
                ))}
            </svg>
            <div className="absolute text-center">
              <p className="text-2xl font-extrabold text-[#331824]">
                {totalPlatformOrders}
              </p>
              <p className="text-[11px] font-semibold text-[#6B7280]">
                Total Order
              </p>
            </div>
          </div>

          <div className="space-y-2.5">
            {donutSegments.map((seg) => (
              <div
                key={seg.id_platform}
                className="flex items-center justify-between text-xs"
              >
                <div className="flex items-center gap-2">
                  <span
                    className="h-3 w-3 rounded-full"
                    style={{ backgroundColor: seg.color }}
                  />
                  <span className="font-bold text-[#331824]">
                    {seg.nama_platform}
                  </span>
                </div>
                <span className="font-semibold text-[#6B7280]">
                  {seg.jumlahPesanan} order ({Math.round(seg.ratio * 100)}%)
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Transactions Table */}
      <section className="bg-white rounded-2xl border border-[#F9A8D4] shadow-[0_6px_22px_-6px_rgba(244,114,182,0.16)] overflow-hidden">
        <div className="px-6 py-4 border-b border-[#FBCFE8] flex items-center justify-between">
          <div>
            <h2 className="text-base font-extrabold text-[#331824]">
              Rincian Transaksi Selesai
            </h2>
            <p className="text-xs text-[#6B7280]">
              Menampilkan {report.transactions.length} transaksi pada periode{" "}
              {rangeLabel}
            </p>
          </div>
        </div>

        {report.transactions.length === 0 ? (
          <div className="p-12 text-center">
            <Receipt className="h-10 w-10 text-[#F472B6] mx-auto mb-3" />
            <h3 className="text-base font-extrabold text-[#331824]">
              Belum Ada Transaksi Selesai
            </h3>
            <p className="text-sm text-[#6B7280] mt-1">
              Tidak ditemukan pesanan berstatus &quot;Selesai&quot; pada rentang
              tanggal ini.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#FDF2F5] border-b border-[#FBCFE8] text-[11px] font-bold uppercase tracking-wider text-[#9D174D]">
                  <th className="py-3.5 px-4">ID Pesanan</th>
                  <th className="py-3.5 px-4">Waktu</th>
                  <th className="py-3.5 px-4">Platform</th>
                  <th className="py-3.5 px-4">Daftar Item</th>
                  <th className="py-3.5 px-4 text-right">Total Kotor</th>
                  <th className="py-3.5 px-4 text-right">Komisi</th>
                  <th className="py-3.5 px-4 text-right">Bersih</th>
                  <th className="py-3.5 px-4">Staf</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#FCE7F3] text-sm">
                {report.transactions.map((tx) => {
                  const pStyle = getPlatformStyle(tx.platform.nama_platform);
                  return (
                    <tr
                      key={tx.id_pesanan}
                      className="hover:bg-[#FFF7F9] transition"
                    >
                      <td className="py-3.5 px-4 font-mono font-extrabold text-[#331824] whitespace-nowrap">
                        {tx.id_pesanan}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#6B7280] whitespace-nowrap">
                        {formatDateTime(tx.waktu_pesanan)}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span
                          className={`inline-block px-2.5 py-0.5 rounded-md text-[11px] font-bold ${pStyle.badge}`}
                        >
                          {tx.platform.nama_platform} ({tx.platform.fee_komisi}%)
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#331824] max-w-xs">
                        {tx.detail_pesanan.map((d) => (
                          <div key={d.id_detail}>
                            <span className="font-bold text-[#9D174D]">
                              {d.qty}x
                            </span>{" "}
                            {d.menu.nama_menu}
                          </div>
                        ))}
                      </td>
                      <td className="py-3.5 px-4 text-right font-bold text-[#331824] whitespace-nowrap">
                        {formatRupiah(tx.total_pembayaran)}
                      </td>
                      <td className="py-3.5 px-4 text-right text-xs font-semibold text-rose-600 whitespace-nowrap">
                        -{formatRupiah(tx.komisi_nominal)}
                      </td>
                      <td className="py-3.5 px-4 text-right font-extrabold text-[#9D174D] whitespace-nowrap">
                        {formatRupiah(tx.pendapatan_bersih)}
                      </td>
                      <td className="py-3.5 px-4 text-xs font-semibold text-[#6B7280] whitespace-nowrap">
                        {tx.staff?.nama_staff || "-"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </AppShell>
  );
}
