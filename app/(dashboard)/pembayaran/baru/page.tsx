import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowLeft } from "lucide-react";
import prisma from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import {
  PembayaranForm,
  type PenghuniOption,
} from "@/components/forms/pembayaran-form";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = {
  title: "Catat Pembayaran Baru",
};

async function PembayaranBaruContent({
  searchParams,
}: {
  searchParams: Promise<{
    penghuniId?: string;
    bulan?: string;
    tahun?: string;
  }>;
}) {
  const user = await getCurrentUser();
  if (!user) return null;

  const params = await searchParams;
  const now = new Date();
  const parsedBulan = Number(params.bulan);
  const parsedTahun = Number(params.tahun);

  const defaultBulan =
    parsedBulan >= 1 && parsedBulan <= 12 ? parsedBulan : now.getMonth() + 1;
  const defaultTahun =
    parsedTahun >= 2020 && parsedTahun <= 2100
      ? parsedTahun
      : now.getFullYear();

  const penghuniList = await prisma.penghuni.findMany({
    where: {
      userId: user.id,
      status: "aktif",
    },
    include: {
      pembayaran: {
        select: {
          bulan: true,
          tahun: true,
          statusBayar: true,
        },
      },
    },
    orderBy: { noKamar: "asc" },
  });

  const options: PenghuniOption[] = penghuniList.map((p) => ({
    id: p.id,
    nama: p.nama,
    noKamar: p.noKamar,
    tarifBulanan: p.tarifBulanan,
    tanggalMasuk: p.tanggalMasuk.toISOString(),
    existingMonths: p.pembayaran,
  }));

  return (
    <div className="space-y-5">
      <div className="space-y-1">
        <Link
          href="/pembayaran"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Kembali ke Daftar Pembayaran
        </Link>
        <h1 className="text-xl font-semibold tracking-tight text-slate-900">
          Catat Pembayaran Baru
        </h1>
        <p className="text-xs text-slate-500">
          Pilih periode sekaligus (1 bulan hingga 1 tahun) atau DP/setengah. Sistem akan mencegah duplikasi tagihan di bulan yang sama.
        </p>
      </div>

      <PembayaranForm
        penghuniList={options}
        defaultPenghuniId={params.penghuniId}
        defaultBulan={defaultBulan}
        defaultTahun={defaultTahun}
      />
    </div>
  );
}

export default function PembayaranBaruPage(props: {
  searchParams: Promise<{
    penghuniId?: string;
    bulan?: string;
    tahun?: string;
  }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="space-y-5">
          <Skeleton className="h-7 w-48" />
          <div className="grid gap-6 lg:grid-cols-5">
            <Skeleton className="h-[480px] rounded-xl lg:col-span-3" />
            <Skeleton className="h-[480px] rounded-xl lg:col-span-2" />
          </div>
        </div>
      }
    >
      <PembayaranBaruContent searchParams={props.searchParams} />
    </Suspense>
  );
}
