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
  formatPembayaranPeriode,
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import {
  PaymentStatusBadge,
  RentalTypeBadge,
  ResidentStatusBadge,
} from "@/components/status-badge";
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
        orderBy: [{ tahun: "desc" }, { bulan: "desc" }],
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
  const totalLunasBulan = penghuni.pembayaran.filter(
    (item) => item.statusBayar === "lunas"
  ).length;
  const totalBelumLunas = penghuni.pembayaran.filter(
    (item) => item.statusBayar !== "lunas"
  ).length;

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

        <Button asChild size="sm">
          <Link href={`/pembayaran/baru?penghuniId=${penghuni.id}`}>
            <Plus className="h-4 w-4" />
            Catat Pembayaran
          </Link>
        </Button>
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
              {totalLunasBulan} bulan berstatus lunas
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
            Semua catatan pembayaran bulanan, DP, dan paket multi-bulan untuk{" "}
            {penghuni.nama}.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          {penghuni.pembayaran.length === 0 ? (
            <div className="p-6">
              <EmptyState
                icon={Receipt}
                title="Belum ada riwayat pembayaran"
                description="Catat pembayaran pertama untuk penghuni ini agar jadwal jatuh tempo bulanannya tercatat otomatis."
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
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Periode</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Jumlah Bayar</TableHead>
                  <TableHead className="hidden sm:table-cell">
                    Tgl Bayar
                  </TableHead>
                  <TableHead className="hidden sm:table-cell">
                    Jatuh Tempo
                  </TableHead>
                  <TableHead className="hidden md:table-cell">
                    Keterangan
                  </TableHead>
                  <TableHead className="text-right">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {penghuni.pembayaran.map((pay) => (
                  <TableRow key={pay.id}>
                    <TableCell className="font-medium text-slate-900">
                      <div className="flex items-center gap-2">
                        <span>{formatPembayaranPeriode(pay)}</span>
                        <RentalTypeBadge tipe={pay.tipePeriode} />
                      </div>
                    </TableCell>
                    <TableCell>
                      <PaymentStatusBadge status={pay.statusBayar} />
                    </TableCell>
                    <TableCell className="text-right font-medium tabular-nums">
                      {formatRupiah(pay.jumlahBayar)}
                    </TableCell>
                    <TableCell className="hidden text-xs text-slate-500 sm:table-cell tabular-nums">
                      {formatDate(pay.tanggalBayar)}
                    </TableCell>
                    <TableCell className="hidden text-xs text-slate-500 sm:table-cell tabular-nums">
                      {formatDate(pay.jatuhTempo)}
                    </TableCell>
                    <TableCell className="hidden max-w-[240px] truncate text-xs text-slate-500 md:table-cell">
                      {pay.keterangan || "—"}
                    </TableCell>
                    <TableCell className="text-right">
                      {pay.statusBayar !== "lunas" ? (
                        <Button asChild variant="outline" size="sm">
                          <Link href={`/pembayaran?penghuniId=${penghuni.id}`}>
                            Lunasi
                          </Link>
                        </Button>
                      ) : (
                        <span className="text-xs text-slate-400">Selesai</span>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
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
