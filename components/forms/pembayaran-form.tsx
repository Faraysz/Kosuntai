"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  AlertCircle,
  CalendarClock,
  CheckCircle2,
  Loader2,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";
import {
  NAMA_BULAN,
  cn,
  formatBulanTahun,
  formatDate,
  formatDateInput,
  formatRupiah,
} from "@/lib/utils";
import { PERIODE_OPTIONS, pembayaranBatchSchema } from "@/lib/validations";
import {
  generatePembayaranSchedule,
  resolveJumlahBulan,
} from "@/lib/payment-calculator";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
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
import { PaymentStatusBadge } from "@/components/status-badge";
import { Badge } from "@/components/ui/badge";

export interface PenghuniOption {
  id: string;
  nama: string;
  noKamar: string;
  tarifBulanan: number;
  tanggalMasuk: string;
  existingMonths: { bulan: number; tahun: number; statusBayar: string }[];
}

type PembayaranFormValues = z.input<typeof pembayaranBatchSchema>;

interface PembayaranFormProps {
  penghuniList: PenghuniOption[];
  defaultPenghuniId?: string;
  defaultBulan: number;
  defaultTahun: number;
}

export function PembayaranForm({
  penghuniList,
  defaultPenghuniId,
  defaultBulan,
  defaultTahun,
}: PembayaranFormProps) {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const initialPenghuniId =
    defaultPenghuniId && penghuniList.some((p) => p.id === defaultPenghuniId)
      ? defaultPenghuniId
      : penghuniList[0]?.id ?? "";

  const {
    register,
    handleSubmit,
    control,
    setValue,
    formState: { errors },
  } = useForm<PembayaranFormValues>({
    resolver: zodResolver(pembayaranBatchSchema),
    defaultValues: {
      penghuniId: initialPenghuniId,
      bulanMulai: defaultBulan,
      tahunMulai: defaultTahun,
      periodeTipe: "1",
      customBulan: 4,
      statusPilihan: "lunas",
      customAmount: penghuniList.find((p) => p.id === initialPenghuniId)?.tarifBulanan ?? 0,
      tanggalBayar: formatDateInput(new Date()),
      keterangan: "",
    },
  });

  const watched = useWatch({ control });

  const selectedPenghuni = useMemo(
    () => penghuniList.find((p) => p.id === watched.penghuniId) ?? null,
    [penghuniList, watched.penghuniId]
  );

  const previewSchedule = useMemo(() => {
    if (!selectedPenghuni) return [];
    return generatePembayaranSchedule({
      tarifBulanan: selectedPenghuni.tarifBulanan,
      bulanMulai: Number(watched.bulanMulai) || defaultBulan,
      tahunMulai: Number(watched.tahunMulai) || defaultTahun,
      periodeTipe: watched.periodeTipe || "1",
      customBulan: Number(watched.customBulan) || 1,
      statusPilihan: watched.statusPilihan || "lunas",
      customAmount: Number(watched.customAmount) || 0,
      tanggalMasuk: new Date(selectedPenghuni.tanggalMasuk),
      tanggalBayar: watched.tanggalBayar
        ? new Date(watched.tanggalBayar)
        : new Date(),
      keterangan: watched.keterangan,
    });
  }, [selectedPenghuni, watched, defaultBulan, defaultTahun]);

  const conflictKeys = useMemo(() => {
    if (!selectedPenghuni) return new Set<string>();
    return new Set(
      selectedPenghuni.existingMonths.map((m) => `${m.tahun}-${m.bulan}`)
    );
  }, [selectedPenghuni]);

  const conflictsInPreview = useMemo(() => {
    return previewSchedule.filter((item) =>
      conflictKeys.has(`${item.tahun}-${item.bulan}`)
    );
  }, [previewSchedule, conflictKeys]);

  const totalNominalPreview = useMemo(
    () => previewSchedule.reduce((sum, item) => sum + item.jumlahBayar, 0),
    [previewSchedule]
  );

  const jumlahBulan = resolveJumlahBulan(
    watched.periodeTipe || "1",
    Number(watched.customBulan)
  );

  const tahunOptions = useMemo(() => {
    const base = defaultTahun;
    return [base - 1, base, base + 1, base + 2];
  }, [defaultTahun]);

  async function onSubmit(values: PembayaranFormValues) {
    if (conflictsInPreview.length > 0) {
      toast.error(
        `Terdapat ${conflictsInPreview.length} bulan yang sudah tercatat sebelumnya. Ubah bulan mulai atau kelola dari daftar pembayaran.`
      );
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch("/api/pembayaran", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });

      const payload = await res.json();
      if (!res.ok) {
        toast.error(payload.error || "Gagal menyimpan pembayaran.");
        return;
      }

      toast.success(
        `${payload.count} record pembayaran berhasil dicatat untuk ${selectedPenghuni?.nama}!`
      );
      router.push("/pembayaran");
      router.refresh();
    } catch {
      toast.error("Gagal menghubungi server. Coba lagi.");
    } finally {
      setIsSubmitting(false);
    }
  }

  if (penghuniList.length === 0) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center py-12 text-center">
          <p className="text-sm font-semibold text-slate-900">
            Belum ada penghuni aktif
          </p>
          <p className="mt-1 max-w-sm text-xs text-slate-500">
            Tambahkan penghuni kos terlebih dahulu sebelum mencatat pembayaran.
          </p>
          <Button asChild size="sm" className="mt-4">
            <Link href="/penghuni">Ke Halaman Penghuni</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="grid gap-6 lg:grid-cols-5">
      {/* Left: Form */}
      <Card className="lg:col-span-3">
        <CardHeader className="border-b border-slate-100 pb-4">
          <CardTitle>Detail Pembayaran</CardTitle>
          <CardDescription>
            Mendukung pembayaran fleksibel: setengah, DP/custom, hingga paket 1 tahun dengan auto-generate record bulanan.
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-5">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            {/* Penghuni */}
            <div className="space-y-1.5">
              <Label>Penghuni</Label>
              <Select
                value={watched.penghuniId}
                onValueChange={(val) => {
                  setValue("penghuniId", val, { shouldValidate: true });
                  const found = penghuniList.find((p) => p.id === val);
                  if (found) {
                    setValue("customAmount", Math.round(found.tarifBulanan / 2));
                  }
                }}
                disabled={isSubmitting}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Pilih penghuni kos" />
                </SelectTrigger>
                <SelectContent>
                  {penghuniList.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      Kamar {p.noKamar} — {p.nama} ({formatRupiah(p.tarifBulanan)}
                      /bln)
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.penghuniId ? (
                <p className="text-xs text-rose-600">
                  {errors.penghuniId.message}
                </p>
              ) : null}
            </div>

            {/* Bulan & Tahun Mulai */}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Mulai Bulan</Label>
                <Select
                  value={String(watched.bulanMulai)}
                  onValueChange={(val) =>
                    setValue("bulanMulai", Number(val), { shouldValidate: true })
                  }
                  disabled={isSubmitting}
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
                <Label>Tahun</Label>
                <Select
                  value={String(watched.tahunMulai)}
                  onValueChange={(val) =>
                    setValue("tahunMulai", Number(val), { shouldValidate: true })
                  }
                  disabled={isSubmitting}
                >
                  <SelectTrigger>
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
              </div>
            </div>

            {/* Pilihan Periode */}
            <div className="space-y-2">
              <Label>Periode Pembayaran</Label>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {PERIODE_OPTIONS.map((opt) => {
                  const selected = watched.periodeTipe === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      disabled={isSubmitting}
                      onClick={() =>
                        setValue("periodeTipe", opt.value, {
                          shouldValidate: true,
                        })
                      }
                      className={cn(
                        "rounded-lg border px-3 py-2 text-left text-xs font-medium transition-all cursor-pointer",
                        selected
                          ? "border-indigo-600 bg-indigo-50 text-indigo-700 ring-1 ring-indigo-600"
                          : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                      )}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>

              {watched.periodeTipe === "custom" ? (
                <div className="mt-2 space-y-1.5">
                  <Label htmlFor="customBulan">Jumlah Bulan (1–36)</Label>
                  <Input
                    id="customBulan"
                    type="number"
                    min={1}
                    max={36}
                    disabled={isSubmitting}
                    {...register("customBulan")}
                  />
                  {errors.customBulan ? (
                    <p className="text-xs text-rose-600">
                      {errors.customBulan.message}
                    </p>
                  ) : null}
                </div>
              ) : null}
            </div>

            {/* Pilihan Status */}
            <div className="space-y-2">
              <Label>Metode / Status Pembayaran</Label>
              <div className="grid gap-2 sm:grid-cols-3">
                {[
                  {
                    value: "lunas" as const,
                    title: "Lunas",
                    desc: `Penuh ${jumlahBulan} bln`,
                  },
                  {
                    value: "setengah" as const,
                    title: "DP / Setengah",
                    desc: "50% bln ke-1, sisa belum",
                  },
                  {
                    value: "custom" as const,
                    title: "Custom Amount",
                    desc: "Nominal bebas",
                  },
                ].map((opt) => {
                  const selected = watched.statusPilihan === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      disabled={isSubmitting}
                      onClick={() => {
                        setValue("statusPilihan", opt.value, {
                          shouldValidate: true,
                        });
                        if (opt.value === "custom" && selectedPenghuni) {
                          setValue(
                            "customAmount",
                            Math.round(selectedPenghuni.tarifBulanan / 2)
                          );
                        }
                      }}
                      className={cn(
                        "rounded-lg border px-3 py-2.5 text-left transition-all cursor-pointer",
                        selected
                          ? "border-indigo-600 bg-indigo-50 ring-1 ring-indigo-600"
                          : "border-slate-200 bg-white hover:bg-slate-50"
                      )}
                    >
                      <div
                        className={cn(
                          "text-xs font-semibold",
                          selected ? "text-indigo-700" : "text-slate-900"
                        )}
                      >
                        {opt.title}
                      </div>
                      <div className="mt-0.5 text-[11px] text-slate-500">
                        {opt.desc}
                      </div>
                    </button>
                  );
                })}
              </div>

              {watched.statusPilihan === "custom" ? (
                <div className="mt-2 space-y-1.5">
                  <Label htmlFor="customAmount">Nominal yang Dibayar (Rp)</Label>
                  <Input
                    id="customAmount"
                    type="number"
                    min={1000}
                    step={50000}
                    disabled={isSubmitting}
                    {...register("customAmount")}
                  />
                  {errors.customAmount ? (
                    <p className="text-xs text-rose-600">
                      {errors.customAmount.message}
                    </p>
                  ) : null}
                </div>
              ) : null}
            </div>

            {/* Tanggal Bayar & Keterangan */}
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="tanggalBayar">Tanggal Bayar</Label>
                <Input
                  id="tanggalBayar"
                  type="date"
                  disabled={isSubmitting}
                  {...register("tanggalBayar")}
                />
                {errors.tanggalBayar ? (
                  <p className="text-xs text-rose-600">
                    {errors.tanggalBayar.message}
                  </p>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="keterangan">Keterangan (Opsional)</Label>
                <Textarea
                  id="keterangan"
                  rows={2}
                  placeholder="Transfer BCA / tunai / termasuk iuran sampah..."
                  className="min-h-[38px]"
                  disabled={isSubmitting}
                  {...register("keterangan")}
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => router.back()}
                disabled={isSubmitting}
              >
                Batal
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting || conflictsInPreview.length > 0}
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Menyimpan {previewSchedule.length} record...
                  </>
                ) : (
                  <>Simpan ({previewSchedule.length} Record)</>
                )}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Right: Live Auto-Generate Preview */}
      <Card className="lg:col-span-2 h-fit">
        <CardHeader className="border-b border-slate-100 pb-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <Sparkles className="h-4 w-4 text-indigo-600" />
              <CardTitle>Pratinjau Otomatis</CardTitle>
            </div>
            <Badge variant="default" className="tabular-nums">
              {previewSchedule.length} bulan
            </Badge>
          </div>
          <CardDescription>
            Record pembayaran yang akan dibuat otomatis ke database.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 pt-4">
          {conflictsInPreview.length > 0 ? (
            <div className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <div>
                <p className="font-semibold">Terdeteksi Potensi Tagihan Ganda</p>
                <p className="mt-0.5">
                  Bulan{" "}
                  {conflictsInPreview
                    .map((c) => formatBulanTahun(c.bulan, c.tahun))
                    .join(", ")}{" "}
                  sudah tercatat untuk penghuni ini. Pilih bulan mulai berikutnya atau perbarui dari halaman Pembayaran.
                </p>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50/70 p-2.5 text-xs text-emerald-700">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>Bebas duplikasi. Siap menyimpan {previewSchedule.length} record.</span>
            </div>
          )}

          <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>Total Diterima Sekarang</span>
              <span className="font-medium text-slate-700">
                Tarif {selectedPenghuni ? formatRupiah(selectedPenghuni.tarifBulanan) : "—"}/bln
              </span>
            </div>
            <p className="mt-1 text-xl font-semibold text-slate-900 tabular-nums">
              {formatRupiah(totalNominalPreview)}
            </p>
          </div>

          <div className="max-h-[360px] space-y-2 overflow-y-auto pr-1">
            {previewSchedule.map((item, idx) => {
              const isConflict = conflictKeys.has(`${item.tahun}-${item.bulan}`);
              return (
                <div
                  key={`${item.tahun}-${item.bulan}-${idx}`}
                  className={cn(
                    "flex items-center justify-between rounded-lg border px-3 py-2.5 text-xs",
                    isConflict
                      ? "border-rose-300 bg-rose-50/80"
                      : "border-slate-200 bg-white"
                  )}
                >
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-slate-900">
                        {formatBulanTahun(item.bulan, item.tahun)}
                      </span>
                      {isConflict ? (
                        <Badge variant="destructive" className="text-[10px] px-1.5 py-0">
                          Sudah Ada
                        </Badge>
                      ) : null}
                    </div>
                    <div className="flex items-center gap-1 text-[11px] text-slate-500 tabular-nums">
                      <CalendarClock className="h-3 w-3" />
                      Jatuh tempo {formatDate(item.jatuhTempo)}
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <span className="font-semibold text-slate-900 tabular-nums">
                      {formatRupiah(item.jumlahBayar)}
                    </span>
                    <PaymentStatusBadge status={item.statusBayar} />
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
