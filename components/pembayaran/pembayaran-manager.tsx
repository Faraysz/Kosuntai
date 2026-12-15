"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Plus,
  Search,
  CheckCircle2,
  Trash2,
  Receipt,
  Pencil,
  Loader2,
} from "lucide-react";
import { toast } from "sonner";
import {
  NAMA_BULAN,
  TIPE_SEWA_META,
  formatDate,
  formatDateInput,
  formatPembayaranPeriode,
  formatRupiah,
  type TipeSewaType,
} from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { CurrencyInput } from "@/components/ui/currency-input";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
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
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  PaymentStatusBadge,
  RentalTypeBadge,
} from "@/components/status-badge";
import { EmptyState } from "@/components/empty-state";

export interface PembayaranListItem {
  id: string;
  penghuniId: string;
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

function getExpectedTotal(item: PembayaranListItem): number {
  const tipe =
    item.tipePeriode === "mingguan" || item.tipePeriode === "harian"
      ? (item.tipePeriode as TipeSewaType)
      : "bulanan";
  const unitRate =
    item.penghuni.tipeSewa === tipe
      ? item.penghuni.tarifBulanan
      : TIPE_SEWA_META[tipe].defaultTarif;
  return unitRate * (item.jumlahUnit || 1);
}

export function PembayaranManager({
  initialData,
  initialPenghuniFilter,
}: {
  initialData: PembayaranListItem[];
  initialPenghuniFilter?: string;
}) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [tipeFilter, setTipeFilter] = useState("semua");
  const [bulanFilter, setBulanFilter] = useState("semua");
  const [tahunFilter, setTahunFilter] = useState("semua");
  const [statusFilter, setStatusFilter] = useState("semua");
  const [penghuniFilter, setPenghuniFilter] = useState(
    initialPenghuniFilter || "semua"
  );

  const [editTarget, setEditTarget] = useState<PembayaranListItem | null>(null);
  const [editJumlah, setEditJumlah] = useState(0);
  const [editStatus, setEditStatus] = useState("lunas");
  const [editTanggal, setEditTanggal] = useState(formatDateInput(new Date()));
  const [editKeterangan, setEditKeterangan] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<PembayaranListItem | null>(
    null
  );
  const [isDeleting, setIsDeleting] = useState(false);

  const tahunOptions = useMemo(() => {
    const set = new Set<number>();
    initialData.forEach((p) => set.add(p.tahun));
    return Array.from(set).sort((a, b) => b - a);
  }, [initialData]);

