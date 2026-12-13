import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { SESSION_COOKIE_NAME, signStaffToken } from "@/lib/auth";
import { ensureSeeded } from "@/lib/ensure-seed";

export async function POST(request: Request) {
  try {
    await ensureSeeded();

    const body = await request.json().catch(() => null);
    const username =
      typeof body?.username === "string" ? body.username.trim() : "";
    const password = typeof body?.password === "string" ? body.password : "";

    if (!username || !password) {
      return NextResponse.json(
        { error: "Username dan password wajib diisi." },
        { status: 400 }
      );
    }

    const staff = await prisma.staff.findUnique({
      where: { username },
    });

    if (!staff) {
      return NextResponse.json(
        { error: "Username atau password tidak valid." },
        { status: 401 }
      );
    }

    const passwordValid = await bcrypt.compare(password, staff.password);
    if (!passwordValid) {
      return NextResponse.json(
        { error: "Username atau password tidak valid." },
        { status: 401 }
      );
    }

    const sessionPayload = {
      id_staff: staff.id_staff,
      username: staff.username,
      nama_staff: staff.nama_staff,
    };

    const token = await signStaffToken(sessionPayload);
    const response = NextResponse.json({
      message: "Login berhasil",
      staff: sessionPayload,
    });

    const isHttps =
      request.headers.get("x-forwarded-proto") === "https" ||
      new URL(request.url).protocol === "https:";

    response.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: isHttps,
      path: "/",
      maxAge: 60 * 60 * 24, // 24 jam
    });

    return response;
  } catch (error) {
    console.error("Login error:", error);
    return NextResponse.json(
      { error: "Terjadi kesalahan server saat login." },
      { status: 500 }
    );
  }
}

