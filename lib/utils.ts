import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const NAMA_BULAN = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
] as const;

export const NAMA_BULAN_SINGKAT = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Mei",
  "Jun",
  "Jul",
  "Agu",
  "Sep",
  "Okt",
  "Nov",
  "Des",
] as const;

export type TipeSewaType = "bulanan" | "mingguan" | "harian";

export const TIPE_SEWA_META: Record<
  TipeSewaType,
  {
    label: string;
    unitLabel: string;
    shortUnit: string;
    defaultTarif: number;
  }
> = {
  bulanan: {
    label: "Bulanan",
    unitLabel: "bulan",
    shortUnit: "bln",
    defaultTarif: 1000000,
  },
  mingguan: {
    label: "Mingguan",
    unitLabel: "minggu",
    shortUnit: "mgg",
    defaultTarif: 150000,
  },
  harian: {
    label: "Harian",
    unitLabel: "hari",
    shortUnit: "hr",
    defaultTarif: 35000,
  },
};

export function getTipeSewaMeta(tipe?: string | null) {
  if (tipe === "mingguan") return TIPE_SEWA_META.mingguan;
  if (tipe === "harian") return TIPE_SEWA_META.harian;
  return TIPE_SEWA_META.bulanan;
}

export function getNamaBulan(bulan: number): string {
  return NAMA_BULAN[bulan - 1] ?? `Bulan ${bulan}`;
}

export function getNamaBulanSingkat(bulan: number): string {
  return NAMA_BULAN_SINGKAT[bulan - 1] ?? `B${bulan}`;
}

export function formatBulanTahun(bulan: number, tahun: number): string {
  return `${getNamaBulan(bulan)} ${tahun}`;
}

export function formatRupiah(amount: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatDate(date: Date | string | null | undefined): string {
  if (!date) return "—";
  const d = typeof date === "string" ? new Date(date) : date;
  if (Number.isNaN(d.getTime())) return "—";
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(d);
}

export function formatDateInput(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  if (Number.isNaN(d.getTime())) return "";
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function parseLocalDate(dateStr: string): Date {
  const [y, m, d] = dateStr.split("-").map(Number);
  if (y && m && d) {
    return new Date(y, m - 1, d, 0, 0, 0, 0);
  }
  return new Date(dateStr);
}

export function addDays(date: Date, days: number): Date {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
}

export function addMonthsToBulanTahun(
  startBulan: number,
  startTahun: number,
  offset: number
): { bulan: number; tahun: number } {
  const totalMonths = startTahun * 12 + (startBulan - 1) + offset;
  const tahun = Math.floor(totalMonths / 12);
  const bulan = (totalMonths % 12) + 1;
  return { bulan, tahun };
}

export function buildBulananPeriodeKey(bulan: number, tahun: number): string {
  return `bulanan:${tahun}-${String(bulan).padStart(2, "0")}`;
}

export function buildDatePeriodeKey(
  tipe: "mingguan" | "harian",
  startDate: Date
): string {
  return `${tipe}:${formatDateInput(startDate)}`;
}

export function formatPembayaranPeriode(item: {
  tipePeriode?: string | null;
  bulan: number;
  tahun: number;
  jumlahUnit?: number | null;
  periodeMulai?: Date | string | null;
  periodeSelesai?: Date | string | null;
}): string {
  const tipe = item.tipePeriode || "bulanan";
  if (tipe === "bulanan") {
    return formatBulanTahun(item.bulan, item.tahun);
  }

  const unit = item.jumlahUnit || 1;
  const start = item.periodeMulai ? formatDate(item.periodeMulai) : null;
  const end = item.periodeSelesai ? formatDate(item.periodeSelesai) : null;
  const shortUnit = tipe === "mingguan" ? "mgg" : "hr";

  if (start && end) {
    return `${start} – ${end} (${unit} ${shortUnit})`;
  }
  if (start) {
    return `${start} (${unit} ${shortUnit})`;
  }
  return `${formatBulanTahun(item.bulan, item.tahun)} (${unit} ${shortUnit})`;
}

/**
 * Menghitung tanggal jatuh tempo untuk bulan & tahun tertentu
 * berdasarkan tanggal masuk penghuni (clamp ke hari terakhir bulan jika perlu).
 */
export function computeJatuhTempo(
  bulan: number,
  tahun: number,
  tanggalMasuk: Date
): Date {
  const anchorDay = tanggalMasuk.getDate();
  const lastDayOfMonth = new Date(tahun, bulan, 0).getDate();
  const day = Math.min(anchorDay, lastDayOfMonth);
  return new Date(tahun, bulan - 1, day, 23, 59, 59, 0);
}

export function daysUntil(targetDate: Date, fromDate = new Date()): number {
  const startOfFrom = new Date(
    fromDate.getFullYear(),
    fromDate.getMonth(),
    fromDate.getDate()
  );
  const startOfTarget = new Date(
    targetDate.getFullYear(),
    targetDate.getMonth(),
    targetDate.getDate()
  );
  const diffMs = startOfTarget.getTime() - startOfFrom.getTime();
  return Math.round(diffMs / (1000 * 60 * 60 * 24));
}

export type StatusBayarType = "lunas" | "setengah" | "dp" | "belum_bayar";

export function getStatusBayarMeta(status: string): {
  label: string;
  tone: "success" | "warning" | "danger";
} {
  switch (status) {
    case "lunas":
      return { label: "Lunas", tone: "success" };
    case "setengah":
      return { label: "Setengah", tone: "warning" };
    case "dp":
      return { label: "DP / Sebagian", tone: "warning" };
    case "belum_bayar":
    default:
      return { label: "Belum Bayar", tone: "danger" };
  }
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 0 || !parts[0]) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}
