import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import {
  ArrowLeft,
  Calendar,
  Phone,
  Plus,
  Receipt,
  DoorClosed,
} from "lucide-react";
import prisma from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import {
  formatDate,
  formatRupiah,
  getTipeSewaMeta,
} from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  RentalTypeBadge,
  ResidentStatusBadge,
} from "@/components/status-badge";
import { PenghuniStatusAction } from "@/components/penghuni/penghuni-status-action";
import {
  PenghuniPembayaranTable,
  type PenghuniPaymentRow,
} from "@/components/penghuni/penghuni-pembayaran-table";
import { EmptyState } from "@/components/empty-state";

export const metadata: Metadata = {
  title: "Detail Penghuni",
};

async function PenghuniDetailContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) return null;

  const { id } = await params;

  const penghuni = await prisma.penghuni.findFirst({
    where: { id, userId: user.id },
    include: {
      pembayaran: {
        orderBy: [{ tahun: "desc" }, { bulan: "desc" }, { createdAt: "desc" }],
      },
    },
  });

  if (!penghuni) {
    notFound();
  }

  const totalTerbayar = penghuni.pembayaran.reduce(
    (sum, item) => sum + item.jumlahBayar,
    0
  );
  const totalLunasPeriode = penghuni.pembayaran.filter(
    (item) => item.statusBayar === "lunas"
  ).length;
  const totalBelumLunas = penghuni.pembayaran.filter(
    (item) => item.statusBayar !== "lunas"
  ).length;

  const serializedPayments: PenghuniPaymentRow[] = penghuni.pembayaran.map(
    (pay) => ({
      id: pay.id,
      tipePeriode: pay.tipePeriode,
      bulan: pay.bulan,
      tahun: pay.tahun,
      jumlahUnit: pay.jumlahUnit,
      periodeMulai: pay.periodeMulai ? pay.periodeMulai.toISOString() : null,
      periodeSelesai: pay.periodeSelesai
        ? pay.periodeSelesai.toISOString()
        : null,
      jumlahBayar: pay.jumlahBayar,
      statusBayar: pay.statusBayar,
      keterangan: pay.keterangan,
      tanggalBayar: pay.tanggalBayar ? pay.tanggalBayar.toISOString() : null,
      jatuhTempo: pay.jatuhTempo.toISOString(),
      penghuni: {
        nama: penghuni.nama,
        noKamar: penghuni.noKamar,
        noHp: penghuni.noHp,
        tipeSewa: penghuni.tipeSewa,
        tarifBulanan: penghuni.tarifBulanan,
      },
    })
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <Link
            href="/penghuni"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Kembali ke Daftar Penghuni
          </Link>
          <div className="flex items-center gap-2.5">
            <h1 className="text-xl font-semibold tracking-tight text-slate-900">
              {penghuni.nama}
            </h1>
            <RentalTypeBadge tipe={penghuni.tipeSewa} />
            <ResidentStatusBadge status={penghuni.status} />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <PenghuniStatusAction
            id={penghuni.id}
            nama={penghuni.nama}
            status={penghuni.status}
          />
          {penghuni.status === "aktif" ? (
            <Button asChild size="sm">
              <Link href={`/pembayaran/baru?penghuniId=${penghuni.id}`}>
                <Plus className="h-4 w-4" />
                Catat Pembayaran
              </Link>
            </Button>
          ) : null}
        </div>
      </div>

      {/* Info Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-slate-500">Nomor Kamar</p>
            <div className="mt-1.5 flex items-center gap-2">
              <DoorClosed className="h-4 w-4 text-indigo-600" />
              <span className="text-lg font-semibold text-slate-900">
                Kamar {penghuni.noKamar}
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-500 tabular-nums">
              Tarif {formatRupiah(penghuni.tarifBulanan)}/
              {getTipeSewaMeta(penghuni.tipeSewa).shortUnit}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-slate-500">Kontak & Tanggal Masuk</p>
            <div className="mt-1.5 flex items-center gap-2 text-sm font-medium text-slate-900 tabular-nums">
              <Phone className="h-3.5 w-3.5 text-slate-400" />
              {penghuni.noHp}
            </div>
            <div className="mt-1 flex items-center gap-2 text-xs text-slate-500 tabular-nums">
              <Calendar className="h-3.5 w-3.5 text-slate-400" />
              Masuk {formatDate(penghuni.tanggalMasuk)}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-slate-500">Total Terbayar</p>
            <p className="mt-1.5 text-lg font-semibold text-slate-900 tabular-nums">
              {formatRupiah(totalTerbayar)}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {totalLunasPeriode} periode berstatus lunas
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-slate-500">Tagihan Belum Lunas</p>
            <p
              className={`mt-1.5 text-lg font-semibold tabular-nums ${
                totalBelumLunas > 0 ? "text-amber-600" : "text-emerald-700"
              }`}
            >
              {totalBelumLunas} periode
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Dari total {penghuni.pembayaran.length} catatan
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Riwayat Pembayaran */}
      <Card>
        <CardHeader className="border-b border-slate-100 pb-4">
          <CardTitle>Riwayat Pembayaran Lengkap</CardTitle>
          <CardDescription>
            Kelola pelunasan DP, koreksi nominal, atau hapus catatan pembayaran untuk{" "}
            {penghuni.nama}.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          {serializedPayments.length === 0 ? (
            <div className="p-6">
              <EmptyState
                icon={Receipt}
                title="Belum ada riwayat pembayaran"
                description="Catat pembayaran pertama untuk penghuni ini agar jadwal jatuh temponya tercatat otomatis."
                action={
                  <Button asChild size="sm">
                    <Link href={`/pembayaran/baru?penghuniId=${penghuni.id}`}>
                      <Plus className="h-4 w-4" />
                      Catat Pembayaran
                    </Link>
                  </Button>
                }
              />
            </div>
          ) : (
            <PenghuniPembayaranTable
              payments={serializedPayments}
              kosName={user.kosName}
            />
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export default function PenghuniDetailPage(props: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="space-y-4">
          <Skeleton className="h-8 w-56" />
          <div className="grid gap-4 sm:grid-cols-4">
            <Skeleton className="h-24 rounded-xl" />
            <Skeleton className="h-24 rounded-xl" />
            <Skeleton className="h-24 rounded-xl" />
            <Skeleton className="h-24 rounded-xl" />
          </div>
          <Skeleton className="h-80 rounded-xl" />
        </div>
      }
    >
      <PenghuniDetailContent params={props.params} />
    </Suspense>
  );
}
