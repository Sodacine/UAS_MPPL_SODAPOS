import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionStaff } from "@/lib/auth";
import { ensureSeeded } from "@/lib/ensure-seed";

export async function GET(request: Request) {
  const staff = await getSessionStaff();
  if (!staff) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await ensureSeeded();
  const { searchParams } = new URL(request.url);
  const status = searchParams.get("status");
  const search = searchParams.get("search")?.trim();

  const where: Record<string, unknown> = {};
  if (status) {
    where.status_pesanan = status;
  }
  if (search) {
    where.id_pesanan = { contains: search };
  }

  const orders = await prisma.pesanan.findMany({
    where,
    include: {
      platform: true,
      staff: {
        select: {
          id_staff: true,
          username: true,
          nama_staff: true,
        },
      },
      detail_pesanan: {
        include: {
          menu: true,
        },
        orderBy: { id_detail: "asc" },
      },
    },
    orderBy: { waktu_pesanan: "desc" },
  });

  return NextResponse.json({ orders });
}

