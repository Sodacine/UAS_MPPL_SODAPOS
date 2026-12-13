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
  const menus = await prisma.menu.findMany({
    orderBy: { id_menu: "asc" },
  });

  return NextResponse.json({ menus });
}

export async function POST(request: Request) {
  const staff = await getSessionStaff();
  if (!staff) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json().catch(() => null);
    const nama_menu =
      typeof body?.nama_menu === "string" ? body.nama_menu.trim() : "";
    const deskripsi =
      typeof body?.deskripsi === "string" ? body.deskripsi.trim() : "";
    const harga = Number(body?.harga);
    const status_ketersediaan =
      body?.status_ketersediaan === "Habis" ? "Habis" : "Tersedia";
    const kategori =
      typeof body?.kategori === "string" && body.kategori.trim()
        ? body.kategori.trim()
        : "Makanan";
    const gambar_url =
      typeof body?.gambar_url === "string" && body.gambar_url.trim()
        ? body.gambar_url.trim()
        : "/images/menu/default-dish.svg";

    if (!nama_menu || !deskripsi || !Number.isFinite(harga) || harga <= 0) {
      return NextResponse.json(
        {
          error:
            "Nama menu, deskripsi, dan harga valid (> 0) wajib diisi.",
        },
        { status: 400 }
      );
    }

    const created = await prisma.menu.create({
      data: {
        nama_menu,
        deskripsi,
        harga: Math.round(harga),
        status_ketersediaan,
        kategori,
        gambar_url,
      },
    });

    return NextResponse.json(
      {
        message: "Menu baru berhasil ditambahkan.",
        menu: created,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Create menu error:", error);
    return NextResponse.json(
      { error: "Gagal menambahkan menu." },
      { status: 500 }
    );
  }
}

