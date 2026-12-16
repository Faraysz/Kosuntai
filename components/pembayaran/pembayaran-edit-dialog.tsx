"use client";

import { useMemo, useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import {
  NAMA_BULAN,
  TIPE_SEWA_META,
  addDays,
  cn,
  formatDateInput,
  formatPembayaranPeriode,
  formatRupiah,
  parseLocalDate,
  type TipeSewaType,
} from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { CurrencyInput } from "@/components/ui/currency-input";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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
import { PaymentStatusBadge } from "@/components/status-badge";

export interface EditablePembayaranItem {
  id: string;
  tipePeriode: string;
  bulan: number;
  tahun: number;
  jumlahUnit: number;
  periodeMulai: string | null;
  periodeSelesai: string | null;
  jatuhTempo?: string;
  jumlahBayar: number;
  statusBayar: string;
  keterangan: string | null;
  tanggalBayar: string | null;
  penghuni: {
    nama: string;
    noKamar: string;
    tipeSewa: string;
    tarifBulanan: number;
  };
}

export function getExpectedPembayaranTotal(
  item: EditablePembayaranItem
): number {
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

function deriveStatus(totalPaid: number, expectedTotal: number): string {
  if (totalPaid >= expectedTotal) return "lunas";
  if (totalPaid >= Math.round(expectedTotal / 2)) return "setengah";
  if (totalPaid > 0) return "dp";
  return "belum_bayar";
}

function PembayaranEditDialogBody({
  target,
  initialMode,
  onOpenChange,
  onSuccess,
}: {
  target: EditablePembayaranItem;
  initialMode: "tambah" | "set";
  onOpenChange: (open: boolean) => void;
  onSuccess: (updated: EditablePembayaranItem) => void;
}) {
  const expectedTotal = useMemo(
    () => getExpectedPembayaranTotal(target),
    [target]
  );
  const sisaTagihan = Math.max(0, expectedTotal - target.jumlahBayar);

  const [mode, setMode] = useState<"tambah" | "set">(initialMode);
  const [tambahNominal, setTambahNominal] = useState<number>(
    sisaTagihan > 0 ? sisaTagihan : expectedTotal
  );
  const [editJumlah, setEditJumlah] = useState<number>(target.jumlahBayar);
  const [editStatus, setEditStatus] = useState<string>(target.statusBayar);
  const [editTanggal, setEditTanggal] = useState<string>(
    initialMode === "tambah"
      ? formatDateInput(new Date())
      : target.tanggalBayar
      ? formatDateInput(target.tanggalBayar)
      : formatDateInput(new Date())
  );
  const [editKeterangan, setEditKeterangan] = useState<string>(
    target.keterangan ?? ""
  );

  // Field edit periode
  const isBulanan = target.tipePeriode === "bulanan";
  const [editBulan, setEditBulan] = useState<number>(target.bulan);
  const [editTahun, setEditTahun] = useState<number>(target.tahun);
  const [editPeriodeMulai, setEditPeriodeMulai] = useState<string>(
    target.periodeMulai
      ? formatDateInput(target.periodeMulai)
      : formatDateInput(new Date(target.tahun, target.bulan - 1, 1))
  );
  const [editPeriodeSelesai, setEditPeriodeSelesai] = useState<string>(
    target.periodeSelesai
      ? formatDateInput(target.periodeSelesai)
      : formatDateInput(
          addDays(
            new Date(target.tahun, target.bulan - 1, 1),
            target.tipePeriode === "mingguan" ? 7 : 1
          )
        )
  );
  const [editJatuhTempo, setEditJatuhTempo] = useState<string>(
    target.jatuhTempo
      ? formatDateInput(target.jatuhTempo)
      : target.periodeMulai
      ? formatDateInput(target.periodeMulai)
      : formatDateInput(new Date())
  );
  const [isSaving, setIsSaving] = useState(false);

  const previewTotalAfterAdd = target.jumlahBayar + tambahNominal;
  const previewStatusAfterAdd = deriveStatus(
    previewTotalAfterAdd,
    expectedTotal
  );

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setIsSaving(true);
    try {
      const payloadBody =
        mode === "tambah"
          ? {
              mode: "tambah" as const,
              jumlahBayar: Number(tambahNominal),
              tanggalBayar: editTanggal,
              keterangan: editKeterangan,
            }
          : {
              mode: "set" as const,
              jumlahBayar: Number(editJumlah),
              statusBayar: editStatus,
              tanggalBayar: editStatus === "belum_bayar" ? null : editTanggal,
              keterangan: editKeterangan,
              jatuhTempo: editJatuhTempo,
              ...(isBulanan
                ? {
                    bulan: editBulan,
                    tahun: editTahun,
                  }
                : {
                    periodeMulai: editPeriodeMulai,
                    periodeSelesai: editPeriodeSelesai,
                  }),
            };

      const res = await fetch(`/api/pembayaran/${target.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payloadBody),
      });

      const payload = await res.json();
      if (!res.ok) {
        toast.error(payload.error || "Gagal memperbarui pembayaran.");
        return;
      }

      toast.success(
        mode === "tambah"
          ? `Pembayaran ditambahkan. Total terbayar periode ini sekarang ${formatRupiah(
              payload.pembayaran.jumlahBayar
            )}.`
          : "Catatan pembayaran berhasil diperbarui."
      );
      onOpenChange(false);
      onSuccess({
        ...target,
        ...payload.pembayaran,
        penghuni: target.penghuni,
      });
    } catch {
      toast.error("Gagal menghubungi server.");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
      <DialogHeader>
        <DialogTitle>
          {mode === "tambah"
            ? "Tambah Pelunasan / Cicilan"
            : "Edit Catatan & Periode"}
        </DialogTitle>
        <DialogDescription>
          {`${target.penghuni.nama} (Kamar ${target.penghuni.noKamar}) — ${formatPembayaranPeriode(
            target
          )}`}
        </DialogDescription>
      </DialogHeader>

      {/* Mode Switcher */}
      <div className="grid grid-cols-2 gap-1.5 rounded-lg bg-slate-100 p-1">
        <button
          type="button"
          disabled={isSaving}
          onClick={() => {
            setMode("tambah");
            setEditTanggal(formatDateInput(new Date()));
          }}
          className={cn(
            "rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer",
            mode === "tambah"
              ? "bg-white text-slate-900 shadow-xs"
              : "text-slate-600 hover:text-slate-900"
          )}
        >
          Tambah Bayar / Cicil
        </button>
        <button
          type="button"
          disabled={isSaving}
          onClick={() => setMode("set")}
          className={cn(
            "rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer",
            mode === "set"
              ? "bg-white text-slate-900 shadow-xs"
              : "text-slate-600 hover:text-slate-900"
          )}
        >
          Edit Total & Periode
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {mode === "tambah" ? (
          <>
            <div className="grid grid-cols-3 gap-2 rounded-lg border border-slate-200 bg-slate-50/70 p-3 text-xs">
              <div>
                <p className="text-slate-500">Tagihan</p>
                <p className="mt-0.5 font-semibold text-slate-900 tabular-nums">
                  {formatRupiah(expectedTotal)}
                </p>
              </div>
              <div>
                <p className="text-slate-500">Sudah Masuk</p>
                <p className="mt-0.5 font-semibold text-slate-900 tabular-nums">
                  {formatRupiah(target.jumlahBayar)}
                </p>
              </div>
              <div>
                <p className="text-slate-500">Sisa</p>
                <p className="mt-0.5 font-semibold text-amber-700 tabular-nums">
                  {formatRupiah(sisaTagihan)}
                </p>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="tambahNominal">Nominal Dibayar Kali Ini</Label>
              <CurrencyInput
                id="tambahNominal"
                value={tambahNominal}
                onValueChange={setTambahNominal}
                disabled={isSaving}
              />
              <div className="flex items-center justify-between pt-1 text-xs">
                <span className="text-slate-500">
                  Total periode menjadi{" "}
                  <strong className="text-slate-900 tabular-nums">
                    {formatRupiah(previewTotalAfterAdd)}
                  </strong>
                </span>
                <PaymentStatusBadge status={previewStatusAfterAdd} />
              </div>
            </div>
          </>
        ) : (
          <>
            {/* Edit Periode */}
            {isBulanan ? (
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>Bulan Tagihan</Label>
                  <Select
                    value={String(editBulan)}
                    onValueChange={(v) => setEditBulan(Number(v))}
                    disabled={isSaving}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {NAMA_BULAN.map((nama, idx) => (
                        <SelectItem key={nama} value={String(idx + 1)}>
                          {nama}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="editTahun">Tahun</Label>
                  <Input
                    id="editTahun"
                    type="number"
                    min={2020}
                    max={2100}
                    value={editTahun}
                    onChange={(e) => setEditTahun(Number(e.target.value))}
                    disabled={isSaving}
                  />
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="editPeriodeMulai">Tanggal Mulai</Label>
                  <Input
                    id="editPeriodeMulai"
                    type="date"
                    value={editPeriodeMulai}
                    onChange={(e) => {
                      const val = e.target.value;
                      setEditPeriodeMulai(val);
                      if (val) {
                        setEditJatuhTempo(val);
                        if (target.tipePeriode === "mingguan") {
                          setEditPeriodeSelesai(
                            formatDateInput(addDays(parseLocalDate(val), 7))
                          );
                        }
                      }
                    }}
                    disabled={isSaving}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="editPeriodeSelesai">Tanggal Selesai</Label>
                  <Input
                    id="editPeriodeSelesai"
                    type="date"
                    value={editPeriodeSelesai}
                    onChange={(e) => setEditPeriodeSelesai(e.target.value)}
                    disabled={isSaving}
                  />
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Status Pembayaran</Label>
                <Select
                  value={editStatus}
                  onValueChange={(val) => {
                    setEditStatus(val);
                    if (val === "lunas") {
                      setEditJumlah(expectedTotal);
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
                <Label htmlFor="editJumlah">Total Terbayar Periode</Label>
                <CurrencyInput
                  id="editJumlah"
                  showZero
                  value={editJumlah}
                  onValueChange={(val) => {
                    setEditJumlah(val);
                    setEditStatus(deriveStatus(val, expectedTotal));
                  }}
                  disabled={isSaving}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="editJatuhTempo">Jatuh Tempo</Label>
              <Input
                id="editJatuhTempo"
                type="date"
                value={editJatuhTempo}
                onChange={(e) => setEditJatuhTempo(e.target.value)}
                disabled={isSaving}
              />
            </div>
          </>
        )}

        {mode === "tambah" || editStatus !== "belum_bayar" ? (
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
            placeholder="Misal: DP 100rb + pelunasan 50rb tunai"
            disabled={isSaving}
          />
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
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
            ) : mode === "tambah" ? (
              "Simpan Pelunasan"
            ) : (
              "Simpan Perubahan"
            )}
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  );
}

export function PembayaranEditDialog({
  target,
  initialMode = "tambah",
  onOpenChange,
  onSuccess,
}: {
  target: EditablePembayaranItem | null;
  initialMode?: "tambah" | "set";
  onOpenChange: (open: boolean) => void;
  onSuccess: (updated: EditablePembayaranItem) => void;
}) {
  return (
    <Dialog open={Boolean(target)} onOpenChange={onOpenChange}>
      {target ? (
        <PembayaranEditDialogBody
          key={`${target.id}-${initialMode}-${target.jumlahBayar}`}
          target={target}
          initialMode={initialMode}
          onOpenChange={onOpenChange}
          onSuccess={onSuccess}
        />
      ) : null}
    </Dialog>
  );
}

export function PembayaranDeleteDialog({
  target,
  onOpenChange,
  onSuccess,
}: {
  target: EditablePembayaranItem | null;
  onOpenChange: (open: boolean) => void;
  onSuccess: (deletedId: string) => void;
}) {
  const [isDeleting, setIsDeleting] = useState(false);

  async function handleConfirmDelete() {
    if (!target) return;
    setIsDeleting(true);
    try {
      const res = await fetch(`/api/pembayaran/${target.id}`, {
        method: "DELETE",
      });
      const payload = await res.json();
      if (!res.ok) {
        toast.error(payload.error || "Gagal menghapus catatan pembayaran.");
        return;
      }
      toast.success("Catatan pembayaran berhasil dihapus.");
      const deletedId = target.id;
      onOpenChange(false);
      onSuccess(deletedId);
    } catch {
      toast.error("Gagal menghubungi server.");
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <AlertDialog open={Boolean(target)} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Hapus catatan pembayaran?</AlertDialogTitle>
          <AlertDialogDescription>
            Anda akan menghapus catatan pembayaran{" "}
            <span className="font-medium text-slate-800">
              {target?.penghuni.nama} (
              {target ? formatPembayaranPeriode(target) : ""})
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
  );
}
