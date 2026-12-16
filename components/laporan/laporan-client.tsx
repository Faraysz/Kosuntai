"use client";

import { useMemo, useState } from "react";
import { Download, BarChart3, FileSpreadsheet } from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { toast } from "sonner";
import {
  NAMA_BULAN,
  NAMA_BULAN_SINGKAT,
  TIPE_SEWA_META,
  formatBulanTahun,
  formatDate,
  formatPembayaranPeriode,
  formatRupiah,
  getStatusBayarMeta,
  getTipeSewaMeta,
  type TipeSewaType,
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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
import { EmptyState } from "@/components/empty-state";

export interface LaporanPaymentItem {
  id: string;
  tipePeriode: string;
  bulan: number;
  tahun: number;
  jumlahUnit: number;
  periodeMulai: string | null;
  periodeSelesai: string | null;
  jumlahBayar: number;
  statusBayar: string;
  keterangan: string | null;
  tanggalBayar: string | null;
  jatuhTempo: string;
  penghuni: {
    id: string;
    nama: string;
    noKamar: string;
    tipeSewa: string;
    tarifBulanan: number;
  };
}

function escapeCsvCell(value: string | number | null | undefined): string {
  const str = String(value ?? "").replace(/[\r\n]+/g, " ").trim();
  if (str.includes(";") || str.includes(",") || str.includes('"')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function formatCsvDate(date: string | null | undefined): string {
  if (!date) return "-";
  return formatDate(date);
}

function getExpectedTotal(item: LaporanPaymentItem): number {
  const tipe =
    item.tipePeriode === "mingguan" || item.tipePeriode === "harian"
      ? (item.tipePeriode as TipeSewaType)
      : "bulanan";
  const rate =
    item.penghuni.tipeSewa === tipe
      ? item.penghuni.tarifBulanan
      : TIPE_SEWA_META[tipe].defaultTarif;
  return rate * (item.jumlahUnit || 1);
}

export function LaporanClient({
  payments,
  defaultTahun,
}: {
  payments: LaporanPaymentItem[];
  defaultTahun: number;
}) {
  const [selectedTahun, setSelectedTahun] = useState<number>(defaultTahun);
  const [selectedBulan, setSelectedBulan] = useState<string>("semua");
  const [isExportingExcel, setIsExportingExcel] = useState(false);

  const tahunOptions = useMemo(() => {
    const set = new Set<number>([defaultTahun]);
    payments.forEach((p) => set.add(p.tahun));
    return Array.from(set).sort((a, b) => b - a);
  }, [payments, defaultTahun]);

  const yearPayments = useMemo(
    () => payments.filter((p) => p.tahun === selectedTahun),
    [payments, selectedTahun]
  );

  const filteredPayments = useMemo(() => {
    if (selectedBulan === "semua") return yearPayments;
    const bulanNum = Number(selectedBulan);
    return yearPayments.filter((p) => p.bulan === bulanNum);
  }, [yearPayments, selectedBulan]);

  const summary = useMemo(() => {
    let totalPemasukan = 0;
    let totalLunasCount = 0;
    let totalPiutang = 0;

    for (const item of filteredPayments) {
      totalPemasukan += item.jumlahBayar;
      if (item.statusBayar === "lunas") {
        totalLunasCount += 1;
      } else {
        totalPiutang += Math.max(0, getExpectedTotal(item) - item.jumlahBayar);
      }
    }

    return {
      totalPemasukan,
      totalLunasCount,
      totalTransaksi: filteredPayments.length,
      totalPiutang,
    };
  }, [filteredPayments]);

  const monthlyChartData = useMemo(() => {
    return NAMA_BULAN_SINGKAT.map((label, idx) => {
      const bulanNum = idx + 1;
      const pemasukan = yearPayments
        .filter((p) => p.bulan === bulanNum)
        .reduce((sum, p) => sum + p.jumlahBayar, 0);
      return {
        bulan: label,
        bulanNum,
        pemasukan,
      };
    });
  }, [yearPayments]);

  async function handleExportExcel() {
    if (filteredPayments.length === 0) {
      toast.error("Tidak ada data untuk diekspor pada periode ini.");
      return;
    }

    setIsExportingExcel(true);
    try {
      const url = `/api/laporan/export?tahun=${selectedTahun}&bulan=${selectedBulan}`;
      const res = await fetch(url);
      if (!res.ok) {
        toast.error("Gagal mengekspor laporan Excel.");
        return;
      }

      const blob = await res.blob();
      const blobUrl = URL.createObjectURL(blob);
      const link = document.createElement("a");
      const periodLabel =
        selectedBulan === "semua"
          ? `tahun-${selectedTahun}`
          : `${NAMA_BULAN[Number(selectedBulan) - 1]?.toLowerCase()}-${selectedTahun}`;
      link.href = blobUrl;
      link.download = `laporan-kosuntai-${periodLabel}.xlsx`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(blobUrl);

      toast.success("File Excel (.xlsx) berhasil diunduh.");
    } catch {
      toast.error("Gagal menghubungi server saat mengekspor Excel.");
    } finally {
      setIsExportingExcel(false);
    }
  }

  function handleExportCsv() {
    if (filteredPayments.length === 0) {
      toast.error("Tidak ada data untuk diekspor pada periode ini.");
      return;
    }

    const delimiter = ";";
    const headers = [
      "No",
      "Kamar",
      "Nama Penghuni",
      "Tipe Sewa",
      "Periode",
      "Tagihan (Rp)",
      "Jumlah Bayar (Rp)",
      "Sisa Tagihan (Rp)",
      "Status Bayar",
      "Tanggal Bayar",
      "Jatuh Tempo",
      "Keterangan",
    ];

    let sumTagihan = 0;
    let sumBayar = 0;
    let sumSisa = 0;

    const rows = filteredPayments.map((p, index) => {
      const tagihan = getExpectedTotal(p);
      const sisa = Math.max(0, tagihan - p.jumlahBayar);
      sumTagihan += tagihan;
      sumBayar += p.jumlahBayar;
      sumSisa += sisa;

      return [
        escapeCsvCell(index + 1),
        escapeCsvCell(p.penghuni.noKamar),
        escapeCsvCell(p.penghuni.nama),
        escapeCsvCell(getTipeSewaMeta(p.tipePeriode).label),
        escapeCsvCell(formatPembayaranPeriode(p)),
        escapeCsvCell(tagihan),
        escapeCsvCell(p.jumlahBayar),
        escapeCsvCell(sisa),
        escapeCsvCell(getStatusBayarMeta(p.statusBayar).label),
        escapeCsvCell(formatCsvDate(p.tanggalBayar)),
        escapeCsvCell(formatCsvDate(p.jatuhTempo)),
        escapeCsvCell(p.keterangan || "-"),
      ];
    });

    const totalRow = [
      "",
      "",
      "TOTAL",
      "",
      `${filteredPayments.length} transaksi`,
      escapeCsvCell(sumTagihan),
      escapeCsvCell(sumBayar),
      escapeCsvCell(sumSisa),
      "",
      "",
      "",
      "",
    ];

    const csvContent =
      "\uFEFF" +
      [
        headers.join(delimiter),
        ...rows.map((r) => r.join(delimiter)),
        totalRow.join(delimiter),
      ].join("\r\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    const periodLabel =
      selectedBulan === "semua"
        ? `tahun-${selectedTahun}`
        : `${NAMA_BULAN[Number(selectedBulan) - 1]?.toLowerCase()}-${selectedTahun}`;

    link.href = url;
    link.download = `laporan-kosuntai-${periodLabel}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    toast.success("File CSV laporan berhasil diunduh (siap buka di Excel).");
  }

  return (
    <div className="space-y-6">
      {/* Header & Filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">
            Laporan Keuangan
          </h1>
          <p className="mt-0.5 text-xs text-slate-500">
            Rekap pemasukan sewa bulanan, mingguan, dan harian beserta ekspor CSV.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Select value={selectedBulan} onValueChange={setSelectedBulan}>
            <SelectTrigger className="w-[140px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="semua">Semua Bulan</SelectItem>
              {NAMA_BULAN.map((nama, idx) => (
                <SelectItem key={nama} value={String(idx + 1)}>
                  {nama}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select
            value={String(selectedTahun)}
            onValueChange={(v) => setSelectedTahun(Number(v))}
          >
            <SelectTrigger className="w-[110px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {tahunOptions.map((y) => (
                <SelectItem key={y} value={String(y)}>
                  {y}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Button
            variant="default"
            size="sm"
            onClick={handleExportExcel}
            disabled={isExportingExcel}
          >
            <FileSpreadsheet className="h-4 w-4" />
            {isExportingExcel ? "Menyiapkan..." : "Export Excel (.xlsx)"}
          </Button>

          <Button variant="outline" size="sm" onClick={handleExportCsv}>
            <Download className="h-4 w-4" />
            CSV
          </Button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="p-5">
            <p className="text-xs font-medium text-slate-500">
              Total Pemasukan
            </p>
            <p className="mt-2 text-2xl font-semibold tracking-tight text-slate-900 tabular-nums">
              {formatRupiah(summary.totalPemasukan)}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {selectedBulan === "semua"
                ? `Tahun ${selectedTahun}`
                : formatBulanTahun(Number(selectedBulan), selectedTahun)}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <p className="text-xs font-medium text-slate-500">Tagihan Lunas</p>
            <p className="mt-2 text-2xl font-semibold tracking-tight text-emerald-700 tabular-nums">
              {summary.totalLunasCount}
              <span className="text-sm font-normal text-slate-400">
                /{summary.totalTransaksi}
              </span>
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Record pembayaran lunas
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <p className="text-xs font-medium text-slate-500">
              Sisa Belum Terbayar
            </p>
            <p
              className={`mt-2 text-2xl font-semibold tracking-tight tabular-nums ${
                summary.totalPiutang > 0 ? "text-rose-600" : "text-slate-900"
              }`}
            >
              {formatRupiah(summary.totalPiutang)}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Dari record berstatus belum lunas
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Recharts BarChart */}
      <Card>
        <CardHeader className="border-b border-slate-100 pb-4">
          <CardTitle>Grafik Pemasukan Bulanan ({selectedTahun})</CardTitle>
          <CardDescription>
            Akumulasi pembayaran masuk per bulan sepanjang tahun {selectedTahun}.
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-5">
          <div className="h-[280px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={monthlyChartData}
                margin={{ top: 8, right: 12, left: 12, bottom: 0 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="#e2e8f0"
                />
                <XAxis
                  dataKey="bulan"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: "#64748b", fontSize: 12 }}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: "#64748b", fontSize: 11 }}
                  width={76}
                  tickFormatter={(value: number) =>
                    value >= 1000000
                      ? `Rp${(value / 1000000).toFixed(1)}jt`
                      : value >= 1000
                      ? `Rp${Math.round(value / 1000)}rb`
                      : `Rp${value}`
                  }
                />
                <Tooltip
                  cursor={{ fill: "#f1f5f9" }}
                  formatter={(value) => [
                    formatRupiah(Number(value ?? 0)),
                    "Pemasukan",
                  ]}
                  contentStyle={{
                    borderRadius: "8px",
                    border: "1px solid #e2e8f0",
                    boxShadow: "0 4px 12px rgba(15,23,42,0.06)",
                    fontSize: "12px",
                  }}
                />
                <Bar
                  dataKey="pemasukan"
                  fill="#4f46e5"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={40}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      {/* Detail Table */}
      <Card>
        <CardHeader className="border-b border-slate-100 pb-4">
          <CardTitle>Rincian Transaksi Periode</CardTitle>
          <CardDescription>
            {filteredPayments.length} catatan pembayaran pada periode terpilih.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          {filteredPayments.length === 0 ? (
            <div className="p-6">
              <EmptyState
                icon={BarChart3}
                title="Belum ada data transaksi pada periode ini"
                description="Pilih bulan atau tahun lain, atau catat pembayaran baru terlebih dahulu."
              />
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Kamar</TableHead>
                  <TableHead>Penghuni</TableHead>
                  <TableHead>Periode</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Jumlah Bayar</TableHead>
                  <TableHead className="hidden sm:table-cell">
                    Tgl Bayar
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredPayments.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell className="font-medium text-slate-800">
                      {item.penghuni.noKamar}
                    </TableCell>
                    <TableCell className="font-medium text-slate-900">
                      {item.penghuni.nama}
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span>{formatPembayaranPeriode(item)}</span>
                        <RentalTypeBadge tipe={item.tipePeriode} />
                      </div>
                    </TableCell>
                    <TableCell>
                      <PaymentStatusBadge status={item.statusBayar} />
                    </TableCell>
                    <TableCell className="text-right font-medium tabular-nums">
                      {formatRupiah(item.jumlahBayar)}
                    </TableCell>
                    <TableCell className="hidden text-xs text-slate-500 sm:table-cell tabular-nums">
                      {formatDate(item.tanggalBayar)}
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
