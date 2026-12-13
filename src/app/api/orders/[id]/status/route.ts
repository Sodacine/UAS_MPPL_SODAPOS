import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionStaff } from "@/lib/auth";

const ALLOWED_TRANSITIONS: Record<string, string> = {
  Menunggu: "Sedang Disiapkan",
  "Sedang Disiapkan": "Siap Pick-up",
  "Siap Pick-up": "Selesai",
};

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
    const id_pesanan = decodeURIComponent(id);

    const existing = await prisma.pesanan.findUnique({
      where: { id_pesanan },
      include: { platform: true },
    });

    if (!existing) {
      return NextResponse.json(
        { error: `Pesanan ${id_pesanan} tidak ditemukan.` },
        { status: 404 }
      );
    }

    const body = await request.json().catch(() => null);
    const nextStatus =
      typeof body?.status_pesanan === "string" ? body.status_pesanan : "";
    const verifyCode =
      typeof body?.verifyCode === "string" ? body.verifyCode.trim() : "";

    const expectedNext = ALLOWED_TRANSITIONS[existing.status_pesanan];
    if (!expectedNext || nextStatus !== expectedNext) {
      return NextResponse.json(
        {
          error: `Perubahan status dari "${existing.status_pesanan}" ke "${nextStatus}" tidak diizinkan.`,
        },
        { status: 400 }
      );
    }

    if (
      nextStatus === "Selesai" &&
      verifyCode &&
      verifyCode.toUpperCase() !== existing.id_pesanan.toUpperCase()
    ) {
      return NextResponse.json(
        {
          error: `Kode verifikasi Ojol "${verifyCode}" tidak cocok dengan nomor pesanan "${existing.id_pesanan}".`,
        },
        { status: 400 }
      );
    }

    const updatedOrder = await prisma.pesanan.update({
      where: { id_pesanan },
      data: {
        status_pesanan: nextStatus,
        id_staff: existing.id_staff ?? staff.id_staff,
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

    let notificationMessage = `Status pesanan ${id_pesanan} diperbarui ke ${nextStatus}.`;
    if (nextStatus === "Sedang Disiapkan") {
      notificationMessage = `Pesanan ${id_pesanan} diterima oleh ${staff.nama_staff} & konfirmasi terkirim ke API ${existing.platform.nama_platform}.`;
    } else if (nextStatus === "Siap Pick-up") {
      notificationMessage = `Pesanan ${id_pesanan} siap! Notifikasi penjemputan telah dikirim ke driver Ojol & pelanggan ${existing.platform.nama_platform}.`;
    } else if (nextStatus === "Selesai") {
      notificationMessage = `Serah terima ${id_pesanan} berhasil diverifikasi. Pesanan selesai & tercatat di laporan.`;
    }

    return NextResponse.json({
      message: notificationMessage,
      order: updatedOrder,
    });
  } catch (error) {
    console.error("Update order status error:", error);
    return NextResponse.json(
      { error: "Gagal mengubah status pesanan." },
      { status: 500 }
    );
  }
}

