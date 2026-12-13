import { redirect } from "next/navigation";
import { getSessionStaff } from "@/lib/auth";
import { ensureSeeded } from "@/lib/ensure-seed";
import { prisma } from "@/lib/prisma";
import { KdsDashboardClient } from "@/components/kds/KdsDashboardClient";
import type { MenuItem, OrderRecord } from "@/types/sodapos";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const staff = await getSessionStaff();
  if (!staff) {
    redirect("/login");
  }

  await ensureSeeded();

  const [orders, platforms, menus] = await Promise.all([
    prisma.pesanan.findMany({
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
    prisma.platformMitra.findMany({ orderBy: { id_platform: "asc" } }),
    prisma.menu.findMany({ orderBy: { id_menu: "asc" } }),
  ]);

  const serializedOrders: OrderRecord[] = orders.map((o) => ({
    ...o,
    waktu_pesanan: o.waktu_pesanan.toISOString(),
    status_pesanan: o.status_pesanan as OrderRecord["status_pesanan"],
    detail_pesanan: o.detail_pesanan.map((d) => ({
      ...d,
      menu: {
        ...d.menu,
        status_ketersediaan: d.menu
          .status_ketersediaan as MenuItem["status_ketersediaan"],
      },
    })),
  }));

  const serializedMenus: MenuItem[] = menus.map((m) => ({
    ...m,
    status_ketersediaan: m.status_ketersediaan as MenuItem["status_ketersediaan"],
  }));

  return (
    <KdsDashboardClient
      staff={staff}
      initialOrders={serializedOrders}
      platforms={platforms}
      menus={serializedMenus}
    />
  );
}

