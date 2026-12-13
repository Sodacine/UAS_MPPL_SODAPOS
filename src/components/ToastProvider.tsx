"use client";

import React, { createContext, useCallback, useContext, useState } from "react";
import { AlertCircle, BellRing, CheckCircle2, Info, X } from "lucide-react";

export type ToastVariant = "success" | "error" | "info" | "order";

export interface ToastItem {
  id: string;
  title: string;
  message: string;
  variant: ToastVariant;
  details?: string[];
}

interface ToastContextValue {
  showToast: (toast: Omit<ToastItem, "id">) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error("useToast must be used within ToastProvider");
  }
  return ctx;
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (toast: Omit<ToastItem, "id">) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-3), { ...toast, id }]);
      const duration = toast.variant === "order" ? 6500 : 4500;
      setTimeout(() => {
        dismiss(id);
      }, duration);
    },
    [dismiss]
  );

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div
        aria-live="polite"
        className="fixed bottom-4 right-4 z-50 flex flex-col gap-2.5 w-full max-w-sm px-4 sm:px-0 pointer-events-none print:hidden"
      >
        {toasts.map((toast) => {
          const styles = {
            success:
              "bg-white text-[#331824] border-emerald-400 ring-emerald-200",
            error: "bg-rose-950 text-white border-rose-400 ring-rose-500/30",
            info: "bg-white text-[#331824] border-purple-400 ring-purple-200",
            order:
              "bg-[#500724] text-white border-[#F472B6] ring-[#F9A8D4]/40",
          }[toast.variant];

          const Icon = {
            success: CheckCircle2,
            error: AlertCircle,
            info: Info,
            order: BellRing,
          }[toast.variant];

          const iconColor = {
            success: "text-emerald-600",
            error: "text-rose-300",
            info: "text-purple-600",
            order: "text-[#F9A8D4] animate-bounce",
          }[toast.variant];

          const subTextColor =
            toast.variant === "order" || toast.variant === "error"
              ? "text-pink-100"
              : "text-[#6B7280]";

          return (
            <div
              key={toast.id}
              className={`pointer-events-auto rounded-2xl border-l-4 p-4 shadow-[0_10px_30px_-5px_rgba(244,114,182,0.3)] ring-1 transition-all ${styles}`}
            >
              <div className="flex items-start gap-3">
                <Icon className={`h-5 w-5 shrink-0 mt-0.5 ${iconColor}`} />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold leading-tight">
                    {toast.title}
                  </p>
                  <p className={`text-xs mt-1 leading-relaxed ${subTextColor}`}>
                    {toast.message}
                  </p>
                  {toast.details && toast.details.length > 0 && (
                    <ul className="mt-2 space-y-0.5 border-t border-pink-300/30 pt-1.5 text-xs text-[#FBCFE8]">
                      {toast.details.map((line, idx) => (
                        <li key={idx} className="truncate">
                          • {line}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
                <button
                  onClick={() => dismiss(toast.id)}
                  className="opacity-70 hover:opacity-100 p-0.5 rounded cursor-pointer"
                  aria-label="Tutup notifikasi"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}
