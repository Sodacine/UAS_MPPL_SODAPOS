import { redirect } from "next/navigation";
import { getSessionStaff } from "@/lib/auth";
import { ensureSeeded } from "@/lib/ensure-seed";
import { prisma } from "@/lib/prisma";
import { SalesReportClient } from "@/components/reports/SalesReportClient";
import type { MenuItem, ReportResponse } from "@/types/sodapos";

export const dynamic = "force-dynamic";

export default async function LaporanPage() {
  const staff = await getSessionStaff();
  if (!staff) {
    redirect("/login");
  }

  await ensureSeeded();

  const now = new Date();
  const startDate = new Date(now);
  startDate.setDate(startDate.getDate() - 6);
  startDate.setHours(0, 0, 0, 0);
  const endDate = new Date(now);
  endDate.setHours(23, 59, 59, 999);

  const [platforms, completedOrders] = await Promise.all([
    prisma.platformMitra.findMany({ orderBy: { id_platform: "asc" } }),
    prisma.pesanan.findMany({
      where: {
        status_pesanan: "Selesai",
        waktu_pesanan: {
          gte: startDate,
          lte: endDate,
        },
      },
      include: {
        platform: true,
        staff: {
          select: { id_staff: true, username: true, nama_staff: true },
        },
        detail_pesanan: {
          include: { menu: true },
          orderBy: { id_detail: "asc" },
        },
      },
      orderBy: { waktu_pesanan: "desc" },
    }),
  ]);

  const platformBuckets = new Map(
    platforms.map((p) => [
      p.id_platform,
      {
        id_platform: p.id_platform,
        nama_platform: p.nama_platform,
        fee_komisi: p.fee_komisi,
        jumlahPesanan: 0,
        pendapatanKotor: 0,
        potonganKomisi: 0,
        pendapatanBersih: 0,
      },
    ])
  );

  const transactions = completedOrders.map((order) => {
    const gross = order.total_pembayaran;
    const komisiNominal = Math.round((gross * order.platform.fee_komisi) / 100);
    const net = gross - komisiNominal;

    const bucket = platformBuckets.get(order.id_platform);
    if (bucket) {
      bucket.jumlahPesanan += 1;
      bucket.pendapatanKotor += gross;
      bucket.potonganKomisi += komisiNominal;
      bucket.pendapatanBersih += net;
    }

    return {
      ...order,
      waktu_pesanan: order.waktu_pesanan.toISOString(),
      status_pesanan: "Selesai" as const,
      komisi_nominal: komisiNominal,
      pendapatan_bersih: net,
      detail_pesanan: order.detail_pesanan.map((d) => ({
        ...d,
        menu: {
          ...d.menu,
          status_ketersediaan: d.menu
            .status_ketersediaan as MenuItem["status_ketersediaan"],
        },
      })),
    };
  });

  const totalPendapatanKotor = transactions.reduce(
    (sum, t) => sum + t.total_pembayaran,
    0
  );
  const totalPotonganKomisi = transactions.reduce(
    (sum, t) => sum + t.komisi_nominal,
    0
  );

  const initialReport: ReportResponse = {
    filter: {
      range: "7d",
      startDate: startDate.toISOString(),
      endDate: endDate.toISOString(),
    },
    summary: {
      totalPendapatanKotor,
      totalPotonganKomisi,
      pendapatanBersih: totalPendapatanKotor - totalPotonganKomisi,
      totalTransaksi: transactions.length,
    },
    platformComparison: Array.from(platformBuckets.values()),
    transactions,
  };

  return <SalesReportClient staff={staff} initialReport={initialReport} />;
}
