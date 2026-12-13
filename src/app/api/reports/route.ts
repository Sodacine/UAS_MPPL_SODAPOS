import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionStaff } from "@/lib/auth";
import { ensureSeeded } from "@/lib/ensure-seed";

function computeDateRange(
  range: string,
  startParam: string | null,
  endParam: string | null
) {
  const now = new Date();
  let startDate: Date;
  let endDate: Date = new Date(now);
  endDate.setHours(23, 59, 59, 999);

  if (range === "7d") {
    startDate = new Date(now);
    startDate.setDate(startDate.getDate() - 6);
    startDate.setHours(0, 0, 0, 0);
  } else if (range === "month") {
    startDate = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
  } else if (range === "custom" && startParam && endParam) {
    startDate = new Date(`${startParam}T00:00:00`);
    endDate = new Date(`${endParam}T23:59:59.999`);
    if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) {
      startDate = new Date(now);
      startDate.setHours(0, 0, 0, 0);
    }
  } else {
    // default: today
    startDate = new Date(now);
    startDate.setHours(0, 0, 0, 0);
  }

  return { startDate, endDate };
}

export async function GET(request: Request) {
  const staff = await getSessionStaff();
  if (!staff) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await ensureSeeded();
  const { searchParams } = new URL(request.url);
  const range = searchParams.get("range") || "7d";
  const startParam = searchParams.get("start");
  const endParam = searchParams.get("end");

  const { startDate, endDate } = computeDateRange(range, startParam, endParam);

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

  let totalPendapatanKotor = 0;
  let totalPotonganKomisi = 0;

  const platformBuckets = new Map<
    number,
    {
      id_platform: number;
      nama_platform: string;
      fee_komisi: number;
      jumlahPesanan: number;
      pendapatanKotor: number;
      potonganKomisi: number;
      pendapatanBersih: number;
    }
  >();

  for (const p of platforms) {
    platformBuckets.set(p.id_platform, {
      id_platform: p.id_platform,
      nama_platform: p.nama_platform,
      fee_komisi: p.fee_komisi,
      jumlahPesanan: 0,
      pendapatanKotor: 0,
      potonganKomisi: 0,
      pendapatanBersih: 0,
    });
  }

  const transactions = completedOrders.map((order) => {
    const gross = order.total_pembayaran;
    const feeRate = order.platform.fee_komisi;
    const komisiNominal = Math.round((gross * feeRate) / 100);
    const net = gross - komisiNominal;

    totalPendapatanKotor += gross;
    totalPotonganKomisi += komisiNominal;

    const bucket = platformBuckets.get(order.id_platform);
    if (bucket) {
      bucket.jumlahPesanan += 1;
      bucket.pendapatanKotor += gross;
      bucket.potonganKomisi += komisiNominal;
      bucket.pendapatanBersih += net;
    }

    return {
      ...order,
      komisi_nominal: komisiNominal,
      pendapatan_bersih: net,
    };
  });

  const totalTransaksi = transactions.length;
  const pendapatanBersih = totalPendapatanKotor - totalPotonganKomisi;

  return NextResponse.json({
    filter: {
      range,
      startDate: startDate.toISOString(),
      endDate: endDate.toISOString(),
    },
    summary: {
      totalPendapatanKotor,
      totalPotonganKomisi,
      pendapatanBersih,
      totalTransaksi,
    },
    platformComparison: Array.from(platformBuckets.values()),
    transactions,
  });
}