  const penghuniOptions = useMemo(() => {
    const map = new Map<string, { id: string; nama: string; noKamar: string }>();
    initialData.forEach((item) => {
      if (!map.has(item.penghuni.id)) {
        map.set(item.penghuni.id, item.penghuni);
      }
    });
    return Array.from(map.values()).sort((a, b) =>
      a.noKamar.localeCompare(b.noKamar)
    );
  }, [initialData]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return initialData.filter((item) => {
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
    initialData,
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

  function openEditModal(item: PembayaranListItem, presetLunas = false) {
    setEditTarget(item);
    if (presetLunas) {
      setEditJumlah(getExpectedTotal(item));
      setEditStatus("lunas");
    } else {
      setEditJumlah(item.jumlahBayar);
      setEditStatus(item.statusBayar);
    }
    setEditTanggal(
      item.tanggalBayar
        ? formatDateInput(item.tanggalBayar)
        : formatDateInput(new Date())
    );
    setEditKeterangan(item.keterangan ?? "");
  }

  async function handleSaveEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editTarget) return;

    setIsSaving(true);
    try {
      const res = await fetch(`/api/pembayaran/${editTarget.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jumlahBayar: Number(editJumlah),
          statusBayar: editStatus,
          tanggalBayar: editStatus === "belum_bayar" ? null : editTanggal,
          keterangan: editKeterangan,
        }),
      });

      const payload = await res.json();
      if (!res.ok) {
        toast.error(payload.error || "Gagal memperbarui pembayaran.");
        return;
      }

      toast.success("Status pembayaran berhasil diperbarui.");
      setEditTarget(null);
      router.refresh();
    } catch {
      toast.error("Gagal menghubungi server.");
    } finally {
      setIsSaving(false);
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      const res = await fetch(`/api/pembayaran/${deleteTarget.id}`, {
        method: "DELETE",
      });
      const payload = await res.json();
      if (!res.ok) {
        toast.error(payload.error || "Gagal menghapus catatan pembayaran.");
        return;
      }
      toast.success("Catatan pembayaran berhasil dihapus.");
      setDeleteTarget(null);
      router.refresh();
    } catch {
      toast.error("Gagal menghubungi server.");
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">
            Riwayat & Tagihan Pembayaran
          </h1>
          <p className="mt-0.5 text-xs text-slate-500">
            Pantau pembayaran bulanan, mingguan, dan harian beserta pelunasan DP/setengah.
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
                  initialData.length === 0
                    ? "Belum ada catatan pembayaran"
                    : "Tidak ada pembayaran yang sesuai filter"
                }
                description={
                  initialData.length === 0
                    ? "Catat pembayaran kos pertama (harian, mingguan, bulanan, atau DP) untuk mulai melacak pemasukan."
                    : "Ubah filter tipe, bulan, tahun, atau status untuk melihat transaksi lainnya."
                }
                action={
                  initialData.length === 0 ? (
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
                {filtered.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell>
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
                    <TableCell>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-medium text-slate-800">
                          {formatPembayaranPeriode(item)}
                        </span>
                        <RentalTypeBadge tipe={item.tipePeriode} />
                      </div>
                    </TableCell>
                    <TableCell>
                      <PaymentStatusBadge status={item.statusBayar} />
                    </TableCell>
                    <TableCell className="text-right font-medium tabular-nums">
                      {formatRupiah(item.jumlahBayar)}
                    </TableCell>
                    <TableCell className="hidden text-xs text-slate-500 md:table-cell tabular-nums">
                      {formatDate(item.tanggalBayar)}
                    </TableCell>
                    <TableCell className="hidden text-xs text-slate-500 lg:table-cell tabular-nums">
                      {formatDate(item.jatuhTempo)}
                    </TableCell>
                    <TableCell className="hidden max-w-[200px] truncate text-xs text-slate-500 xl:table-cell">
                      {item.keterangan || "—"}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="inline-flex items-center justify-end gap-1">
                        {item.statusBayar !== "lunas" ? (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => openEditModal(item, true)}
                          >
                            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                            Lunasi
                          </Button>
                        ) : null}
                        <Button
                          variant="ghost"
                          size="icon"
                          title="Edit Pembayaran"
                          onClick={() => openEditModal(item, false)}
                        >
                          <Pencil className="h-4 w-4 text-slate-500" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          title="Hapus"
                          onClick={() => setDeleteTarget(item)}
                        >
                          <Trash2 className="h-4 w-4 text-rose-500" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Edit / Lunasi Modal */}
      <Dialog
        open={Boolean(editTarget)}
        onOpenChange={(open) => {
          if (!open) setEditTarget(null);
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Perbarui Pembayaran</DialogTitle>
            <DialogDescription>
              {editTarget
                ? `${editTarget.penghuni.nama} (Kamar ${editTarget.penghuni.noKamar}) — ${formatPembayaranPeriode(editTarget)}`
                : ""}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSaveEdit} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Status Pembayaran</Label>
                <Select
                  value={editStatus}
                  onValueChange={(val) => {
                    setEditStatus(val);
                    if (val === "lunas" && editTarget) {
                      setEditJumlah(getExpectedTotal(editTarget));
                    } else if (val === "belum_bayar") {
                      setEditJumlah(0);
                    }
                  }}
                  disabled={isSaving}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="lunas">Lunas</SelectItem>
                    <SelectItem value="setengah">Setengah</SelectItem>
                    <SelectItem value="dp">DP / Sebagian</SelectItem>
                    <SelectItem value="belum_bayar">Belum Bayar</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="editJumlah">Total Terbayar</Label>
                <CurrencyInput
                  id="editJumlah"
                  showZero
                  value={editJumlah}
                  onValueChange={setEditJumlah}
                  disabled={isSaving}
                />
              </div>
            </div>

            {editStatus !== "belum_bayar" ? (
              <div className="space-y-1.5">
                <Label htmlFor="editTanggal">Tanggal Bayar</Label>
                <Input
                  id="editTanggal"
                  type="date"
                  value={editTanggal}
                  onChange={(e) => setEditTanggal(e.target.value)}
                  disabled={isSaving}
                />
              </div>
            ) : null}

            <div className="space-y-1.5">
              <Label htmlFor="editKeterangan">Keterangan</Label>
              <Textarea
                id="editKeterangan"
                value={editKeterangan}
                onChange={(e) => setEditKeterangan(e.target.value)}
                disabled={isSaving}
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setEditTarget(null)}
                disabled={isSaving}
              >
                Batal
              </Button>
              <Button type="submit" disabled={isSaving}>
                {isSaving ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Menyimpan...
                  </>
                ) : (
                  "Simpan Perubahan"
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus catatan pembayaran?</AlertDialogTitle>
            <AlertDialogDescription>
              Anda akan menghapus catatan pembayaran{" "}
              <span className="font-medium text-slate-800">
                {deleteTarget?.penghuni.nama} (
                {deleteTarget ? formatPembayaranPeriode(deleteTarget) : ""})
              </span>
              . Tindakan ini tidak dapat dibatalkan.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Batal</AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault();
                handleConfirmDelete();
              }}
              disabled={isDeleting}
            >
              {isDeleting ? "Menghapus..." : "Ya, Hapus"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
