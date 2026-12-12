import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import {
  Plus,
  Users,
  AlertTriangle,
  Clock,
  ArrowRight,
  CheckCircle2,
} from "lucide-react";
import prisma from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import {
  computeJatuhTempo,
  daysUntil,
  formatBulanTahun,
  formatDate,
  formatRupiah,
  getInitials,
} from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { PaymentStatusBadge } from "@/components/status-badge";
import { EmptyState } from "@/components/empty-state";
import DashboardLoading from "./loading";

export const metadata: Metadata = {
  title: "Ringkasan",
};

interface ReminderItem {
  id: string;
  penghuniId: string;
  nama: string;
  noKamar: string;
  bulan: number;
  tahun: number;
  jatuhTempo: Date;
  sisaHari: number;
  statusBayar: string;
  sisaTagihan: number;
  hasRecord: boolean;
}

async function DashboardOverviewContent() {
  const user = await getCurrentUser();
  if (!user) return null;

  const now = new Date();
  const currentMonth = now.getMonth() + 1;
  const currentYear = now.getFullYear();

  const activePenghuni = await prisma.penghuni.findMany({
    where: {
      userId: user.id,
      status: "aktif",
    },
    include: {
      pembayaran: {
        orderBy: [{ tahun: "desc" }, { bulan: "desc" }],
      },
    },
    orderBy: { noKamar: "asc" },
  });

  const reminders: ReminderItem[] = [];
  const residentRows = activePenghuni.map((p) => {
    const currentPayment = p.pembayaran.find(
      (pay) => pay.bulan === currentMonth && pay.tahun === currentYear
    );

    const statusBulanIni = currentPayment?.statusBayar ?? "belum_bayar";
    const terbayarBulanIni = currentPayment?.jumlahBayar ?? 0;
    const jatuhTempoBulanIni =
      currentPayment?.jatuhTempo ??
      computeJatuhTempo(currentMonth, currentYear, p.tanggalMasuk);

    return {
      id: p.id,
      nama: p.nama,
      noKamar: p.noKamar,
      tarifBulanan: p.tarifBulanan,
      tanggalMasuk: p.tanggalMasuk,
      pembayaran: p.pembayaran,
      currentPayment,
      statusBulanIni,
      terbayarBulanIni,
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
      const sisa = Math.max(0, row.tarifBulanan - row.terbayarBulanIni);
      totalTunggakanNominal += sisa;
      totalTunggakanCount += 1;
    }
    totalPemasukanBulanIni += row.terbayarBulanIni;

    if (row.statusBulanIni !== "lunas") {
      const sisaHari = daysUntil(row.jatuhTempoBulanIni, now);
      if (sisaHari <= 7) {
        reminders.push({
          id: `${row.id}-${currentMonth}-${currentYear}`,
          penghuniId: row.id,
          nama: row.nama,
          noKamar: row.noKamar,
          bulan: currentMonth,
          tahun: currentYear,
          jatuhTempo: row.jatuhTempoBulanIni,
          sisaHari,
          statusBayar: row.statusBulanIni,
          sisaTagihan: Math.max(0, row.tarifBulanan - row.terbayarBulanIni),
          hasRecord: Boolean(row.currentPayment),
        });
      }
    }

    for (const pay of row.pembayaran) {
      if (
        pay.statusBayar !== "lunas" &&
        !(pay.bulan === currentMonth && pay.tahun === currentYear)
      ) {
        const sisaHari = daysUntil(pay.jatuhTempo, now);
        if (sisaHari <= 7) {
          reminders.push({
            id: pay.id,
            penghuniId: row.id,
            nama: row.nama,
            noKamar: row.noKamar,
            bulan: pay.bulan,
            tahun: pay.tahun,
            jatuhTempo: pay.jatuhTempo,
            sisaHari,
            statusBayar: pay.statusBayar,
            sisaTagihan: Math.max(0, row.tarifBulanan - pay.jumlahBayar),
            hasRecord: true,
          });
        }
      }
    }
  }

  reminders.sort((a, b) => a.sisaHari - b.sisaHari);

  const overdueCount = reminders.filter((r) => r.sisaHari < 0).length;
  const dueSoonCount = reminders.filter((r) => r.sisaHari >= 0).length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-semibold tracking-tight text-slate-900">
              Ringkasan {formatBulanTahun(currentMonth, currentYear)}
            </h1>
            {overdueCount > 0 ? (
              <Badge variant="destructive">
                <AlertTriangle className="h-3 w-3" />
                {overdueCount} menunggak
              </Badge>
            ) : null}
          </div>
          <p className="mt-0.5 text-xs text-slate-500">
            Pantau status pembayaran penghuni aktif dan pengingat jatuh tempo.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button asChild variant="outline" size="sm">
            <Link href="/penghuni">Kelola Penghuni</Link>
          </Button>
          <Button asChild size="sm">
            <Link href="/pembayaran/baru">
              <Plus className="h-4 w-4" />
              Catat Pembayaran Baru
            </Link>
          </Button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="p-5">
            <p className="text-xs font-medium text-slate-500">Penghuni Aktif</p>
            <div className="mt-2 flex items-baseline justify-between">
              <span className="text-2xl font-semibold tracking-tight text-slate-900 tabular-nums">
                {activePenghuni.length}
              </span>
              <span className="text-xs text-slate-500">kamar terisi</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <p className="text-xs font-medium text-slate-500">
              Lunas Bulan Ini
            </p>
            <div className="mt-2 flex items-baseline justify-between gap-2">
              <span className="text-2xl font-semibold tracking-tight text-emerald-700 tabular-nums">
                {totalLunasCount}
                <span className="text-sm font-normal text-slate-400">
                  /{activePenghuni.length}
                </span>
              </span>
              <span className="text-xs font-medium text-slate-600 tabular-nums">
                {formatRupiah(totalPemasukanBulanIni)}
              </span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-slate-500">
                Tunggakan Bulan Ini
              </p>
              {totalTunggakanCount > 0 ? (
                <Badge variant="destructive" className="text-[11px]">
                  {totalTunggakanCount} kamar
                </Badge>
              ) : null}
            </div>
            <div className="mt-2 flex items-baseline justify-between">
              <span
                className={`text-2xl font-semibold tracking-tight tabular-nums ${
                  totalTunggakanNominal > 0
                    ? "text-rose-600"
                    : "text-slate-900"
                }`}
              >
                {formatRupiah(totalTunggakanNominal)}
              </span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Grid: Status Bulan Ini + Reminder 7 Hari */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Daftar Status Pembayaran Penghuni Bulan Ini */}
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between border-b border-slate-100 pb-4">
            <div>
              <CardTitle>Status Pembayaran Penghuni</CardTitle>
              <CardDescription>
                Periode {formatBulanTahun(currentMonth, currentYear)}
              </CardDescription>
            </div>
            <Link
              href="/pembayaran"
              className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:text-indigo-700"
            >
              Semua transaksi
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </CardHeader>
          <CardContent className="p-0">
            {residentRows.length === 0 ? (
              <div className="p-6">
                <EmptyState
                  icon={Users}
                  title="Belum ada penghuni aktif"
                  description="Tambahkan data penghuni kos terlebih dahulu untuk mulai memantau tagihan bulanan."
                  action={
                    <Button asChild size="sm">
                      <Link href="/penghuni">Tambah Penghuni</Link>
                    </Button>
                  }
                />
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Kamar / Penghuni</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Terbayar</TableHead>
                    <TableHead className="hidden sm:table-cell">
                      Jatuh Tempo
                    </TableHead>
                    <TableHead className="text-right">Aksi</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {residentRows.map((row) => (
                    <TableRow key={row.id}>
                      <TableCell>
                        <div className="flex items-center gap-2.5">
                          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-slate-100 text-[11px] font-semibold text-slate-700">
                            {getInitials(row.nama)}
                          </div>
                          <div className="min-w-0">
                            <Link
                              href={`/penghuni/${row.id}`}
                              className="block truncate font-medium text-slate-900 hover:text-indigo-600"
                            >
                              {row.nama}
                            </Link>
                            <span className="text-xs text-slate-500">
                              Kamar {row.noKamar} ·{" "}
                              <span className="tabular-nums">
                                {formatRupiah(row.tarifBulanan)}
                              </span>
                            </span>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <PaymentStatusBadge status={row.statusBulanIni} />
                      </TableCell>
                      <TableCell className="text-right font-medium tabular-nums">
                        {formatRupiah(row.terbayarBulanIni)}
                      </TableCell>
                      <TableCell className="hidden text-xs text-slate-500 sm:table-cell tabular-nums">
                        {formatDate(row.jatuhTempoBulanIni)}
                      </TableCell>
                      <TableCell className="text-right">
                        {row.statusBulanIni === "lunas" ? (
                          <Button asChild variant="ghost" size="sm">
                            <Link href={`/penghuni/${row.id}`}>Detail</Link>
                          </Button>
                        ) : (
                          <Button asChild variant="outline" size="sm">
                            <Link
                              href={
                                row.terbayarBulanIni > 0
                                  ? `/pembayaran?penghuniId=${row.id}`
                                  : `/pembayaran/baru?penghuniId=${row.id}&bulan=${currentMonth}&tahun=${currentYear}`
                              }
                            >
                              {row.terbayarBulanIni > 0 ? "Lunasi" : "Catat"}
                            </Link>
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        {/* Reminder Jatuh Tempo <= 7 Hari */}
        <Card>
          <CardHeader className="border-b border-slate-100 pb-4">
            <div className="flex items-center justify-between">
              <CardTitle>Pengingat Jatuh Tempo</CardTitle>
              {dueSoonCount + overdueCount > 0 ? (
                <Badge variant="warning" className="text-[11px]">
                  {reminders.length} tagihan
                </Badge>
              ) : null}
            </div>
            <CardDescription>
              Lewat tempo atau jatuh tempo dalam 7 hari ke depan.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-4">
            {reminders.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-10 text-center">
                <div className="mb-2.5 flex h-9 w-9 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
                  <CheckCircle2 className="h-5 w-5" />
                </div>
                <p className="text-sm font-medium text-slate-900">
                  Semua aman terkendali
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Tidak ada tagihan jatuh tempo dalam 7 hari ke depan.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {reminders.map((item) => {
                  const isOverdue = item.sisaHari < 0;
                  const isToday = item.sisaHari === 0;
                  return (
                    <div
                      key={item.id}
                      className="rounded-lg border border-slate-200 bg-slate-50/60 p-3 transition-colors hover:bg-slate-50"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <Link
                            href={`/penghuni/${item.penghuniId}`}
                            className="block truncate text-sm font-medium text-slate-900 hover:text-indigo-600"
                          >
                            {item.nama}
                          </Link>
                          <p className="text-xs text-slate-500">
                            Kamar {item.noKamar} ·{" "}
                            {formatBulanTahun(item.bulan, item.tahun)}
                          </p>
                        </div>
                        {isOverdue ? (
                          <Badge variant="destructive" className="text-[11px]">
                            Lewat {Math.abs(item.sisaHari)}h
                          </Badge>
                        ) : isToday ? (
                          <Badge variant="warning" className="text-[11px]">
                            Hari ini
                          </Badge>
                        ) : (
                          <Badge variant="warning" className="text-[11px]">
                            <Clock className="h-3 w-3" />
                            H-{item.sisaHari}
                          </Badge>
                        )}
                      </div>

                      <div className="mt-2.5 flex items-center justify-between border-t border-slate-200/70 pt-2">
                        <span className="text-xs font-medium text-slate-700 tabular-nums">
                          Sisa {formatRupiah(item.sisaTagihan)}
                        </span>
                        <Link
                          href={
                            item.hasRecord
                              ? `/pembayaran?penghuniId=${item.penghuniId}`
                              : `/pembayaran/baru?penghuniId=${item.penghuniId}&bulan=${item.bulan}&tahun=${item.tahun}`
                          }
                          className="text-xs font-medium text-indigo-600 hover:text-indigo-700 hover:underline"
                        >
                          {item.hasRecord ? "Lunasi →" : "Catat →"}
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<DashboardLoading />}>
      <DashboardOverviewContent />
    </Suspense>
  );
}
