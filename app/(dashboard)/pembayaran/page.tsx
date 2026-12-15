import type { Metadata } from "next";
import { Suspense } from "react";
import prisma from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import {
  PembayaranManager,
  type PembayaranListItem,
} from "@/components/pembayaran/pembayaran-manager";
import PembayaranLoading from "./loading";

export const metadata: Metadata = {
  title: "Pembayaran",
};

async function PembayaranPageContent({
  searchParams,
}: {
  searchParams: Promise<{ penghuniId?: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) return null;

  const params = await searchParams;

  const list = await prisma.pembayaran.findMany({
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
          noHp: true,
          tipeSewa: true,
          tarifBulanan: true,
        },
      },
    },
    orderBy: [{ tahun: "desc" }, { bulan: "desc" }, { createdAt: "desc" }],
  });

  const serialized: PembayaranListItem[] = list.map((item) => ({
    id: item.id,
    penghuniId: item.penghuniId,
    tipePeriode: item.tipePeriode,
    bulan: item.bulan,
    tahun: item.tahun,
    jumlahUnit: item.jumlahUnit,
    periodeMulai: item.periodeMulai ? item.periodeMulai.toISOString() : null,
    periodeSelesai: item.periodeSelesai
      ? item.periodeSelesai.toISOString()
      : null,
    jumlahBayar: item.jumlahBayar,
    statusBayar: item.statusBayar,
    keterangan: item.keterangan,
    tanggalBayar: item.tanggalBayar ? item.tanggalBayar.toISOString() : null,
    jatuhTempo: item.jatuhTempo.toISOString(),
    penghuni: item.penghuni,
  }));

  return (
    <PembayaranManager
      initialData={serialized}
      initialPenghuniFilter={params.penghuniId}
      kosName={user.kosName}
    />
  );
}

export default function PembayaranPage(props: {
  searchParams: Promise<{ penghuniId?: string }>;
}) {
  return (
    <Suspense fallback={<PembayaranLoading />}>
      <PembayaranPageContent searchParams={props.searchParams} />
    </Suspense>
  );
}
