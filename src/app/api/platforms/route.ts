import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionStaff } from "@/lib/auth";
import { ensureSeeded } from "@/lib/ensure-seed";

export async function GET() {
  const staff = await getSessionStaff();
  if (!staff) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await ensureSeeded();
  const platforms = await prisma.platformMitra.findMany({
    orderBy: { id_platform: "asc" },
  });

  return NextResponse.json({ platforms });
}

