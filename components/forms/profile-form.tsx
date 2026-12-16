"use client";

import { startTransition, useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, Save, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { profileSchema, type ProfileInput } from "@/lib/validations";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

interface ProfileFormProps {
  initialUser: {
    name: string;
    kosName: string;
    email: string;
  };
}

export function ProfileForm({ initialUser }: ProfileFormProps) {
  const router = useRouter();
  const { update } = useSession();
  const [isSaving, setIsSaving] = useState(false);

  const {
    register,
    handleSubmit,
    resetField,
    formState: { errors },
  } = useForm<ProfileInput>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      name: initialUser.name,
      kosName: initialUser.kosName,
      email: initialUser.email,
      currentPassword: "",
      newPassword: "",
      confirmPassword: "",
    },
  });

  async function onSubmit(values: ProfileInput) {
    setIsSaving(true);
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });

      const payload = await res.json();
      if (!res.ok) {
        toast.error(payload.error || "Gagal memperbarui profil admin.");
        return;
      }

      await update({
        name: payload.user.name,
        email: payload.user.email,
        kosName: payload.user.kosName,
      });

      resetField("currentPassword");
      resetField("newPassword");
      resetField("confirmPassword");

      toast.success("Profil admin berhasil diperbarui.");
      startTransition(() => {
        router.refresh();
      });
    } catch {
      toast.error("Gagal menghubungi server. Coba lagi.");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6 max-w-2xl">
      <Card>
        <CardHeader className="border-b border-slate-100 pb-4">
          <CardTitle>Informasi Pemilik &amp; Properti Kos</CardTitle>
          <CardDescription>
            Nama kos dan pengelola akan tampil di sidebar, nota cetak, serta email pengingat.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 pt-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="name">Nama Pemilik / Admin</Label>
              <Input
                id="name"
                placeholder="Nama lengkap"
                disabled={isSaving}
                {...register("name")}
              />
              {errors.name ? (
                <p className="text-xs text-rose-600">{errors.name.message}</p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="kosName">Nama Kos</Label>
              <Input
                id="kosName"
                placeholder="Kos Melati Asri"
                disabled={isSaving}
                {...register("kosName")}
              />
              {errors.kosName ? (
                <p className="text-xs text-rose-600">
                  {errors.kosName.message}
                </p>
              ) : null}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="email">Email Admin</Label>
            <Input
              id="email"
              type="email"
              placeholder="admin@kosuntai.id"
              disabled={isSaving}
              {...register("email")}
            />
            {errors.email ? (
              <p className="text-xs text-rose-600">{errors.email.message}</p>
            ) : null}
            <p className="text-[11px] text-slate-400">
              Email ini digunakan untuk login serta menerima pengingat tunggakan &amp; notifikasi pembayaran.
            </p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-indigo-600" />
            <CardTitle>Keamanan &amp; Ganti Password</CardTitle>
          </div>
          <CardDescription>
            Kosongkan bagian ini jika tidak ingin mengganti password saat ini.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 pt-5">
          <div className="space-y-1.5">
            <Label htmlFor="currentPassword">Password Saat Ini</Label>
            <Input
              id="currentPassword"
              type="password"
              placeholder="Masukkan password lama"
              autoComplete="current-password"
              disabled={isSaving}
              {...register("currentPassword")}
            />
            {errors.currentPassword ? (
              <p className="text-xs text-rose-600">
                {errors.currentPassword.message}
              </p>
            ) : null}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="newPassword">Password Baru</Label>
              <Input
                id="newPassword"
                type="password"
                placeholder="Minimal 6 karakter"
                autoComplete="new-password"
                disabled={isSaving}
                {...register("newPassword")}
              />
              {errors.newPassword ? (
                <p className="text-xs text-rose-600">
                  {errors.newPassword.message}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="confirmPassword">Konfirmasi Password Baru</Label>
              <Input
                id="confirmPassword"
                type="password"
                placeholder="Ulangi password baru"
                autoComplete="new-password"
                disabled={isSaving}
                {...register("confirmPassword")}
              />
              {errors.confirmPassword ? (
                <p className="text-xs text-rose-600">
                  {errors.confirmPassword.message}
                </p>
              ) : null}
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-end">
        <Button type="submit" disabled={isSaving}>
          {isSaving ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Menyimpan Perubahan...
            </>
          ) : (
            <>
              <Save className="h-4 w-4" />
              Simpan Profil Admin
            </>
          )}
        </Button>
      </div>
    </form>
  );
}
