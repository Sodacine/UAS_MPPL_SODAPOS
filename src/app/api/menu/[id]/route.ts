import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionStaff } from "@/lib/auth";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const staff = await getSessionStaff();
  if (!staff) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await context.params;
    const id_menu = Number(id);
    if (!Number.isInteger(id_menu) || id_menu <= 0) {
      return NextResponse.json({ error: "ID menu tidak valid." }, { status: 400 });
    }

    const existing = await prisma.menu.findUnique({ where: { id_menu } });
    if (!existing) {
      return NextResponse.json({ error: "Menu tidak ditemukan." }, { status: 404 });
    }

    const body = await request.json().catch(() => null);
    const data: {
      nama_menu?: string;
      deskripsi?: string;
      harga?: number;
      status_ketersediaan?: string;
      kategori?: string;
      gambar_url?: string;
    } = {};

    if (typeof body?.nama_menu === "string" && body.nama_menu.trim()) {
      data.nama_menu = body.nama_menu.trim();
    }
    if (typeof body?.deskripsi === "string" && body.deskripsi.trim()) {
      data.deskripsi = body.deskripsi.trim();
    }
    if (body?.harga !== undefined) {
      const parsedHarga = Number(body.harga);
      if (!Number.isFinite(parsedHarga) || parsedHarga <= 0) {
        return NextResponse.json(
          { error: "Harga harus berupa angka lebih dari 0." },
          { status: 400 }
        );
      }
      data.harga = Math.round(parsedHarga);
    }
    if (
      body?.status_ketersediaan === "Tersedia" ||
      body?.status_ketersediaan === "Habis"
    ) {
      data.status_ketersediaan = body.status_ketersediaan;
    }
    if (typeof body?.kategori === "string" && body.kategori.trim()) {
      data.kategori = body.kategori.trim();
    }
    if (typeof body?.gambar_url === "string") {
      data.gambar_url = body.gambar_url.trim() || "/images/menu/default-dish.svg";
    }

    const updated = await prisma.menu.update({
      where: { id_menu },
      data,
    });

    const availabilityChanged =
      data.status_ketersediaan !== undefined &&
      data.status_ketersediaan !== existing.status_ketersediaan;

    const platforms = availabilityChanged
      ? await prisma.platformMitra.findMany({ orderBy: { id_platform: "asc" } })
      : [];

    return NextResponse.json({
      message: availabilityChanged
        ? `Status "${updated.nama_menu}" diubah ke ${updated.status_ketersediaan} & disinkronkan ke ${platforms.map((p) => p.nama_platform).join(", ")}.`
        : `Menu "${updated.nama_menu}" berhasil diperbarui.`,
      menu: updated,
      syncedPlatforms: platforms.map((p) => p.nama_platform),
    });
  } catch (error) {
    console.error("Update menu error:", error);
    return NextResponse.json(
      { error: "Gagal memperbarui data menu." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const staff = await getSessionStaff();
  if (!staff) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await context.params;
    const id_menu = Number(id);
    if (!Number.isInteger(id_menu) || id_menu <= 0) {
      return NextResponse.json({ error: "ID menu tidak valid." }, { status: 400 });
    }

    const refCount = await prisma.detailPesanan.count({ where: { id_menu } });
    if (refCount > 0) {
      return NextResponse.json(
        {
          error:
            "Menu tidak dapat dihapus karena sudah tercatat pada riwayat transaksi. Ubah status menjadi 'Habis' jika tidak dijual.",
        },
        { status: 400 }
      );
    }

    await prisma.menu.delete({ where: { id_menu } });
    return NextResponse.json({ message: "Menu berhasil dihapus." });
  } catch (error) {
    console.error("Delete menu error:", error);
    return NextResponse.json(
      { error: "Gagal menghapus menu." },
      { status: 500 }
    );
  }
}

