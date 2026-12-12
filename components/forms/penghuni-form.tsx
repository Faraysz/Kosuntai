"use client";

import { useEffect, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { penghuniSchema } from "@/lib/validations";
import { formatDateInput } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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

export interface PenghuniFormInitialData {
  id: string;
  nama: string;
  noKamar: string;
  noHp: string;
  tarifBulanan: number;
  tanggalMasuk: string | Date;
  status: string;
}

interface PenghuniFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialData?: PenghuniFormInitialData | null;
  onSuccess: () => void;
}

type PenghuniFormValues = z.input<typeof penghuniSchema>;

export function PenghuniFormDialog({
  open,
  onOpenChange,
  initialData,
  onSuccess,
}: PenghuniFormDialogProps) {
  const isEditing = Boolean(initialData);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    control,
    formState: { errors },
  } = useForm<PenghuniFormValues>({
    resolver: zodResolver(penghuniSchema),
    defaultValues: {
      nama: "",
      noKamar: "",
      noHp: "",
      tarifBulanan: 1000000,
      tanggalMasuk: formatDateInput(new Date()),
      status: "aktif",
    },
  });

  useEffect(() => {
    if (open) {
      if (initialData) {
        reset({
          nama: initialData.nama,
          noKamar: initialData.noKamar,
          noHp: initialData.noHp,
          tarifBulanan: initialData.tarifBulanan,
          tanggalMasuk: formatDateInput(initialData.tanggalMasuk),
          status: initialData.status === "keluar" ? "keluar" : "aktif",
        });
      } else {
        reset({
          nama: "",
          noKamar: "",
          noHp: "",
          tarifBulanan: 1000000,
          tanggalMasuk: formatDateInput(new Date()),
          status: "aktif",
        });
      }
    }
  }, [open, initialData, reset]);

  const currentStatus = useWatch({ control, name: "status" });

  async function onSubmit(values: PenghuniFormValues) {
    setIsSubmitting(true);
    try {
      const endpoint = isEditing
        ? `/api/penghuni/${initialData!.id}`
        : "/api/penghuni";
      const method = isEditing ? "PATCH" : "POST";

      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });

      const payload = await res.json();
      if (!res.ok) {
        toast.error(payload.error || "Gagal menyimpan data penghuni.");
        return;
      }

      toast.success(
        isEditing
          ? "Data penghuni berhasil diperbarui"
          : "Penghuni baru berhasil ditambahkan"
      );
      onOpenChange(false);
      onSuccess();
    } catch {
      toast.error("Terjadi kesalahan jaringan. Coba lagi.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {isEditing ? "Edit Data Penghuni" : "Tambah Penghuni Baru"}
          </DialogTitle>
          <DialogDescription>
            {isEditing
              ? "Perbarui informasi kamar, kontak, atau tarif bulanan penghuni."
              : "Isi data penghuni dan tarif kamar untuk memantau tagihan bulanan."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-1 space-y-1.5">
              <Label htmlFor="noKamar">No. Kamar</Label>
              <Input
                id="noKamar"
                placeholder="A1"
                disabled={isSubmitting}
                {...register("noKamar")}
              />
              {errors.noKamar ? (
                <p className="text-xs text-rose-600">{errors.noKamar.message}</p>
              ) : null}
            </div>

            <div className="col-span-2 space-y-1.5">
              <Label htmlFor="nama">Nama Lengkap</Label>
              <Input
                id="nama"
                placeholder="Andi Pratama"
                disabled={isSubmitting}
                {...register("nama")}
              />
              {errors.nama ? (
                <p className="text-xs text-rose-600">{errors.nama.message}</p>
              ) : null}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="noHp">No. HP / WhatsApp</Label>
              <Input
                id="noHp"
                placeholder="081234567890"
                disabled={isSubmitting}
                {...register("noHp")}
              />
              {errors.noHp ? (
                <p className="text-xs text-rose-600">{errors.noHp.message}</p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="tarifBulanan">Tarif Bulanan (Rp)</Label>
              <Input
                id="tarifBulanan"
                type="number"
                step={50000}
                placeholder="1500000"
                disabled={isSubmitting}
                {...register("tarifBulanan")}
              />
              {errors.tarifBulanan ? (
                <p className="text-xs text-rose-600">
                  {errors.tarifBulanan.message}
                </p>
              ) : null}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="tanggalMasuk">Tanggal Masuk</Label>
              <Input
                id="tanggalMasuk"
                type="date"
                disabled={isSubmitting}
                {...register("tanggalMasuk")}
              />
              {errors.tanggalMasuk ? (
                <p className="text-xs text-rose-600">
                  {errors.tanggalMasuk.message}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label>Status</Label>
              <Select
                value={currentStatus}
                onValueChange={(val) =>
                  setValue("status", val as "aktif" | "keluar", {
                    shouldValidate: true,
                  })
                }
                disabled={isSubmitting}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="aktif">Aktif</SelectItem>
                  <SelectItem value="keluar">Keluar</SelectItem>
                </SelectContent>
              </Select>
              {errors.status ? (
                <p className="text-xs text-rose-600">{errors.status.message}</p>
              ) : null}
            </div>
          </div>

          <DialogFooter className="pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isSubmitting}
            >
              Batal
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Menyimpan...
                </>
              ) : isEditing ? (
                "Simpan Perubahan"
              ) : (
                "Tambah Penghuni"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
