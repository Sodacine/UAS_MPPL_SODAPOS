"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BarChart3,
  ChefHat,
  Clock,
  Flame,
  LogOut,
  Menu as MenuIcon,
  UserCheck,
  UtensilsCrossed,
  X,
} from "lucide-react";
import type { StaffProfile } from "@/types/sodapos";
import { useToast } from "./ToastProvider";

interface AppShellProps {
  staff: StaffProfile;
  title: string;
  subtitle?: string;
  headerRight?: React.ReactNode;
  children: React.ReactNode;
}

const NAV_ITEMS = [
  {
    href: "/dashboard",
    label: "Antrean KDS",
    desc: "Dapur & Pick-up",
    icon: ChefHat,
  },
  {
    href: "/menu",
    label: "Manajemen Menu",
    desc: "Ketersediaan & Foto",
    icon: UtensilsCrossed,
  },
  {
    href: "/laporan",
    label: "Laporan Penjualan",
    desc: "Rekap & Export",
    icon: BarChart3,
  },
];

export function AppShell({
  staff,
  title,
  subtitle,
  headerRight,
  children,
}: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { showToast } = useToast();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [clockText, setClockText] = useState("");

  useEffect(() => {
    const updateClock = () => {
      setClockText(
        new Intl.DateTimeFormat("id-ID", {
          weekday: "short",
          day: "2-digit",
          month: "short",
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        }).format(new Date())
      );
    };
    updateClock();
    const timer = setInterval(updateClock, 1000);
    return () => clearInterval(timer);
  }, []);

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      showToast({
        title: "Logout Berhasil",
        message: "Sesi staf telah diakhiri.",
        variant: "info",
      });
      router.push("/login");
      router.refresh();
    } catch {
      showToast({
        title: "Gagal Logout",
        message: "Terjadi kesalahan saat logout.",
        variant: "error",
      });
    } finally {
      setLoggingOut(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[#FFF7F9] text-[#331824]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-68 lg:flex-col lg:fixed lg:inset-y-0 bg-white text-[#331824] border-r border-[#FBCFE8] shadow-[4px_0_24px_-8px_rgba(244,114,182,0.12)] print:hidden">
        <div className="px-6 py-5 border-b border-[#FBCFE8] flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-[#F472B6] to-[#EC4899] flex items-center justify-center shadow-md shadow-pink-300/50">
            <Flame className="h-6 w-6 text-white" />
          </div>
          <div>
            <span className="text-xl font-extrabold tracking-tight text-[#331824]">
              SODA<span className="text-[#EC4899]">POS</span>
            </span>
            <p className="text-[11px] font-semibold text-[#9D174D]/80 uppercase tracking-wider">
              Soda Cloud Kitchen
            </p>
          </div>
        </div>

        <nav className="flex-1 px-3 py-5 space-y-1.5 overflow-y-auto">
          <p className="px-3 mb-2 text-[11px] font-bold uppercase tracking-wider text-[#9D174D]/60">
            Operasional Dapur
          </p>
          {NAV_ITEMS.map((item) => {
            const active =
              pathname === item.href || pathname.startsWith(`${item.href}/`);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 px-3.5 py-3 rounded-xl transition-all ${active
                  ? "bg-[#FCE7F3] text-[#9D174D] border border-[#F9A8D4] shadow-xs"
                  : "text-[#331824] hover:bg-[#FDF2F5] hover:text-[#9D174D] border border-transparent"
                  }`}
              >
                <Icon
                  className={`h-5 w-5 shrink-0 ${active ? "text-[#9D174D]" : "text-[#EC4899]"
                    }`}
                />
                <div className="min-w-0">
                  <p className="text-sm font-bold leading-tight">
                    {item.label}
                  </p>
                  <p
                    className={`text-xs truncate ${active ? "text-[#9D174D]/80" : "text-[#6B7280]"
                      }`}
                  >
                    {item.desc}
                  </p>
                </div>
              </Link>
            );
          })}

          <div className="mt-6 mx-1 rounded-2xl bg-[#FFF7F9] border border-[#FBCFE8] p-3.5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#9D174D] mb-2.5">
              Koneksi Platform Mitra
            </p>
            <div className="space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-[#331824] font-medium">
                  <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                  GoFood API
                </span>
                <span className="text-emerald-700 font-bold">Aktif</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-[#331824] font-medium">
                  <span className="h-2 w-2 rounded-full bg-teal-400 animate-pulse" />
                  GrabFood API
                </span>
                <span className="text-teal-700 font-bold">Aktif</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-[#331824] font-medium">
                  <span className="h-2 w-2 rounded-full bg-[#F472B6] animate-pulse" />
                  ShopeeFood API
                </span>
                <span className="text-[#9D174D] font-bold">Aktif</span>
              </div>
            </div>
          </div>
        </nav>

        <div className="p-4 border-t border-[#FBCFE8] space-y-3 bg-[#FFF7F9]/50">
          <div className="flex items-center gap-3 px-1">
            <div className="h-9 w-9 rounded-full bg-[#FCE7F3] border border-[#F9A8D4] flex items-center justify-center text-[#9D174D] font-bold">
              <UserCheck className="h-4 w-4" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-[#331824] truncate">
                {staff.nama_staff}
              </p>
              <p className="text-xs text-[#6B7280] truncate">
                @{staff.username} • Staf Aktif
              </p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            disabled={loggingOut}
            className="w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-[#FCE7F3] hover:bg-rose-500 text-[#9D174D] hover:text-white border border-[#F9A8D4] text-sm font-bold transition-colors cursor-pointer disabled:opacity-60"
          >
            <LogOut className="h-4 w-4" />
            {loggingOut ? "Keluar..." : "Keluar (Logout)"}
          </button>
        </div>
      </aside>

      {/* Mobile Top Navbar */}
      <div className="lg:hidden bg-white text-[#331824] px-4 py-3 flex items-center justify-between sticky top-0 z-30 border-b border-[#FBCFE8] print:hidden">
        <div className="flex items-center gap-2.5">
          <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-[#F472B6] to-[#EC4899] flex items-center justify-center">
            <Flame className="h-5 w-5 text-white" />
          </div>
          <div>
            <span className="text-base font-extrabold tracking-tight text-[#331824]">
              SODA<span className="text-[#EC4899]">POS</span>
            </span>
            <p className="text-[10px] text-[#6B7280] leading-none">
              {staff.nama_staff}
            </p>
          </div>
        </div>
        <button
          onClick={() => setMobileOpen(!mobileOpen)}
          className="p-2 rounded-lg bg-[#FCE7F3] text-[#9D174D] border border-[#F9A8D4]"
          aria-label="Toggle Navigasi"
        >
          {mobileOpen ? (
            <X className="h-5 w-5" />
          ) : (
            <MenuIcon className="h-5 w-5" />
          )}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-40 flex print:hidden">
          <div
            className="fixed inset-0 bg-[#500724]/30 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative w-72 max-w-full bg-white text-[#331824] border-r border-[#FBCFE8] flex flex-col h-full p-4 z-50">
            <div className="flex items-center justify-between pb-4 border-b border-[#FBCFE8]">
              <span className="text-lg font-extrabold text-[#331824]">
                SODA<span className="text-[#EC4899]">POS</span>
              </span>
              <button
                onClick={() => setMobileOpen(false)}
                className="p-1.5 rounded-lg bg-[#FCE7F3] text-[#9D174D]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 py-4 space-y-1.5">
              {NAV_ITEMS.map((item) => {
                const active = pathname === item.href;
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={`flex items-center gap-3 px-3.5 py-3 rounded-xl ${active
                      ? "bg-[#FCE7F3] text-[#9D174D] border border-[#F9A8D4]"
                      : "text-[#331824] hover:bg-[#FDF2F5]"
                      }`}
                  >
                    <Icon className="h-5 w-5 text-[#EC4899]" />
                    <span className="text-sm font-bold">{item.label}</span>
                  </Link>
                );
              })}
            </nav>
            <div className="pt-4 border-t border-[#FBCFE8] space-y-3">
              <div className="px-2">
                <p className="text-sm font-bold text-[#331824]">
                  {staff.nama_staff}
                </p>
                <p className="text-xs text-[#6B7280]">@{staff.username}</p>
              </div>
              <button
                onClick={handleLogout}
                className="w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-rose-500 text-white text-sm font-bold"
              >
                <LogOut className="h-4 w-4" />
                Keluar (Logout)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 lg:pl-68 flex flex-col min-w-0">
        <header className="bg-white border-b border-[#FBCFE8] px-4 sm:px-6 lg:px-8 py-4 sticky top-14 lg:top-0 z-20 print:hidden">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h1 className="text-xl sm:text-2xl font-extrabold text-[#331824] tracking-tight">
                {title}
              </h1>
              {subtitle && (
                <p className="text-xs sm:text-sm text-[#6B7280] mt-0.5">
                  {subtitle}
                </p>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-3">
              {clockText && (
                <div className="hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FDF2F5] border border-[#FBCFE8] text-xs font-mono font-bold text-[#9D174D]">
                  <Clock className="h-3.5 w-3.5 text-[#EC4899]" />
                  {clockText}
                </div>
              )}
              {headerRight}
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 print:p-0">{children}</main>
      </div>
    </div>
  );
}
