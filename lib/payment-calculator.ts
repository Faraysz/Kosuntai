import { addMonthsToBulanTahun, computeJatuhTempo, type StatusBayarType } from "./utils";

export interface GeneratedPembayaranItem {
  bulan: number;
  tahun: number;
  jumlahBayar: number;
  statusBayar: StatusBayarType;
  tanggalBayar: Date | null;
  jatuhTempo: Date;
  keterangan: string | null;
}

export interface GeneratePembayaranParams {
  tarifBulanan: number;
  bulanMulai: number;
  tahunMulai: number;
  periodeTipe: "1" | "2" | "3" | "6" | "12" | "custom";
  customBulan?: number;
  statusPilihan: "lunas" | "setengah" | "custom";
  customAmount?: number;
  tanggalMasuk: Date;
  tanggalBayar: Date;
  keterangan?: string;
}

export function resolveJumlahBulan(
  periodeTipe: GeneratePembayaranParams["periodeTipe"],
  customBulan?: number
): number {
  if (periodeTipe === "custom") {
    return Math.max(1, Math.min(36, Math.floor(customBulan || 1)));
  }
  return parseInt(periodeTipe, 10) || 1;
}

export function generatePembayaranSchedule(
  params: GeneratePembayaranParams
): GeneratedPembayaranItem[] {
  const jumlahBulan = resolveJumlahBulan(params.periodeTipe, params.customBulan);
  const items: GeneratedPembayaranItem[] = [];
  const baseNote = params.keterangan?.trim() || "";

  let remainingCustom =
    params.statusPilihan === "custom" ? Math.max(0, Math.floor(params.customAmount ?? 0)) : 0;

  for (let i = 0; i < jumlahBulan; i++) {
    const { bulan, tahun } = addMonthsToBulanTahun(params.bulanMulai, params.tahunMulai, i);
    const jatuhTempo = computeJatuhTempo(bulan, tahun, params.tanggalMasuk);

    let jumlahBayar = 0;
    let statusBayar: StatusBayarType = "belum_bayar";
    let tanggalBayar: Date | null = null;

    if (params.statusPilihan === "lunas") {
      jumlahBayar = params.tarifBulanan;
      statusBayar = "lunas";
      tanggalBayar = params.tanggalBayar;
    } else if (params.statusPilihan === "setengah") {
      if (i === 0) {
        jumlahBayar = Math.round(params.tarifBulanan / 2);
        statusBayar = "setengah";
        tanggalBayar = params.tanggalBayar;
      } else {
        jumlahBayar = 0;
        statusBayar = "belum_bayar";
        tanggalBayar = null;
      }
    } else {
      // statusPilihan === "custom"
      if (i === jumlahBulan - 1 && remainingCustom >= params.tarifBulanan) {
        jumlahBayar = remainingCustom;
        statusBayar = "lunas";
        tanggalBayar = params.tanggalBayar;
        remainingCustom = 0;
      } else if (remainingCustom >= params.tarifBulanan) {
        jumlahBayar = params.tarifBulanan;
        statusBayar = "lunas";
        tanggalBayar = params.tanggalBayar;
        remainingCustom -= params.tarifBulanan;
      } else if (remainingCustom > 0) {
        jumlahBayar = remainingCustom;
        statusBayar =
          remainingCustom >= Math.round(params.tarifBulanan / 2) ? "setengah" : "dp";
        tanggalBayar = params.tanggalBayar;
        remainingCustom = 0;
      } else {
        jumlahBayar = 0;
        statusBayar = "belum_bayar";
        tanggalBayar = null;
      }
    }

    let note = baseNote;
    if (jumlahBulan > 1) {
      const batchTag = `Paket ${jumlahBulan} bulan (${i + 1}/${jumlahBulan})`;
      note = baseNote ? `${baseNote} · ${batchTag}` : batchTag;
    }

    items.push({
      bulan,
      tahun,
      jumlahBayar,
      statusBayar,
      tanggalBayar,
      jatuhTempo,
      keterangan: note || null,
    });
  }

  return items;
}
