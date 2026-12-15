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
  TIPE_SEWA_META,
  cn,
  formatDate,
  formatDateInput,
  formatPembayaranPeriode,
  formatRupiah,
  getTipeSewaMeta,
  type TipeSewaType,
} from "@/lib/utils";
import {
  HARIAN_OPTIONS,
  MINGGUAN_OPTIONS,
  PERIODE_OPTIONS,
  pembayaranBatchSchema,
} from "@/lib/validations";
import {
  generatePembayaranSchedule,
  resolveJumlahUnit,
} from "@/lib/payment-calculator";
import { Button } from "@/components/ui/button";
import { CurrencyInput } from "@/components/ui/currency-input";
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
import { PaymentStatusBadge, RentalTypeBadge } from "@/components/status-badge";
import { Badge } from "@/components/ui/badge";

export interface ExistingPeriodItem {
  periodeKey: string;
  tipePeriode: string;
  bulan: number;
  tahun: number;
  jumlahUnit: number;
  periodeMulai: string | null;
  periodeSelesai: string | null;
  statusBayar: string;
}

export interface PenghuniOption {
  id: string;
  nama: string;
  noKamar: string;
  tipeSewa: string;
  tarifBulanan: number;
  tanggalMasuk: string;
  existingPeriods: ExistingPeriodItem[];
}

type PembayaranFormValues = z.input<typeof pembayaranBatchSchema>;

interface PembayaranFormProps {
  penghuniList: PenghuniOption[];
  defaultPenghuniId?: string;
  defaultBulan: number;
  defaultTahun: number;
}

function normalizeTipe(t?: string | null): TipeSewaType {
  if (t === "mingguan" || t === "harian") return t;
  return "bulanan";
}

