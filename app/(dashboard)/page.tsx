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
  MessageCircle,
  Printer,
} from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { getUserDashboardAndReminders } from "@/lib/reminders";
import {
  buildWhatsAppTagihanUrl,
  daysUntil,
  formatBulanTahun,
  formatDate,
  formatRupiah,
  getInitials,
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
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  PaymentStatusBadge,
  RentalTypeBadge,
} from "@/components/status-badge";
import { EmailReminderButton } from "@/components/dashboard/email-reminder-button";
import { EmptyState } from "@/components/empty-state";
import DashboardLoading from "./loading";

export const metadata: Metadata = {
  title: "Ringkasan",
};

async function DashboardOverviewContent() {
  const user = await getCurrentUser();
  if (!user) return null;

  const {
    now,
    currentMonth,
    currentYear,
    activeCount,
    residentRows,
    reminders,
    totalLunasCount,
    totalPemasukanBulanIni,
    totalTunggakanNominal,
    totalTunggakanCount,
  } = await getUserDashboardAndReminders(user.id);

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
            Pantau status pembayaran penghuni bulanan, mingguan, dan harian beserta pengingat jatuh tempo.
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
                {activeCount}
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
                  /{activeCount}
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
                Tunggakan Aktif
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

      {/* Main Grid: Status + Reminder */}
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="min-w-0 lg:col-span-2">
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
                  description="Tambahkan data penghuni kos terlebih dahulu untuk mulai memantau tagihan."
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
                    <TableHead className="text-right">Aksi</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {residentRows.map((row) => {
                    const meta = getTipeSewaMeta(row.tipeSewa);
                    const waUrl =
                      row.statusBulanIni !== "lunas"
                        ? buildWhatsAppTagihanUrl({
                            noHp: row.noHp,
                            nama: row.nama,
                            noKamar: row.noKamar,
                            kosName: user.kosName,
                            periodeLabel: row.periodeLabel,
                            totalTagihan: row.expectedThisPeriod,
                            sudahDibayar: row.terbayarBulanIni,
                            sisaTagihan: row.sisaTagihan,
                            jatuhTempo: row.jatuhTempoBulanIni,
                            sisaHari: daysUntil(row.jatuhTempoBulanIni, now),
                          })
                        : null;
                    const docHref = row.currentPayment
                      ? `/pembayaran/${row.currentPayment.id}/nota`
                      : `/tagihan/${row.id}?bulan=${currentMonth}&tahun=${currentYear}`;

                    return (
                      <TableRow key={row.id}>
                        <TableCell>
                          <div className="flex items-center gap-2.5 min-w-[160px]">
                            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-slate-100 text-[11px] font-semibold text-slate-700">
                              {getInitials(row.nama)}
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <Link
                                  href={`/penghuni/${row.id}`}
                                  className="truncate font-medium text-slate-900 hover:text-indigo-600"
                                >
                                  {row.nama}
                                </Link>
                                <RentalTypeBadge tipe={row.tipeSewa} />
                              </div>
                              <span className="text-xs text-slate-500">
                                Kamar {row.noKamar} ·{" "}
                                <span className="tabular-nums">
                                  {formatRupiah(row.tarifBulanan)}/{meta.shortUnit}
                                </span>
                              </span>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell className="whitespace-nowrap">
                          <div className="space-y-1">
                            <PaymentStatusBadge status={row.statusBulanIni} />
                            <p className="text-[11px] text-slate-400 tabular-nums">
                              Tempo {formatDate(row.jatuhTempoBulanIni)}
                            </p>
                          </div>
                        </TableCell>
                        <TableCell className="text-right font-medium tabular-nums whitespace-nowrap">
                          {formatRupiah(row.terbayarBulanIni)}
                        </TableCell>
                        <TableCell className="text-right whitespace-nowrap">
                          <div className="inline-flex items-center justify-end gap-1">
                            {waUrl ? (
                              <Button
                                asChild
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8"
                                title="Tagih via WhatsApp"
                              >
                                <a
                                  href={waUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                >
                                  <MessageCircle className="h-4 w-4 text-emerald-600" />
                                </a>
                              </Button>
                            ) : null}
                            <Button
                              asChild
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8"
                              title={
                                row.statusBulanIni === "lunas"
                                  ? "Cetak Nota"
                                  : "Cetak Tagihan / Invoice"
                              }
                            >
                              <Link href={docHref}>
                                <Printer className="h-4 w-4 text-slate-500" />
                              </Link>
                            </Button>
                            {row.statusBulanIni === "lunas" ? (
                              <Button asChild variant="ghost" size="sm">
                                <Link href={`/penghuni/${row.id}`}>Detail</Link>
                              </Button>
                            ) : (
                              <Button asChild variant="outline" size="sm">
                                <Link
                                  href={
                                    row.terbayarBulanIni > 0
                                      ? `/penghuni/${row.id}`
                                      : `/pembayaran/baru?penghuniId=${row.id}&bulan=${currentMonth}&tahun=${currentYear}`
                                  }
                                >
                                  {row.terbayarBulanIni > 0 ? "Lunasi" : "Catat"}
                                </Link>
                              </Button>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        {/* Reminder Jatuh Tempo <= 7 Hari */}
        <Card className="min-w-0">
          <CardHeader className="border-b border-slate-100 pb-4">
            <div className="flex items-center justify-between gap-2">
              <CardTitle>Pengingat Jatuh Tempo</CardTitle>
              <div className="flex items-center gap-1.5">
                {dueSoonCount + overdueCount > 0 ? (
                  <Badge variant="warning" className="text-[11px]">
                    {reminders.length} tagihan
                  </Badge>
                ) : null}
                <EmailReminderButton disabled={reminders.length === 0} />
              </div>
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
                  const waUrl = buildWhatsAppTagihanUrl({
                    noHp: item.noHp,
                    nama: item.nama,
                    noKamar: item.noKamar,
                    kosName: user.kosName,
                    periodeLabel: item.periodeLabel,
                    totalTagihan: item.totalTagihan,
                    sudahDibayar: item.sudahDibayar,
                    sisaTagihan: item.sisaTagihan,
                    jatuhTempo: item.jatuhTempo,
                    sisaHari: item.sisaHari,
                  });
                  const invoiceHref = item.paymentId
                    ? `/pembayaran/${item.paymentId}/nota`
                    : `/tagihan/${item.penghuniId}?bulan=${item.bulan}&tahun=${item.tahun}`;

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
                            Kamar {item.noKamar} · {item.periodeLabel}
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

                      <div className="mt-3 space-y-2.5 border-t border-slate-200/70 pt-2.5">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-slate-500">Sisa Tagihan</span>
                          <span className="font-semibold text-slate-900 tabular-nums">
                            {formatRupiah(item.sisaTagihan)}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5">
                            {waUrl ? (
                              <a
                                href={waUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700 transition-colors hover:bg-emerald-100"
                              >
                                <MessageCircle className="h-3.5 w-3.5 shrink-0" />
                                Tagih WA
                              </a>
                            ) : null}
                            <Link
                              href={invoiceHref}
                              title="Cetak Invoice Tagihan"
                              className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800"
                            >
                              <Printer className="h-3.5 w-3.5" />
                            </Link>
                          </div>
                          <Link
                            href={
                              item.hasRecord
                                ? `/penghuni/${item.penghuniId}`
                                : `/pembayaran/baru?penghuniId=${item.penghuniId}&bulan=${item.bulan}&tahun=${item.tahun}`
                            }
                            className="inline-flex items-center gap-1 whitespace-nowrap rounded-md px-2 py-1 text-xs font-medium text-indigo-600 transition-colors hover:bg-indigo-50 hover:text-indigo-700"
                          >
                            {item.hasRecord ? "Lunasi →" : "Catat →"}
                          </Link>
                        </div>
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
