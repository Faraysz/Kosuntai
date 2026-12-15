import {
  addDays,
  addMonthsToBulanTahun,
  buildBulananPeriodeKey,
  buildDatePeriodeKey,
  computeJatuhTempo,
  parseLocalDate,
  type StatusBayarType,
  type TipeSewaType,
} from "./utils";

export interface GeneratedPembayaranItem {
  tipePeriode: TipeSewaType;
  periodeKey: string;
  bulan: number;
  tahun: number;
  jumlahUnit: number;
  periodeMulai: Date | null;
  periodeSelesai: Date | null;
  jumlahBayar: number;
  statusBayar: StatusBayarType;
  tanggalBayar: Date | null;
  jatuhTempo: Date;
  keterangan: string | null;
}

export interface GeneratePembayaranParams {
  tipePeriode: TipeSewaType;
  tarifPerUnit: number;
  bulanMulai: number;
  tahunMulai: number;
  tanggalMulai?: string;
  periodeTipe: "1" | "2" | "3" | "4" | "5" | "6" | "12" | "custom";
  customUnit?: number;
  customBulan?: number;
  statusPilihan: "lunas" | "setengah" | "custom";
  customAmount?: number;
  tanggalMasuk: Date;
  tanggalBayar: Date;
  keterangan?: string;
}

export function resolveJumlahUnit(
  tipePeriode: TipeSewaType,
  periodeTipe: GeneratePembayaranParams["periodeTipe"],
  customUnit?: number,
  customBulan?: number
): number {
  if (periodeTipe === "custom") {
    const raw = customUnit ?? customBulan ?? 1;
    const max = tipePeriode === "bulanan" ? 36 : tipePeriode === "mingguan" ? 52 : 90;
    return Math.max(1, Math.min(max, Math.floor(raw)));
  }
  return parseInt(periodeTipe, 10) || 1;
}

function allocatePaymentAcrossUnits(
  totalRecords: number,
  hargaPerRecord: number,
  statusPilihan: "lunas" | "setengah" | "custom",
  customAmount: number | undefined,
  tanggalBayar: Date
): Array<{
  jumlahBayar: number;
  statusBayar: StatusBayarType;
  tanggalBayar: Date | null;
}> {
  const results: Array<{
    jumlahBayar: number;
    statusBayar: StatusBayarType;
    tanggalBayar: Date | null;
  }> = [];

  let remainingCustom =
    statusPilihan === "custom" ? Math.max(0, Math.floor(customAmount ?? 0)) : 0;

  for (let i = 0; i < totalRecords; i++) {
    if (statusPilihan === "lunas") {
      results.push({
        jumlahBayar: hargaPerRecord,
        statusBayar: "lunas",
        tanggalBayar,
      });
    } else if (statusPilihan === "setengah") {
      if (i === 0) {
        results.push({
          jumlahBayar: Math.round(hargaPerRecord / 2),
          statusBayar: "setengah",
          tanggalBayar,
        });
      } else {
        results.push({
          jumlahBayar: 0,
          statusBayar: "belum_bayar",
          tanggalBayar: null,
        });
      }
    } else {
      if (i === totalRecords - 1 && remainingCustom >= hargaPerRecord) {
        results.push({
          jumlahBayar: remainingCustom,
          statusBayar: "lunas",
          tanggalBayar,
        });
        remainingCustom = 0;
      } else if (remainingCustom >= hargaPerRecord) {
        results.push({
          jumlahBayar: hargaPerRecord,
          statusBayar: "lunas",
          tanggalBayar,
        });
        remainingCustom -= hargaPerRecord;
      } else if (remainingCustom > 0) {
        results.push({
          jumlahBayar: remainingCustom,
          statusBayar:
            remainingCustom >= Math.round(hargaPerRecord / 2) ? "setengah" : "dp",
          tanggalBayar,
        });
        remainingCustom = 0;
      } else {
        results.push({
          jumlahBayar: 0,
          statusBayar: "belum_bayar",
          tanggalBayar: null,
        });
      }
    }
  }

  return results;
}

