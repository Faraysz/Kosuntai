"use client";

import { startTransition, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Plus,
  Search,
  CheckCircle2,
  Trash2,
  Receipt,
  Pencil,
  Printer,
  MessageCircle,
} from "lucide-react";
import {
  NAMA_BULAN,
  buildWhatsAppTagihanUrl,
  formatDate,
  formatPembayaranPeriode,
  formatRupiah,
} from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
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
import {
  PembayaranDeleteDialog,
  PembayaranEditDialog,
  getExpectedPembayaranTotal,
  type EditablePembayaranItem,
} from "@/components/pembayaran/pembayaran-edit-dialog";

export interface PembayaranListItem extends EditablePembayaranItem {
  penghuniId: string;
  jatuhTempo: string;
  penghuni: {
    id: string;
    nama: string;
    noKamar: string;
    noHp?: string;
    tipeSewa: string;
    tarifBulanan: number;
  };
}

export function PembayaranManager({
  initialData,
  initialPenghuniFilter,
  kosName,
}: {
  initialData: PembayaranListItem[];
  initialPenghuniFilter?: string;
  kosName?: string | null;
}) {
  const router = useRouter();
  const [items, setItems] = useState<PembayaranListItem[]>(initialData);
  const [prevInitialData, setPrevInitialData] = useState(initialData);
  if (initialData !== prevInitialData) {
    setPrevInitialData(initialData);
    setItems(initialData);
  }

  const [search, setSearch] = useState("");
  const [tipeFilter, setTipeFilter] = useState("semua");
  const [bulanFilter, setBulanFilter] = useState("semua");
  const [tahunFilter, setTahunFilter] = useState("semua");
  const [statusFilter, setStatusFilter] = useState("semua");
  const [penghuniFilter, setPenghuniFilter] = useState(
    initialPenghuniFilter || "semua"
  );

  const [editTarget, setEditTarget] = useState<EditablePembayaranItem | null>(
    null
  );
  const [editMode, setEditMode] = useState<"tambah" | "set">("tambah");
  const [deleteTarget, setDeleteTarget] =
    useState<EditablePembayaranItem | null>(null);

  const tahunOptions = useMemo(() => {
    const set = new Set<number>();
    items.forEach((p) => set.add(p.tahun));
    return Array.from(set).sort((a, b) => b - a);
  }, [items]);

  const penghuniOptions = useMemo(() => {
    const map = new Map<string, { id: string; nama: string; noKamar: string }>();
    items.forEach((item) => {
      if (!map.has(item.penghuni.id)) {
        map.set(item.penghuni.id, item.penghuni);
      }
    });
    return Array.from(map.values()).sort((a, b) =>
      a.noKamar.localeCompare(b.noKamar)
    );
  }, [items]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (tipeFilter !== "semua" && item.tipePeriode !== tipeFilter) {
        return false;
      }
      if (bulanFilter !== "semua" && item.bulan !== Number(bulanFilter)) {
        return false;
      }
      if (tahunFilter !== "semua" && item.tahun !== Number(tahunFilter)) {
        return false;
      }
      if (statusFilter !== "semua" && item.statusBayar !== statusFilter) {
        return false;
      }
      if (penghuniFilter !== "semua" && item.penghuniId !== penghuniFilter) {
        return false;
      }
      if (
        q &&
        !item.penghuni.nama.toLowerCase().includes(q) &&
        !item.penghuni.noKamar.toLowerCase().includes(q) &&
        !(item.keterangan ?? "").toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [
    items,
    search,
    tipeFilter,
    bulanFilter,
    tahunFilter,
    statusFilter,
    penghuniFilter,
  ]);

  const totalFiltered = useMemo(
    () => filtered.reduce((sum, item) => sum + item.jumlahBayar, 0),
    [filtered]
  );

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">
            Riwayat & Tagihan Pembayaran
          </h1>
          <p className="mt-0.5 text-xs text-slate-500">
            Pantau pembayaran bulanan, mingguan, dan harian beserta tambah pelunasan/cicilan.
          </p>
        </div>
        <Button asChild size="sm">
          <Link href="/pembayaran/baru">
            <Plus className="h-4 w-4" />
            Catat Pembayaran Baru
          </Link>
        </Button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="relative min-w-[200px] flex-1 sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <Input
            placeholder="Cari penghuni, kamar, catatan..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>

        <Select value={tipeFilter} onValueChange={setTipeFilter}>
          <SelectTrigger className="w-[130px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="semua">Semua Tipe</SelectItem>
            <SelectItem value="bulanan">Bulanan</SelectItem>
            <SelectItem value="mingguan">Mingguan</SelectItem>
            <SelectItem value="harian">Harian</SelectItem>
          </SelectContent>
        </Select>

        <Select value={penghuniFilter} onValueChange={setPenghuniFilter}>
          <SelectTrigger className="w-[170px]">
            <SelectValue placeholder="Semua Penghuni" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="semua">Semua Penghuni</SelectItem>
            {penghuniOptions.map((p) => (
              <SelectItem key={p.id} value={p.id}>
                Kamar {p.noKamar} — {p.nama}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={bulanFilter} onValueChange={setBulanFilter}>
          <SelectTrigger className="w-[130px]">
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

        <Select value={tahunFilter} onValueChange={setTahunFilter}>
          <SelectTrigger className="w-[115px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="semua">Semua Thn</SelectItem>
            {tahunOptions.map((y) => (
              <SelectItem key={y} value={String(y)}>
                {y}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-[140px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="semua">Semua Status</SelectItem>
            <SelectItem value="lunas">Lunas</SelectItem>
            <SelectItem value="setengah">Setengah</SelectItem>
            <SelectItem value="dp">DP / Sebagian</SelectItem>
            <SelectItem value="belum_bayar">Belum Bayar</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Summary bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs">
        <span className="text-slate-500">
          Menampilkan{" "}
          <strong className="font-semibold text-slate-900 tabular-nums">
            {filtered.length}
          </strong>{" "}
          catatan pembayaran
        </span>
        <span className="text-slate-500">
          Total Terbayar:{" "}
          <strong className="font-semibold text-slate-900 tabular-nums">
            {formatRupiah(totalFiltered)}
          </strong>
        </span>
      </div>

      {/* Table */}
      <Card>
        <CardContent className="p-0">
          {filtered.length === 0 ? (
            <div className="p-6">
              <EmptyState
                icon={Receipt}
                title={
                  items.length === 0
                    ? "Belum ada catatan pembayaran"
                    : "Tidak ada pembayaran yang sesuai filter"
                }
                description={
                  items.length === 0
                    ? "Catat pembayaran kos pertama (harian, mingguan, bulanan, atau DP) untuk mulai melacak pemasukan."
                    : "Ubah filter tipe, bulan, tahun, atau status untuk melihat transaksi lainnya."
                }
                action={
                  items.length === 0 ? (
                    <Button asChild size="sm">
                      <Link href="/pembayaran/baru">
                        <Plus className="h-4 w-4" />
                        Catat Pembayaran Baru
                      </Link>
                    </Button>
                  ) : (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setSearch("");
                        setTipeFilter("semua");
                        setBulanFilter("semua");
                        setTahunFilter("semua");
                        setStatusFilter("semua");
                        setPenghuniFilter("semua");
                      }}
                    >
                      Reset Filter
                    </Button>
                  )
                }
              />
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Penghuni</TableHead>
                  <TableHead>Periode</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Jumlah</TableHead>
                  <TableHead className="hidden md:table-cell">
                    Tgl Bayar
                  </TableHead>
                  <TableHead className="hidden lg:table-cell">
                    Jatuh Tempo
                  </TableHead>
                  <TableHead className="hidden xl:table-cell">
                    Keterangan
                  </TableHead>
                  <TableHead className="text-right">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((item) => {
                  const expectedTotal = getExpectedPembayaranTotal(item);
                  const sisa = Math.max(0, expectedTotal - item.jumlahBayar);
                  const waUrl =
                    item.statusBayar !== "lunas" && item.penghuni.noHp
                      ? buildWhatsAppTagihanUrl({
                          noHp: item.penghuni.noHp,
                          nama: item.penghuni.nama,
                          noKamar: item.penghuni.noKamar,
                          kosName,
                          periodeLabel: formatPembayaranPeriode(item),
                          totalTagihan: expectedTotal,
                          sudahDibayar: item.jumlahBayar,
                          sisaTagihan: sisa,
                          jatuhTempo: item.jatuhTempo,
                        })
                      : null;
                  return (
                    <TableRow key={item.id}>
                      <TableCell className="whitespace-nowrap">
                        <Link
                          href={`/penghuni/${item.penghuni.id}`}
                          className="font-medium text-slate-900 hover:text-indigo-600"
                        >
                          {item.penghuni.nama}
                        </Link>
                        <p className="text-xs text-slate-500">
                          Kamar {item.penghuni.noKamar}
                        </p>
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-medium text-slate-800">
                            {formatPembayaranPeriode(item)}
                          </span>
                          <RentalTypeBadge tipe={item.tipePeriode} />
                        </div>
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        <PaymentStatusBadge status={item.statusBayar} />
                      </TableCell>
                      <TableCell className="text-right font-medium tabular-nums whitespace-nowrap">
                        {formatRupiah(item.jumlahBayar)}
                      </TableCell>
                      <TableCell className="hidden text-xs text-slate-500 md:table-cell tabular-nums whitespace-nowrap">
                        {formatDate(item.tanggalBayar)}
                      </TableCell>
                      <TableCell className="hidden text-xs text-slate-500 lg:table-cell tabular-nums whitespace-nowrap">
                        {formatDate(item.jatuhTempo)}
                      </TableCell>
                      <TableCell className="hidden max-w-[180px] truncate text-xs text-slate-500 xl:table-cell">
                        {item.keterangan || "—"}
                      </TableCell>
                      <TableCell className="text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-0.5">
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
                              item.statusBayar === "belum_bayar"
                                ? "Cetak Invoice Tagihan"
                                : "Cetak Nota"
                            }
                          >
                            <Link href={`/pembayaran/${item.id}/nota`}>
                              <Printer className="h-4 w-4 text-indigo-600" />
                            </Link>
                          </Button>
                          {item.statusBayar !== "lunas" ? (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                setEditMode("tambah");
                                setEditTarget(item);
                              }}
                            >
                              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                              Lunasi
                            </Button>
                          ) : null}
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            title="Edit / Koreksi Pembayaran"
                            onClick={() => {
                              setEditMode("set");
                              setEditTarget(item);
                            }}
                          >
                            <Pencil className="h-4 w-4 text-slate-500" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            title="Hapus"
                            onClick={() => setDeleteTarget(item)}
                          >
                            <Trash2 className="h-4 w-4 text-rose-500" />
                          </Button>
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

      <PembayaranEditDialog
        target={editTarget}
        initialMode={editMode}
        onOpenChange={(open) => {
          if (!open) setEditTarget(null);
        }}
        onSuccess={(updated) => {
          setItems((prev) =>
            prev.map((row) =>
              row.id === updated.id
                ? {
                    ...row,
                    ...updated,
                    jatuhTempo: updated.jatuhTempo ?? row.jatuhTempo,
                    penghuni: row.penghuni,
                  }
                : row
            )
          );
          startTransition(() => {
            router.refresh();
          });
        }}
      />

      <PembayaranDeleteDialog
        target={deleteTarget}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        onSuccess={(deletedId) => {
          setItems((prev) => prev.filter((row) => row.id !== deletedId));
          startTransition(() => {
            router.refresh();
          });
        }}
      />
    </div>
  );
}
