"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Flame,
  KeyRound,
  LogIn,
  User,
} from "lucide-react";
import { useToast } from "@/components/ToastProvider";

export default function LoginPage() {
  const router = useRouter();
  const { showToast } = useToast();
  const [username, setUsername] = useState("admin");
  const [password, setPassword] = useState("admin123");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Login gagal. Periksa kembali akun Anda.");
        return;
      }

      showToast({
        title: `Selamat Datang, ${data.staff.nama_staff}`,
        message: "Berhasil masuk ke sistem SODAPOS Kitchen Display.",
        variant: "success",
      });

      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("Tidak dapat terhubung ke server. Coba lagi.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#FDF2F5] px-4 py-10 relative overflow-hidden">
      {/* Soft pastel rose & lavender decorative glow */}
      <div className="absolute -top-36 -left-36 h-96 w-96 rounded-full bg-[#F9A8D4]/35 blur-3xl pointer-events-none" />
      <div className="absolute -bottom-36 -right-36 h-96 w-96 rounded-full bg-purple-200/45 blur-3xl pointer-events-none" />

      <div className="w-full max-w-md relative z-10">
        <div className="bg-white rounded-3xl shadow-[0_18px_48px_-12px_rgba(244,114,182,0.28)] border border-[#F9A8D4] overflow-hidden">
          {/* Header Brand */}
          <div className="bg-gradient-to-br from-[#FCE7F3] via-[#FFF7F9] to-[#FCE7F3] px-8 py-7 border-b border-[#FBCFE8]">
            <div className="flex items-center gap-3.5">
              <div className="h-12 w-12 rounded-2xl bg-gradient-to-br from-[#F472B6] to-[#EC4899] flex items-center justify-center shadow-lg shadow-pink-300/50">
                <Flame className="h-7 w-7 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-extrabold tracking-tight text-[#331824]">
                  SODA<span className="text-[#EC4899]">POS</span>
                </h1>
                <p className="text-xs text-[#6B7280] font-semibold">
                  Cloud Kitchen Point of Sales &amp; Kitchen Display
                </p>
              </div>
            </div>

            <div className="mt-5 flex flex-wrap gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-900 text-[11px] font-bold border border-emerald-300">
                GoFood
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-teal-100 text-teal-900 text-[11px] font-bold border border-teal-300">
                GrabFood
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-orange-100 text-orange-900 text-[11px] font-bold border border-orange-300">
                ShopeeFood
              </span>
            </div>
          </div>

          {/* Login Form */}
          <form onSubmit={handleSubmit} className="p-8 space-y-5">
            <div>
              <h2 className="text-lg font-extrabold text-[#331824]">
                Masuk Staf Dapur &amp; Kasir
              </h2>
              <p className="text-xs text-[#6B7280] mt-1">
                Silakan login menggunakan akun staf yang terdaftar.
              </p>
            </div>

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2.5 p-3.5 rounded-xl bg-rose-50 border border-rose-300 text-rose-900 text-sm"
              >
                <AlertCircle className="h-5 w-5 text-rose-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold">Autentikasi Gagal</p>
                  <p className="text-xs text-rose-800 mt-0.5">{error}</p>
                </div>
              </div>
            )}

            <div className="space-y-4">
              <div>
                <label
                  htmlFor="username"
                  className="block text-xs font-bold uppercase tracking-wider text-[#9D174D] mb-1.5"
                >
                  Username Staf
                </label>
                <div className="relative">
                  <User className="h-4 w-4 text-[#EC4899] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="username"
                    type="text"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="Masukkan username"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#FBCFE8] bg-[#FFF7F9] text-[#331824] text-sm font-semibold focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#F472B6] focus:border-[#EC4899] transition"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="password"
                  className="block text-xs font-bold uppercase tracking-wider text-[#9D174D] mb-1.5"
                >
                  Password
                </label>
                <div className="relative">
                  <KeyRound className="h-4 w-4 text-[#EC4899] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="password"
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Masukkan password"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#FBCFE8] bg-[#FFF7F9] text-[#331824] text-sm font-semibold focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#F472B6] focus:border-[#EC4899] transition"
                  />
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-[#F472B6] hover:bg-[#EC4899] text-[#500724] hover:text-white font-extrabold text-sm shadow-lg shadow-pink-300/40 transition cursor-pointer disabled:opacity-60"
            >
              <LogIn className="h-4 w-4" />
              {loading ? "Memverifikasi..." : "Masuk ke Dashboard"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
