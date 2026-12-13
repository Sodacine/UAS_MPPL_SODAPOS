export function formatRupiah(value: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value);
}

export function formatDateTime(isoString: string): string {
  const date = new Date(isoString);
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function formatTimeOnly(isoString: string): string {
  const date = new Date(isoString);
  return new Intl.DateTimeFormat("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function formatRelativeMinutes(isoString: string): string {
  const diffMs = Date.now() - new Date(isoString).getTime();
  const mins = Math.max(0, Math.floor(diffMs / 60000));
  if (mins < 1) return "Baru saja";
  if (mins < 60) return `${mins} mnt lalu`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} jam lalu`;
  const days = Math.floor(hours / 24);
  return `${days} hari lalu`;
}

export function getPlatformStyle(namaPlatform: string) {
  const lower = namaPlatform.toLowerCase();
  if (lower.includes("gofood")) {
    return {
      badge: "bg-emerald-100 text-emerald-900 border border-emerald-300",
      soft: "bg-emerald-50 text-emerald-900 border-emerald-200",
      borderTop: "border-t-emerald-400",
      barColor: "#F472B6", // Pastel Pink for harmonious reports
      dot: "bg-emerald-400",
      short: "GF",
    };
  }
  if (lower.includes("grab")) {
    return {
      badge: "bg-teal-100 text-teal-900 border border-teal-300",
      soft: "bg-teal-50 text-teal-900 border-teal-200",
      borderTop: "border-t-teal-400",
      barColor: "#C084FC", // Pastel Lavender
      dot: "bg-teal-400",
      short: "GRB",
    };
  }
  if (lower.includes("shopee")) {
    return {
      badge: "bg-orange-100 text-orange-900 border border-orange-300",
      soft: "bg-orange-50 text-orange-900 border-orange-200",
      borderTop: "border-t-rose-400",
      barColor: "#FB7185", // Pastel Coral / Rose
      dot: "bg-rose-400",
      short: "SPF",
    };
  }
  return {
    badge: "bg-pink-100 text-[#9D174D] border border-pink-300",
    soft: "bg-pink-50 text-[#9D174D] border-pink-200",
    borderTop: "border-t-[#F472B6]",
    barColor: "#FDA4AF",
    dot: "bg-[#F472B6]",
    short: "POS",
  };
}

export function getStatusMeta(status: string) {
  switch (status) {
    case "Menunggu":
      return {
        label: "Pesanan Masuk",
        badge: "bg-amber-50 text-amber-900 border-amber-300",
        headerBg: "bg-amber-300",
        ring: "ring-amber-200",
      };
    case "Sedang Disiapkan":
      return {
        label: "Sedang Dimasak",
        badge: "bg-purple-50 text-purple-900 border-purple-300",
        headerBg: "bg-purple-300",
        ring: "ring-purple-200",
      };
    case "Siap Pick-up":
      return {
        label: "Siap Diambil Ojol",
        badge: "bg-emerald-50 text-emerald-900 border-emerald-300",
        headerBg: "bg-emerald-300",
        ring: "ring-emerald-200",
      };
    case "Selesai":
    default:
      return {
        label: "Selesai",
        badge: "bg-[#FCE7F3] text-[#9D174D] border-[#F9A8D4]",
        headerBg: "bg-[#F472B6]",
        ring: "ring-pink-200",
      };
  }
}
