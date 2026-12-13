export interface StaffProfile {
  id_staff: number;
  username: string;
  nama_staff: string;
}

export interface PlatformMitra {
  id_platform: number;
  nama_platform: string;
  fee_komisi: number;
}

export type MenuAvailability = "Tersedia" | "Habis";

export interface MenuItem {
  id_menu: number;
  nama_menu: string;
  deskripsi: string;
  harga: number;
  status_ketersediaan: MenuAvailability;
  kategori: string;
  gambar_url: string | null;
}

export type OrderStatus =
  | "Menunggu"
  | "Sedang Disiapkan"
  | "Siap Pick-up"
  | "Selesai";

export interface OrderDetail {
  id_detail: number;
  id_pesanan: string;
  id_menu: number;
  qty: number;
  subtotal: number;
  catatan_khusus: string | null;
  menu: MenuItem;
}

export interface OrderRecord {
  id_pesanan: string;
  id_staff: number | null;
  id_platform: number;
  waktu_pesanan: string;
  status_pesanan: OrderStatus;
  total_pembayaran: number;
  platform: PlatformMitra;
  staff: StaffProfile | null;
  detail_pesanan: OrderDetail[];
}

export interface ReportSummary {
  totalPendapatanKotor: number;
  totalPotonganKomisi: number;
  pendapatanBersih: number;
  totalTransaksi: number;
}

export interface PlatformReportItem {
  id_platform: number;
  nama_platform: string;
  fee_komisi: number;
  jumlahPesanan: number;
  pendapatanKotor: number;
  potonganKomisi: number;
  pendapatanBersih: number;
}

export interface ReportTransaction extends OrderRecord {
  komisi_nominal: number;
  pendapatan_bersih: number;
}

export interface ReportResponse {
  filter: {
    range: string;
    startDate: string;
    endDate: string;
  };
  summary: ReportSummary;
  platformComparison: PlatformReportItem[];
  transactions: ReportTransaction[];
}

