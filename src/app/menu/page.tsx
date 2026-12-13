import { redirect } from "next/navigation";
import { getSessionStaff } from "@/lib/auth";
import { ensureSeeded } from "@/lib/ensure-seed";
import { prisma } from "@/lib/prisma";
import { MenuManagementClient } from "@/components/menu/MenuManagementClient";
import type { MenuItem } from "@/types/sodapos";

export const dynamic = "force-dynamic";

export default async function MenuPage() {
  const staff = await getSessionStaff();
  if (!staff) {
    redirect("/login");
  }

  await ensureSeeded();
  const menus = await prisma.menu.findMany({
    orderBy: { id_menu: "asc" },
  });

  const serializedMenus: MenuItem[] = menus.map((m) => ({
    ...m,
    status_ketersediaan: m.status_ketersediaan as MenuItem["status_ketersediaan"],
  }));

  return <MenuManagementClient staff={staff} initialMenus={serializedMenus} />;
}

