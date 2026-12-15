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
          periodeKey: true,
          tipePeriode: true,
          bulan: true,
          tahun: true,
          jumlahUnit: true,
          periodeMulai: true,
          periodeSelesai: true,
          statusBayar: true,
        },
        orderBy: [{ tahun: "desc" }, { bulan: "desc" }, { createdAt: "desc" }],
      },
    },
    orderBy: { noKamar: "asc" },
  });

  const options: PenghuniOption[] = penghuniList.map((p) => ({
    id: p.id,
    nama: p.nama,
    noKamar: p.noKamar,
    tipeSewa: p.tipeSewa,
    tarifBulanan: p.tarifBulanan,
    tanggalMasuk: p.tanggalMasuk.toISOString(),
    existingPeriods: p.pembayaran.map((m) => ({
      periodeKey: m.periodeKey,
      tipePeriode: m.tipePeriode,
      bulan: m.bulan,
      tahun: m.tahun,
      jumlahUnit: m.jumlahUnit,
      periodeMulai: m.periodeMulai ? m.periodeMulai.toISOString() : null,
      periodeSelesai: m.periodeSelesai ? m.periodeSelesai.toISOString() : null,
      statusBayar: m.statusBayar,
    })),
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
          Pilih penghuni dan skema sewa (Bulanan, Mingguan, atau Harian). Sistem otomatis mencegah duplikasi dan bentrok tanggal.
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
