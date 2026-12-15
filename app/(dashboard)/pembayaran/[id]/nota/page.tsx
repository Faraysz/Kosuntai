import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import prisma from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { TIPE_SEWA_META, type TipeSewaType } from "@/lib/utils";
import {
  NotaPrintView,
  type NotaData,
} from "@/components/pembayaran/nota-print-view";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = {
  title: "Nota Pembayaran",
};

async function NotaContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) return null;

  const { id } = await params;
  const payment = await prisma.pembayaran.findFirst({
    where: {
      id,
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
  });

  if (!payment) {
    notFound();
  }

  const tipe =
    payment.tipePeriode === "mingguan" || payment.tipePeriode === "harian"
      ? (payment.tipePeriode as TipeSewaType)
      : "bulanan";
  const rate =
    payment.penghuni.tipeSewa === tipe
      ? payment.penghuni.tarifBulanan
      : TIPE_SEWA_META[tipe].defaultTarif;
  const tagihanTotal = rate * (payment.jumlahUnit || 1);
  const sisaTagihan = Math.max(0, tagihanTotal - payment.jumlahBayar);

  const nomorNota = `INV-${payment.tahun}${String(payment.bulan).padStart(
    2,
    "0"
  )}-${payment.id.slice(-6).toUpperCase()}`;

  const nota: NotaData = {
    id: payment.id,
    nomorNota,
    kosName: user.kosName || "Kosuntai",
    ownerName: user.name || "Pemilik Kos",
    penghuniId: payment.penghuni.id,
    namaPenghuni: payment.penghuni.nama,
    noKamar: payment.penghuni.noKamar,
    noHp: payment.penghuni.noHp,
    tipePeriode: payment.tipePeriode,
    bulan: payment.bulan,
    tahun: payment.tahun,
    jumlahUnit: payment.jumlahUnit,
    periodeMulai: payment.periodeMulai
      ? payment.periodeMulai.toISOString()
      : null,
    periodeSelesai: payment.periodeSelesai
      ? payment.periodeSelesai.toISOString()
      : null,
    tagihanTotal,
    jumlahBayar: payment.jumlahBayar,
    sisaTagihan,
    statusBayar: payment.statusBayar,
    tanggalBayar: payment.tanggalBayar
      ? payment.tanggalBayar.toISOString()
      : null,
    jatuhTempo: payment.jatuhTempo.toISOString(),
    keterangan: payment.keterangan,
  };

  return <NotaPrintView nota={nota} />;
}

export default function NotaPembayaranPage(props: {
  params: Promise<{ id: string }>;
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
      <NotaContent params={props.params} />
    </Suspense>
  );
}
