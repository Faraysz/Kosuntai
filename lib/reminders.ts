import prisma from "@/lib/db";
import {
  TIPE_SEWA_META,
  computeJatuhTempo,
  daysUntil,
  formatBulanTahun,
  formatPembayaranPeriode,
  type TipeSewaType,
} from "@/lib/utils";

export interface ReminderEntry {
  id: string;
  paymentId: string | null;
  penghuniId: string;
  nama: string;
  noKamar: string;
  noHp: string;
  periodeLabel: string;
  bulan: number;
  tahun: number;
  jatuhTempo: Date;
  sisaHari: number;
  statusBayar: string;
  totalTagihan: number;
  sudahDibayar: number;
  sisaTagihan: number;
  hasRecord: boolean;
}

export function getRecordExpectedTotal(
  tarifPenghuni: number,
  tipeSewaPenghuni: string,
  pay: { tipePeriode: string; jumlahUnit: number }
) {
  const tipe =
    pay.tipePeriode === "mingguan" || pay.tipePeriode === "harian"
      ? (pay.tipePeriode as TipeSewaType)
      : "bulanan";
  const rate =
    tipe === tipeSewaPenghuni ? tarifPenghuni : TIPE_SEWA_META[tipe].defaultTarif;
  return rate * (pay.jumlahUnit || 1);
}

export async function getUserDashboardAndReminders(userId: string) {
  const now = new Date();
  const currentMonth = now.getMonth() + 1;
  const currentYear = now.getFullYear();

  const activePenghuni = await prisma.penghuni.findMany({
    where: {
      userId,
      status: "aktif",
    },
    include: {
      pembayaran: {
        orderBy: [{ tahun: "desc" }, { bulan: "desc" }, { createdAt: "desc" }],
      },
    },
    orderBy: { noKamar: "asc" },
  });

  const reminders: ReminderEntry[] = [];
  const residentRows = activePenghuni.map((p) => {
    const isBulanan = p.tipeSewa === "bulanan";
    const currentPaymentsThisMonth = p.pembayaran.filter(
      (pay) => pay.bulan === currentMonth && pay.tahun === currentYear
    );

    const primaryPayment = isBulanan
      ? currentPaymentsThisMonth.find((pay) => pay.tipePeriode === "bulanan")
      : currentPaymentsThisMonth[0] ?? p.pembayaran[0];

    const statusBulanIni = primaryPayment?.statusBayar ?? "belum_bayar";
    const terbayarBulanIni = isBulanan
      ? currentPaymentsThisMonth.reduce((sum, pay) => sum + pay.jumlahBayar, 0)
      : currentPaymentsThisMonth.length > 0
      ? currentPaymentsThisMonth.reduce((sum, pay) => sum + pay.jumlahBayar, 0)
      : primaryPayment?.jumlahBayar ?? 0;

    const jatuhTempoBulanIni = isBulanan
      ? primaryPayment?.jatuhTempo ??
        computeJatuhTempo(currentMonth, currentYear, p.tanggalMasuk)
      : primaryPayment?.periodeSelesai ??
        primaryPayment?.jatuhTempo ??
        p.tanggalMasuk;

    const expectedThisPeriod = isBulanan
      ? p.tarifBulanan
      : primaryPayment
      ? getRecordExpectedTotal(p.tarifBulanan, p.tipeSewa, primaryPayment)
      : p.tarifBulanan;

    const periodeLabel = primaryPayment
      ? formatPembayaranPeriode(primaryPayment)
      : formatBulanTahun(currentMonth, currentYear);

    const sisaTagihan = Math.max(0, expectedThisPeriod - terbayarBulanIni);

    return {
      id: p.id,
      nama: p.nama,
      noKamar: p.noKamar,
      noHp: p.noHp,
      tipeSewa: p.tipeSewa,
      tarifBulanan: p.tarifBulanan,
      tanggalMasuk: p.tanggalMasuk,
      pembayaran: p.pembayaran,
      currentPayment: primaryPayment,
      statusBulanIni,
      terbayarBulanIni,
      expectedThisPeriod,
      sisaTagihan,
      periodeLabel,
      jatuhTempoBulanIni,
    };
  });

  let totalLunasCount = 0;
  let totalPemasukanBulanIni = 0;
  let totalTunggakanNominal = 0;
  let totalTunggakanCount = 0;

  for (const row of residentRows) {
    if (row.statusBulanIni === "lunas") {
      totalLunasCount += 1;
    } else {
      totalTunggakanNominal += row.sisaTagihan;
      totalTunggakanCount += 1;
    }

    const paidThisMonth = row.pembayaran
      .filter((pay) => pay.bulan === currentMonth && pay.tahun === currentYear)
      .reduce((sum, pay) => sum + pay.jumlahBayar, 0);
    totalPemasukanBulanIni += paidThisMonth;

    if (row.tipeSewa === "bulanan" && row.statusBulanIni !== "lunas") {
      const sisaHari = daysUntil(row.jatuhTempoBulanIni, now);
      if (sisaHari <= 7) {
        reminders.push({
          id: `${row.id}-${currentMonth}-${currentYear}`,
          paymentId: row.currentPayment?.id ?? null,
          penghuniId: row.id,
          nama: row.nama,
          noKamar: row.noKamar,
          noHp: row.noHp,
          periodeLabel: formatBulanTahun(currentMonth, currentYear),
          bulan: currentMonth,
          tahun: currentYear,
          jatuhTempo: row.jatuhTempoBulanIni,
          sisaHari,
          statusBayar: row.statusBulanIni,
          totalTagihan: row.tarifBulanan,
          sudahDibayar: row.terbayarBulanIni,
          sisaTagihan: Math.max(0, row.tarifBulanan - row.terbayarBulanIni),
          hasRecord: Boolean(row.currentPayment),
        });
      }
    }

    for (const pay of row.pembayaran) {
      if (pay.statusBayar === "lunas") continue;
      if (
        row.tipeSewa === "bulanan" &&
        pay.tipePeriode === "bulanan" &&
        pay.bulan === currentMonth &&
        pay.tahun === currentYear
      ) {
        continue;
      }
      const sisaHari = daysUntil(pay.jatuhTempo, now);
      if (sisaHari <= 7) {
        const expected = getRecordExpectedTotal(
          row.tarifBulanan,
          row.tipeSewa,
          pay
        );
        reminders.push({
          id: pay.id,
          paymentId: pay.id,
          penghuniId: row.id,
          nama: row.nama,
          noKamar: row.noKamar,
          noHp: row.noHp,
          periodeLabel: formatPembayaranPeriode(pay),
          bulan: pay.bulan,
          tahun: pay.tahun,
          jatuhTempo: pay.jatuhTempo,
          sisaHari,
          statusBayar: pay.statusBayar,
          totalTagihan: expected,
          sudahDibayar: pay.jumlahBayar,
          sisaTagihan: Math.max(0, expected - pay.jumlahBayar),
          hasRecord: true,
        });
      }
    }
  }

  reminders.sort((a, b) => a.sisaHari - b.sisaHari);

  return {
    now,
    currentMonth,
    currentYear,
    activeCount: activePenghuni.length,
    residentRows,
    reminders,
    totalLunasCount,
    totalPemasukanBulanIni,
    totalTunggakanNominal,
    totalTunggakanCount,
  };
}
