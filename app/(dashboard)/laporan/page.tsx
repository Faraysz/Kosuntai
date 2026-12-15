import type { Metadata } from "next";
import { Suspense } from "react";
import prisma from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import {
  LaporanClient,
  type LaporanPaymentItem,
} from "@/components/laporan/laporan-client";
import LaporanLoading from "./loading";

export const metadata: Metadata = {
  title: "Laporan Keuangan",
};

async function LaporanPageContent() {
  const user = await getCurrentUser();
  if (!user) return null;

  const now = new Date();
  const payments = await prisma.pembayaran.findMany({
    where: {
      penghuni: {
        userId: user.id,
      },
    },
    include: {
      penghuni: {
        select: {
          id: true,
          nama: true,
          noKamar: true,
          tipeSewa: true,
          tarifBulanan: true,
        },
      },
    },
    orderBy: [{ tahun: "desc" }, { bulan: "asc" }, { createdAt: "desc" }],
  });

  const serialized: LaporanPaymentItem[] = payments.map((p) => ({
    id: p.id,
    tipePeriode: p.tipePeriode,
    bulan: p.bulan,
    tahun: p.tahun,
    jumlahUnit: p.jumlahUnit,
    periodeMulai: p.periodeMulai ? p.periodeMulai.toISOString() : null,
    periodeSelesai: p.periodeSelesai ? p.periodeSelesai.toISOString() : null,
    jumlahBayar: p.jumlahBayar,
    statusBayar: p.statusBayar,
    keterangan: p.keterangan,
    tanggalBayar: p.tanggalBayar ? p.tanggalBayar.toISOString() : null,
    jatuhTempo: p.jatuhTempo.toISOString(),
    penghuni: p.penghuni,
  }));

  return (
    <LaporanClient payments={serialized} defaultTahun={now.getFullYear()} />
  );
}

export default function LaporanPage() {
  return (
    <Suspense fallback={<LaporanLoading />}>
      <LaporanPageContent />
    </Suspense>
  );
}