export function PembayaranForm({
  penghuniList,
  defaultPenghuniId,
  defaultBulan,
  defaultTahun,
}: PembayaranFormProps) {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const initialPenghuni =
    (defaultPenghuniId &&
      penghuniList.find((p) => p.id === defaultPenghuniId)) ||
    penghuniList[0] ||
    null;

  const initialTipe = normalizeTipe(initialPenghuni?.tipeSewa);
  const todayStr = formatDateInput(new Date());

  const {
    register,
    handleSubmit,
    control,
    setValue,
    formState: { errors },
  } = useForm<PembayaranFormValues>({
    resolver: zodResolver(pembayaranBatchSchema),
    defaultValues: {
      penghuniId: initialPenghuni?.id ?? "",
      tipePeriode: initialTipe,
      bulanMulai: defaultBulan,
      tahunMulai: defaultTahun,
      tanggalMulai: todayStr,
      periodeTipe: "1",
      customUnit: 4,
      statusPilihan: "lunas",
      customAmount: initialPenghuni
        ? Math.round(initialPenghuni.tarifBulanan / 2)
        : 0,
      tanggalBayar: todayStr,
      keterangan: "",
    },
  });

  const watched = useWatch({ control });
  const activeTipe = normalizeTipe(watched.tipePeriode);

  const selectedPenghuni = useMemo(
    () => penghuniList.find((p) => p.id === watched.penghuniId) ?? null,
    [penghuniList, watched.penghuniId]
  );

  const activeTarifPerUnit = useMemo(() => {
    if (!selectedPenghuni) return TIPE_SEWA_META[activeTipe].defaultTarif;
    if (selectedPenghuni.tipeSewa === activeTipe) {
      return selectedPenghuni.tarifBulanan;
    }
    return TIPE_SEWA_META[activeTipe].defaultTarif;
  }, [selectedPenghuni, activeTipe]);

  const previewSchedule = useMemo(() => {
    if (!selectedPenghuni) return [];
    return generatePembayaranSchedule({
      tipePeriode: activeTipe,
      tarifPerUnit: activeTarifPerUnit,
      bulanMulai: Number(watched.bulanMulai) || defaultBulan,
      tahunMulai: Number(watched.tahunMulai) || defaultTahun,
      tanggalMulai: watched.tanggalMulai || todayStr,
      periodeTipe: watched.periodeTipe || "1",
      customUnit: Number(watched.customUnit) || 1,
      statusPilihan: watched.statusPilihan || "lunas",
      customAmount: Number(watched.customAmount) || 0,
      tanggalMasuk: new Date(selectedPenghuni.tanggalMasuk),
      tanggalBayar: watched.tanggalBayar
        ? new Date(watched.tanggalBayar)
        : new Date(),
      keterangan: watched.keterangan,
    });
  }, [
    selectedPenghuni,
    activeTipe,
    activeTarifPerUnit,
    watched,
    defaultBulan,
    defaultTahun,
    todayStr,
  ]);

  const conflictsInPreview = useMemo(() => {
    if (!selectedPenghuni) return new Set<string>();
    const conflicts = new Set<string>();
    const existingKeys = new Set(
      selectedPenghuni.existingPeriods.map((m) => m.periodeKey)
    );

    for (const item of previewSchedule) {
      if (existingKeys.has(item.periodeKey)) {
        conflicts.add(item.periodeKey);
        continue;
      }
      if (item.tipePeriode !== "bulanan" && item.periodeMulai && item.periodeSelesai) {
        const hasOverlap = selectedPenghuni.existingPeriods.some((ex) => {
          if (!ex.periodeMulai || !ex.periodeSelesai) return false;
          const exStart = new Date(ex.periodeMulai);
          const exEnd = new Date(ex.periodeSelesai);
          return exStart < item.periodeSelesai! && exEnd > item.periodeMulai!;
        });
        if (hasOverlap) {
          conflicts.add(item.periodeKey);
        }
      }
    }
    return conflicts;
  }, [selectedPenghuni, previewSchedule]);

  const totalNominalPreview = useMemo(
    () => previewSchedule.reduce((sum, item) => sum + item.jumlahBayar, 0),
    [previewSchedule]
  );

  const jumlahUnit = resolveJumlahUnit(
    activeTipe,
    watched.periodeTipe || "1",
    Number(watched.customUnit)
  );

  const tahunOptions = useMemo(() => {
    const base = defaultTahun;
    return [base - 1, base, base + 1, base + 2];
  }, [defaultTahun]);

  const tipeMeta = getTipeSewaMeta(activeTipe);

  function handleSelectPenghuni(val: string) {
    setValue("penghuniId", val, { shouldValidate: true });
    const found = penghuniList.find((p) => p.id === val);
    if (found) {
      const nextTipe = normalizeTipe(found.tipeSewa);
      setValue("tipePeriode", nextTipe, { shouldValidate: true });
      setValue("periodeTipe", "1", { shouldValidate: true });
      setValue("customAmount", Math.round(found.tarifBulanan / 2));
    }
  }

  function handleSelectTipePeriode(nextTipe: TipeSewaType) {
    setValue("tipePeriode", nextTipe, { shouldValidate: true });
    setValue("periodeTipe", "1", { shouldValidate: true });
    const tarif =
      selectedPenghuni && selectedPenghuni.tipeSewa === nextTipe
        ? selectedPenghuni.tarifBulanan
        : TIPE_SEWA_META[nextTipe].defaultTarif;
    setValue("customAmount", Math.round(tarif / 2));
  }

  async function onSubmit(values: PembayaranFormValues) {
    if (conflictsInPreview.size > 0) {
      toast.error(
        `Terdapat ${conflictsInPreview.size} periode yang bentrok atau sudah tercatat. Ubah tanggal/bulan mulai atau kelola dari daftar pembayaran.`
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

  const periodChoices =
    activeTipe === "bulanan"
      ? PERIODE_OPTIONS
      : activeTipe === "mingguan"
      ? MINGGUAN_OPTIONS
      : HARIAN_OPTIONS;

  return (
    <div className="grid gap-6 lg:grid-cols-5">
      {/* Left: Form */}
      <Card className="lg:col-span-3">
        <CardHeader className="border-b border-slate-100 pb-4">
          <CardTitle>Detail Pembayaran</CardTitle>
          <CardDescription>
            Mendukung sewa Bulanan, Mingguan (Rp 150rb/mgg), dan Harian (Rp 35rb/hr) beserta DP, setengah, hingga 1 tahun.
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-5">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            {/* Penghuni */}
            <div className="space-y-1.5">
              <Label>Penghuni</Label>
              <Select
                value={watched.penghuniId}
                onValueChange={handleSelectPenghuni}
                disabled={isSubmitting}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Pilih penghuni kos" />
                </SelectTrigger>
                <SelectContent>
                  {penghuniList.map((p) => {
                    const m = getTipeSewaMeta(p.tipeSewa);
                    return (
                      <SelectItem key={p.id} value={p.id}>
                        Kamar {p.noKamar} — {p.nama} ({m.label} ·{" "}
                        {formatRupiah(p.tarifBulanan)}/{m.shortUnit})
                      </SelectItem>
                    );
                  })}
                </SelectContent>
              </Select>
              {selectedPenghuni && selectedPenghuni.existingPeriods.length > 0 ? (
                <p className="text-[11px] text-slate-500">
                  Sewa terakhir tercatat:{" "}
                  <span className="font-medium text-slate-700">
                    {formatPembayaranPeriode(
                      selectedPenghuni.existingPeriods[0]
                    )}
                  </span>
                </p>
              ) : null}
              {errors.penghuniId ? (
                <p className="text-xs text-rose-600">
                  {errors.penghuniId.message}
                </p>
              ) : null}
            </div>

            {/* Tipe Sewa */}
            <div className="space-y-2">
              <Label>Skema Sewa</Label>
              <div className="grid grid-cols-3 gap-2">
                {(["bulanan", "mingguan", "harian"] as const).map((t) => {
                  const meta = TIPE_SEWA_META[t];
                  const selected = activeTipe === t;
                  const rate =
                    selectedPenghuni && selectedPenghuni.tipeSewa === t
                      ? selectedPenghuni.tarifBulanan
                      : meta.defaultTarif;
                  return (
                    <button
                      key={t}
                      type="button"
                      disabled={isSubmitting}
                      onClick={() => handleSelectTipePeriode(t)}
                      className={cn(
                        "rounded-lg border px-3 py-2 text-left transition-all cursor-pointer",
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
                        {meta.label}
                      </div>
                      <div className="mt-0.5 text-[11px] text-slate-500 tabular-nums">
                        {formatRupiah(rate)}/{meta.shortUnit}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Periode Mulai (Bulan+Tahun untuk Bulanan, Tanggal Check-in untuk Mingguan/Harian) */}
            {activeTipe === "bulanan" ? (
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>Mulai Bulan</Label>
                  <Select
                    value={String(watched.bulanMulai ?? defaultBulan)}
                    onValueChange={(val) =>
                      setValue("bulanMulai", Number(val), {
                        shouldValidate: true,
                      })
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
                    value={String(watched.tahunMulai ?? defaultTahun)}
                    onValueChange={(val) =>
                      setValue("tahunMulai", Number(val), {
                        shouldValidate: true,
                      })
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
            ) : (
              <div className="space-y-1.5">
                <Label htmlFor="tanggalMulai">
                  {activeTipe === "harian"
                    ? "Tanggal Check-in (Mulai Menginap)"
                    : "Tanggal Mulai Mingguan"}
                </Label>
                <Input
                  id="tanggalMulai"
                  type="date"
                  disabled={isSubmitting}
                  {...register("tanggalMulai")}
                />
                {errors.tanggalMulai ? (
                  <p className="text-xs text-rose-600">
                    {errors.tanggalMulai.message}
                  </p>
                ) : null}
              </div>
            )}

            {/* Pilihan Durasi */}
            <div className="space-y-2">
              <Label>Durasi ({tipeMeta.label})</Label>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {periodChoices.map((opt) => {
                  const selected = watched.periodeTipe === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      disabled={isSubmitting}
                      onClick={() =>
                        setValue(
                          "periodeTipe",
                          opt.value as PembayaranFormValues["periodeTipe"],
                          { shouldValidate: true }
                        )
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
                  <Label htmlFor="customUnit">
                    Jumlah {tipeMeta.unitLabel}
                  </Label>
                  <Input
                    id="customUnit"
                    type="number"
                    min={1}
                    max={activeTipe === "bulanan" ? 36 : activeTipe === "mingguan" ? 52 : 90}
                    disabled={isSubmitting}
                    {...register("customUnit")}
                  />
                  {errors.customUnit ? (
                    <p className="text-xs text-rose-600">
                      {errors.customUnit.message}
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
                    desc: `Penuh ${jumlahUnit} ${tipeMeta.shortUnit}`,
                  },
                  {
                    value: "setengah" as const,
                    title: "DP / Setengah",
                    desc:
                      activeTipe === "harian"
                        ? "50% total menginap"
                        : `50% ${tipeMeta.unitLabel} ke-1`,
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
                        if (opt.value === "custom") {
                          const total =
                            activeTipe === "harian"
                              ? activeTarifPerUnit * jumlahUnit
                              : activeTarifPerUnit;
                          setValue("customAmount", Math.round(total / 2));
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
                  <Label htmlFor="customAmount">Nominal yang Dibayar</Label>
                  <CurrencyInput
                    id="customAmount"
                    placeholder="100.000"
                    value={Number(watched.customAmount) || 0}
                    onValueChange={(val) =>
                      setValue("customAmount", val, { shouldValidate: true })
                    }
                    disabled={isSubmitting}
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
                  placeholder="Transfer BCA / tunai / catatan..."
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
                disabled={isSubmitting || conflictsInPreview.size > 0}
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
            <div className="flex items-center gap-1.5">
              <RentalTypeBadge tipe={activeTipe} />
              <Badge variant="default" className="tabular-nums">
                {previewSchedule.length} record
              </Badge>
            </div>
          </div>
          <CardDescription>
            Record pembayaran yang akan dibuat otomatis ke database.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 pt-4">
          {conflictsInPreview.size > 0 ? (
            <div className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <div>
                <p className="font-semibold">Terdeteksi Bentrok / Duplikasi</p>
                <p className="mt-0.5">
                  Ada periode yang sudah tercatat atau tanggalnya tumpang tindih untuk penghuni ini. Ubah tanggal/bulan mulai agar tidak terjadi tagihan ganda.
                </p>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50/70 p-2.5 text-xs text-emerald-700">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>
                Bebas duplikasi. Siap menyimpan {previewSchedule.length} record.
              </span>
            </div>
          )}

          <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>Total Diterima Sekarang</span>
              <span className="font-medium text-slate-700 tabular-nums">
                Tarif {formatRupiah(activeTarifPerUnit)}/{tipeMeta.shortUnit}
              </span>
            </div>
            <p className="mt-1 text-xl font-semibold text-slate-900 tabular-nums">
              {formatRupiah(totalNominalPreview)}
            </p>
          </div>

          <div className="max-h-[360px] space-y-2 overflow-y-auto pr-1">
            {previewSchedule.map((item, idx) => {
              const isConflict = conflictsInPreview.has(item.periodeKey);
              return (
                <div
                  key={`${item.periodeKey}-${idx}`}
                  className={cn(
                    "flex items-center justify-between gap-2 rounded-lg border px-3 py-2.5 text-xs",
                    isConflict
                      ? "border-rose-300 bg-rose-50/80"
                      : "border-slate-200 bg-white"
                  )}
                >
                  <div className="space-y-0.5 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-slate-900 truncate">
                        {formatPembayaranPeriode(item)}
                      </span>
                      {isConflict ? (
                        <Badge
                          variant="destructive"
                          className="text-[10px] px-1.5 py-0 shrink-0"
                        >
                          Bentrok
                        </Badge>
                      ) : null}
                    </div>
                    <div className="flex items-center gap-1 text-[11px] text-slate-500 tabular-nums">
                      <CalendarClock className="h-3 w-3 shrink-0" />
                      Jatuh tempo {formatDate(item.jatuhTempo)}
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-1 shrink-0">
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
