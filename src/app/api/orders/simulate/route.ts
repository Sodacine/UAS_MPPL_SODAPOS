import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionStaff } from "@/lib/auth";

interface IncomingOrderItem {
  id_menu: number;
  qty: number;
  catatan_khusus?: string;
}

function getPlatformPrefix(namaPlatform: string): string {
  const lower = namaPlatform.toLowerCase();
  if (lower.includes("gofood")) return "GF";
  if (lower.includes("grab")) return "GRB";
  if (lower.includes("shopee")) return "SPF";
  return "ORD";
}

async function generateOrderCode(prefix: string): Promise<string> {
  for (let attempt = 0; attempt < 10; attempt++) {
    const num = Math.floor(1100 + Math.random() * 8899);
    const candidate = `${prefix}-${num}`;
    const existing = await prisma.pesanan.findUnique({
      where: { id_pesanan: candidate },
      select: { id_pesanan: true },
    });
    if (!existing) return candidate;
  }
  return `${prefix}-${Date.now().toString().slice(-6)}`;
}

export async function POST(request: Request) {
  const staff = await getSessionStaff();
  if (!staff) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json().catch(() => null);
    const id_platform = Number(body?.id_platform);
    const rawItems: IncomingOrderItem[] = Array.isArray(body?.items)
      ? body.items
      : [];

    if (!Number.isInteger(id_platform) || id_platform <= 0) {
      return NextResponse.json(
        { error: "Platform mitra wajib dipilih." },
        { status: 400 }
      );
    }

    if (rawItems.length === 0) {
      return NextResponse.json(
        { error: "Minimal harus ada 1 item menu dalam pesanan." },
        { status: 400 }
      );
    }

    const platform = await prisma.platformMitra.findUnique({
      where: { id_platform },
    });
    if (!platform) {
      return NextResponse.json(
        { error: "Platform mitra tidak ditemukan." },
        { status: 404 }
      );
    }

    const menuIds = rawItems.map((i) => Number(i.id_menu));
    const menus = await prisma.menu.findMany({
      where: { id_menu: { in: menuIds } },
    });
    const menuMap = new Map(menus.map((m) => [m.id_menu, m]));

    const validatedDetails: {
      id_menu: number;
      qty: number;
      subtotal: number;
      catatan_khusus: string | null;
    }[] = [];

    let total_pembayaran = 0;

    for (const item of rawItems) {
      const id_menu = Number(item.id_menu);
      const qty = Number(item.qty);
      const menu = menuMap.get(id_menu);

      if (!menu) {
        return NextResponse.json(
          { error: `Menu dengan ID ${id_menu} tidak ditemukan.` },
          { status: 404 }
        );
      }
      if (menu.status_ketersediaan === "Habis") {
        return NextResponse.json(
          {
            error: `Menu "${menu.nama_menu}" berstatus Habis dan tidak dapat dipesan.`,
          },
          { status: 400 }
        );
      }
      if (!Number.isInteger(qty) || qty <= 0) {
        return NextResponse.json(
          { error: `Jumlah (qty) untuk "${menu.nama_menu}" tidak valid.` },
          { status: 400 }
        );
      }

      const subtotal = menu.harga * qty;
      total_pembayaran += subtotal;
      const catatan =
        typeof item.catatan_khusus === "string" && item.catatan_khusus.trim()
          ? item.catatan_khusus.trim()
          : null;

      validatedDetails.push({
        id_menu,
        qty,
        subtotal,
        catatan_khusus: catatan,
      });
    }

    const prefix = getPlatformPrefix(platform.nama_platform);
    const id_pesanan = await generateOrderCode(prefix);

    const createdOrder = await prisma.pesanan.create({
      data: {
        id_pesanan,
        id_staff: null,
        id_platform: platform.id_platform,
        waktu_pesanan: new Date(),
        status_pesanan: "Menunggu",
        total_pembayaran,
        detail_pesanan: {
          create: validatedDetails,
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
    });

    return NextResponse.json(
      {
        message: `Pesanan baru ${id_pesanan} masuk dari ${platform.nama_platform}!`,
        order: createdOrder,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Simulate order error:", error);
    return NextResponse.json(
      { error: "Gagal mensimulasikan pesanan masuk." },
      { status: 500 }
    );
  }
}