export function generatePembayaranSchedule(
  params: GeneratePembayaranParams
): GeneratedPembayaranItem[] {
  const jumlahUnit = resolveJumlahUnit(
    params.tipePeriode,
    params.periodeTipe,
    params.customUnit,
    params.customBulan
  );
  const baseNote = params.keterangan?.trim() || "";

  if (params.tipePeriode === "bulanan") {
    const allocations = allocatePaymentAcrossUnits(
      jumlahUnit,
      params.tarifPerUnit,
      params.statusPilihan,
      params.customAmount,
      params.tanggalBayar
    );

    return allocations.map((alloc, i) => {
      const { bulan, tahun } = addMonthsToBulanTahun(
        params.bulanMulai,
        params.tahunMulai,
        i
      );
      const jatuhTempo = computeJatuhTempo(bulan, tahun, params.tanggalMasuk);
      let note = baseNote;
      if (jumlahUnit > 1) {
        const batchTag = `Paket ${jumlahUnit} bulan (${i + 1}/${jumlahUnit})`;
        note = baseNote ? `${baseNote} · ${batchTag}` : batchTag;
      }

      return {
        tipePeriode: "bulanan",
        periodeKey: buildBulananPeriodeKey(bulan, tahun),
        bulan,
        tahun,
        jumlahUnit: 1,
        periodeMulai: null,
        periodeSelesai: null,
        jumlahBayar: alloc.jumlahBayar,
        statusBayar: alloc.statusBayar,
        tanggalBayar: alloc.tanggalBayar,
        jatuhTempo,
        keterangan: note || null,
      };
    });
  }

  const startBase = params.tanggalMulai
    ? parseLocalDate(params.tanggalMulai)
    : new Date();

  if (params.tipePeriode === "mingguan") {
    // 1 record per minggu (7 hari) sehingga 2 minggu -> 2 record otomatis
    const allocations = allocatePaymentAcrossUnits(
      jumlahUnit,
      params.tarifPerUnit,
      params.statusPilihan,
      params.customAmount,
      params.tanggalBayar
    );

    return allocations.map((alloc, i) => {
      const mulai = addDays(startBase, i * 7);
      const selesai = addDays(mulai, 7);
      const jatuhTempo = new Date(
        mulai.getFullYear(),
        mulai.getMonth(),
        mulai.getDate(),
        23,
        59,
        59,
        0
      );
      let note = baseNote;
      if (jumlahUnit > 1) {
        const batchTag = `Paket ${jumlahUnit} minggu (${i + 1}/${jumlahUnit})`;
        note = baseNote ? `${baseNote} · ${batchTag}` : batchTag;
      }

      return {
        tipePeriode: "mingguan",
        periodeKey: buildDatePeriodeKey("mingguan", mulai),
        bulan: mulai.getMonth() + 1,
        tahun: mulai.getFullYear(),
        jumlahUnit: 1,
        periodeMulai: mulai,
        periodeSelesai: selesai,
        jumlahBayar: alloc.jumlahBayar,
        statusBayar: alloc.statusBayar,
        tanggalBayar: alloc.tanggalBayar,
        jatuhTempo,
        keterangan: note || null,
      };
    });
  }

  // tipePeriode === "harian": 1 record untuk durasi menginap N hari (Rp 35.000 x N hari)
  const totalTagihan = params.tarifPerUnit * jumlahUnit;
  const [alloc] = allocatePaymentAcrossUnits(
    1,
    totalTagihan,
    params.statusPilihan,
    params.customAmount,
    params.tanggalBayar
  );
  const selesai = addDays(startBase, jumlahUnit);
  const jatuhTempo = new Date(
    startBase.getFullYear(),
    startBase.getMonth(),
    startBase.getDate(),
    23,
    59,
    59,
    0
  );
  const hariTag = `Sewa harian ${jumlahUnit} hari`;
  const note = baseNote ? `${baseNote} · ${hariTag}` : hariTag;

  return [
    {
      tipePeriode: "harian",
      periodeKey: buildDatePeriodeKey("harian", startBase),
      bulan: startBase.getMonth() + 1,
      tahun: startBase.getFullYear(),
      jumlahUnit,
      periodeMulai: startBase,
      periodeSelesai: selesai,
      jumlahBayar: alloc.jumlahBayar,
      statusBayar: alloc.statusBayar,
      tanggalBayar: alloc.tanggalBayar,
      jatuhTempo,
      keterangan: note,
    },
  ];
}
