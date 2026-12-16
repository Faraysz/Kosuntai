"use client";

import { startTransition, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  Eye,
  Users,
  Phone,
  Receipt,
  RotateCcw,
  LogOut,
} from "lucide-react";
import { toast } from "sonner";
import {
  formatDate,
  formatRupiah,
  getInitials,
  getTipeSewaMeta,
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
  PenghuniFormDialog,
  type PenghuniFormInitialData,
  type SavedPenghuniPayload,
} from "@/components/forms/penghuni-form";
import {
  PaymentStatusBadge,
  RentalTypeBadge,
  ResidentStatusBadge,
} from "@/components/status-badge";
import { EmptyState } from "@/components/empty-state";

export interface PenghuniListItem {
  id: string;
  nama: string;
  noKamar: string;
  noHp: string;
  tipeSewa: string;
  tarifBulanan: number;
  tanggalMasuk: string;
  status: string;
  currentMonthStatus: string;
  totalRiwayat: number;
}

export function PenghuniManager({
  initialData,
}: {
  initialData: PenghuniListItem[];
}) {
  const router = useRouter();
  const [items, setItems] = useState<PenghuniListItem[]>(initialData);
  const [prevInitialData, setPrevInitialData] = useState(initialData);
  if (initialData !== prevInitialData) {
    setPrevInitialData(initialData);
    setItems(initialData);
  }

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("aktif");
  const [tipeFilter, setTipeFilter] = useState("semua");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingItem, setEditingItem] =
    useState<PenghuniFormInitialData | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<PenghuniListItem | null>(
    null
  );
  const [isDeleting, setIsDeleting] = useState(false);
  const [statusUpdatingId, setStatusUpdatingId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      const matchStatus =
        statusFilter === "semua" || item.status === statusFilter;
      const matchTipe =
        tipeFilter === "semua" || item.tipeSewa === tipeFilter;
      const matchSearch =
        !q ||
        item.nama.toLowerCase().includes(q) ||
        item.noKamar.toLowerCase().includes(q) ||
        item.noHp.toLowerCase().includes(q);
      return matchStatus && matchTipe && matchSearch;
    });
  }, [items, search, statusFilter, tipeFilter]);

  function openCreateDialog() {
    setEditingItem(null);
    setDialogOpen(true);
  }

  function openEditDialog(item: PenghuniListItem) {
    setEditingItem({
      id: item.id,
      nama: item.nama,
      noKamar: item.noKamar,
      noHp: item.noHp,
      tipeSewa: item.tipeSewa,
      tarifBulanan: item.tarifBulanan,
      tanggalMasuk: item.tanggalMasuk,
      status: item.status,
    });
    setDialogOpen(true);
  }

  async function handleQuickStatus(
    item: PenghuniListItem,
    nextStatus: "aktif" | "keluar"
  ) {
    setStatusUpdatingId(item.id);
    try {
      const res = await fetch(`/api/penghuni/${item.id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });

      const payload = await res.json();
      if (!res.ok) {
        toast.error(payload.error || "Gagal mengubah status penghuni.");
        if (res.status === 409 && nextStatus === "aktif") {
          openEditDialog(item);
        }
        return;
      }

      if (nextStatus === "aktif") {
        toast.success(
          `${item.nama} diaktifkan kembali — silakan catat sewa baru.`
        );
        router.push(`/pembayaran/baru?penghuniId=${item.id}`);
      } else {
        toast.success(`${item.nama} ditandai keluar.`);
        setItems((prev) =>
          prev.map((row) =>
            row.id === item.id ? { ...row, status: "keluar" } : row
          )
        );
        startTransition(() => {
          router.refresh();
        });
      }
    } catch {
      toast.error("Gagal menghubungi server.");
    } finally {
      setStatusUpdatingId(null);
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      const res = await fetch(`/api/penghuni/${deleteTarget.id}`, {
        method: "DELETE",
      });
      const payload = await res.json();
      if (!res.ok) {
        toast.error(payload.error || "Gagal menghapus penghuni.");
        return;
      }
      const deletedId = deleteTarget.id;
      toast.success(`Penghuni ${deleteTarget.nama} berhasil dihapus.`);
      setDeleteTarget(null);
      setItems((prev) => prev.filter((row) => row.id !== deletedId));
      startTransition(() => {
        router.refresh();
      });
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
            Manajemen Penghuni
          </h1>
          <p className="mt-0.5 text-xs text-slate-500">
            Kelola kamar bulanan, mingguan (Rp 150rb/mgg), dan harian (Rp 35rb/hari) beserta riwayat pembayarannya.
          </p>
        </div>
        <Button size="sm" onClick={openCreateDialog}>
          <Plus className="h-4 w-4" />
          Tambah Penghuni
        </Button>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <Input
            placeholder="Cari nama, no. kamar, atau HP..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Select value={tipeFilter} onValueChange={setTipeFilter}>
            <SelectTrigger className="w-[140px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="semua">Semua Tipe</SelectItem>
              <SelectItem value="bulanan">Bulanan</SelectItem>
              <SelectItem value="mingguan">Mingguan</SelectItem>
              <SelectItem value="harian">Harian</SelectItem>
            </SelectContent>
          </Select>

          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-[140px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="semua">Semua Status</SelectItem>
              <SelectItem value="aktif">Aktif</SelectItem>
              <SelectItem value="keluar">Keluar</SelectItem>
            </SelectContent>
          </Select>

          <span className="text-xs text-slate-500 tabular-nums">
            {filtered.length} penghuni
          </span>
        </div>
      </div>

      {/* Table */}
      <Card>
        <CardContent className="p-0">
          {filtered.length === 0 ? (
            <div className="p-6">
              <EmptyState
                icon={Users}
                title={
                  items.length === 0
                    ? "Belum ada penghuni terdaftar"
                    : "Tidak ada penghuni yang cocok"
                }
                description={
                  items.length === 0
                    ? "Tambahkan penghuni kos pertama Anda (bulanan, mingguan, atau harian)."
                    : "Coba ubah kata kunci pencarian atau filter."
                }
                action={
                  initialData.length === 0 ? (
                    <Button size="sm" onClick={openCreateDialog}>
                      <Plus className="h-4 w-4" />
                      Tambah Penghuni
                    </Button>
                  ) : (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setSearch("");
                        setStatusFilter("semua");
                        setTipeFilter("semua");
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
                  <TableHead>Kamar</TableHead>
                  <TableHead>Penghuni</TableHead>
                  <TableHead>Tipe</TableHead>
                  <TableHead className="text-right">Tarif</TableHead>
                  <TableHead className="hidden xl:table-cell">
                    Tgl Masuk
                  </TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="hidden sm:table-cell">
                    Pembayaran
                  </TableHead>
                  <TableHead className="text-right">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((item) => {
                  const tipeMeta = getTipeSewaMeta(item.tipeSewa);
                  return (
                    <TableRow key={item.id}>
                      <TableCell className="whitespace-nowrap">
                        <span className="inline-flex min-w-[2.25rem] items-center justify-center rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs font-semibold text-slate-800">
                          {item.noKamar}
                        </span>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2.5 min-w-[170px]">
                          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-[11px] font-semibold text-indigo-700">
                            {getInitials(item.nama)}
                          </div>
                          <div className="min-w-0">
                            <Link
                              href={`/penghuni/${item.id}`}
                              className="block truncate font-medium text-slate-900 hover:text-indigo-600"
                            >
                              {item.nama}
                            </Link>
                            <span className="inline-flex items-center gap-1 text-[11px] text-slate-400 tabular-nums">
                              <Phone className="h-2.5 w-2.5 shrink-0" />
                              {item.noHp} · {item.totalRiwayat} riwayat
                            </span>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        <RentalTypeBadge tipe={item.tipeSewa} />
                      </TableCell>
                      <TableCell className="text-right font-medium tabular-nums whitespace-nowrap">
                        {formatRupiah(item.tarifBulanan)}
                        <span className="text-xs font-normal text-slate-400">
                          /{tipeMeta.shortUnit}
                        </span>
                      </TableCell>
                      <TableCell className="hidden text-xs text-slate-500 xl:table-cell tabular-nums whitespace-nowrap">
                        {formatDate(item.tanggalMasuk)}
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        <ResidentStatusBadge status={item.status} />
                      </TableCell>
                      <TableCell className="hidden sm:table-cell whitespace-nowrap">
                        {item.status === "aktif" ? (
                          <PaymentStatusBadge status={item.currentMonthStatus} />
                        ) : (
                          <span className="text-xs text-slate-400">—</span>
                        )}
                      </TableCell>
                      <TableCell className="text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-0.5">
                          {item.status === "aktif" ? (
                            <>
                              <Button
                                asChild
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8"
                                title="Catat Pembayaran"
                              >
                                <Link
                                  href={`/pembayaran/baru?penghuniId=${item.id}`}
                                >
                                  <Receipt className="h-4 w-4 text-indigo-600" />
                                </Link>
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8"
                                title="Tandai Keluar"
                                disabled={statusUpdatingId === item.id}
                                onClick={() =>
                                  handleQuickStatus(item, "keluar")
                                }
                              >
                                <LogOut className="h-4 w-4 text-amber-600" />
                              </Button>
                            </>
                          ) : (
                            <Button
                              variant="outline"
                              size="sm"
                              disabled={statusUpdatingId === item.id}
                              onClick={() => handleQuickStatus(item, "aktif")}
                            >
                              <RotateCcw className="h-3.5 w-3.5 text-indigo-600" />
                              Sewa Lagi
                            </Button>
                          )}
                          <Button
                            asChild
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            title="Detail & Riwayat"
                          >
                            <Link href={`/penghuni/${item.id}`}>
                              <Eye className="h-4 w-4 text-slate-500" />
                            </Link>
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            title="Edit Penghuni"
                            onClick={() => openEditDialog(item)}
                          >
                            <Pencil className="h-4 w-4 text-slate-500" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            title="Hapus Penghuni"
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

      {/* Form Dialog */}
      <PenghuniFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        initialData={editingItem}
        onSuccess={(saved: SavedPenghuniPayload, isEdit: boolean) => {
          if (isEdit) {
            setItems((prev) =>
              prev.map((row) =>
                row.id === saved.id ? { ...row, ...saved } : row
              )
            );
          } else {
            setItems((prev) => [
              ...prev,
              {
                ...saved,
                currentMonthStatus: "belum_bayar",
                totalRiwayat: 0,
              },
            ]);
          }
          startTransition(() => {
            router.refresh();
          });
        }}
      />

      {/* Confirm Delete Dialog */}
      <AlertDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus data penghuni?</AlertDialogTitle>
            <AlertDialogDescription>
              Anda akan menghapus{" "}
              <span className="font-medium text-slate-800">
                {deleteTarget?.nama} (Kamar {deleteTarget?.noKamar})
              </span>{" "}
              beserta seluruh riwayat pembayarannya. Tindakan ini tidak dapat dibatalkan.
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
