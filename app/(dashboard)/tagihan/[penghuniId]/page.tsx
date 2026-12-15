import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import prisma from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { computeJatuhTempo } from "@/lib/utils";
import {
  NotaPrintView,
  type NotaData,
} from "@/components/pembayaran/nota-print-view";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = {
  title: "Invoice Tagihan",
};

async function TagihanContent({
  params,
  searchParams,
}: {
  params: Promise<{ penghuniId: string }>;
  searchParams: Promise<{ bulan?: string; tahun?: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) return null;

  const { penghuniId } = await params;
  const query = await searchParams;
  const now = new Date();
  const bulanNum = Number(query.bulan);
  const tahunNum = Number(query.tahun);
  const bulan = bulanNum >= 1 && bulanNum <= 12 ? bulanNum : now.getMonth() + 1;
  const tahun =
    tahunNum >= 2020 && tahunNum <= 2100 ? tahunNum : now.getFullYear();

  const penghuni = await prisma.penghuni.findFirst({
    where: {
      id: penghuniId,
      userId: user.id,
    },
  });

  if (!penghuni) {
    notFound();
  }

  const existing = await prisma.pembayaran.findFirst({
    where: {
      penghuniId: penghuni.id,
      bulan,
      tahun,
      tipePeriode: "bulanan",
    },
  });

  const jatuhTempo =
    existing?.jatuhTempo ??
    computeJatuhTempo(bulan, tahun, penghuni.tanggalMasuk);
  const jumlahBayar = existing?.jumlahBayar ?? 0;
  const tagihanTotal = penghuni.tarifBulanan;
  const sisaTagihan = Math.max(0, tagihanTotal - jumlahBayar);
  const statusBayar = existing?.statusBayar ?? "belum_bayar";

  const nomorNota = `TAG-${tahun}${String(bulan).padStart(
    2,
    "0"
  )}-${penghuni.id.slice(-6).toUpperCase()}`;

  const nota: NotaData = {
    id: existing?.id ?? penghuni.id,
    nomorNota,
    kosName: user.kosName || "Kosuntai",
    ownerName: user.name || "Pemilik Kos",
    penghuniId: penghuni.id,
    namaPenghuni: penghuni.nama,
    noKamar: penghuni.noKamar,
    noHp: penghuni.noHp,
    tipePeriode: existing?.tipePeriode ?? "bulanan",
    bulan,
    tahun,
    jumlahUnit: existing?.jumlahUnit ?? 1,
    periodeMulai: existing?.periodeMulai
      ? existing.periodeMulai.toISOString()
      : null,
    periodeSelesai: existing?.periodeSelesai
      ? existing.periodeSelesai.toISOString()
      : null,
    tagihanTotal,
    jumlahBayar,
    sisaTagihan,
    statusBayar,
    tanggalBayar: existing?.tanggalBayar
      ? existing.tanggalBayar.toISOString()
      : null,
    jatuhTempo: jatuhTempo.toISOString(),
    keterangan:
      existing?.keterangan ??
      "Silakan lakukan pembayaran sebelum tanggal jatuh tempo.",
  };

  return (
    <NotaPrintView nota={nota} backHref="/" backLabel="Kembali ke Ringkasan" />
  );
}

export default function TagihanPenghuniPage(props: {
  params: Promise<{ penghuniId: string }>;
  searchParams: Promise<{ bulan?: string; tahun?: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-xl space-y-4">
          <div className="flex justify-between">
            <Skeleton className="h-9 w-40" />
            <Skeleton className="h-9 w-44" />
          </div>
          <Skeleton className="h-[460px] w-full rounded-xl" />
        </div>
      }
    >
      <TagihanContent params={props.params} searchParams={props.searchParams} />
    </Suspense>
  );
}
