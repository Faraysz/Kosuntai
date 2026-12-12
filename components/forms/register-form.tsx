"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { signIn } from "next-auth/react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, ArrowRight } from "lucide-react";
import { toast } from "sonner";
import { registerSchema, type RegisterInput } from "@/lib/validations";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function RegisterForm() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterInput>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      name: "",
      kosName: "",
      email: "",
      password: "",
    },
  });

  async function onSubmit(data: RegisterInput) {
    setIsLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });

      const payload = await res.json();

      if (!res.ok) {
        toast.error(payload.error || "Gagal mendaftarkan akun.");
        return;
      }

      const signInResult = await signIn("credentials", {
        email: data.email.trim().toLowerCase(),
        password: data.password,
        redirect: false,
      });

      if (signInResult?.error) {
        toast.success("Akun berhasil dibuat. Silakan login.");
        router.push("/login");
        return;
      }

      toast.success("Akun Kosuntai berhasil dibuat!");
      router.push("/");
      router.refresh();
    } catch {
      toast.error("Gagal menghubungi server. Coba lagi.");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="name">Nama Pemilik</Label>
        <Input
          id="name"
          placeholder="Budi Santoso"
          disabled={isLoading}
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
          disabled={isLoading}
          {...register("kosName")}
        />
        {errors.kosName ? (
          <p className="text-xs text-rose-600">{errors.kosName.message}</p>
        ) : null}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="email">Email</Label>
        <Input
          id="email"
          type="email"
          placeholder="pemilik@kosuntai.id"
          autoComplete="email"
          disabled={isLoading}
          {...register("email")}
        />
        {errors.email ? (
          <p className="text-xs text-rose-600">{errors.email.message}</p>
        ) : null}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="password">Password</Label>
        <Input
          id="password"
          type="password"
          placeholder="Minimal 6 karakter"
          autoComplete="new-password"
          disabled={isLoading}
          {...register("password")}
        />
        {errors.password ? (
          <p className="text-xs text-rose-600">{errors.password.message}</p>
        ) : null}
      </div>

      <Button type="submit" className="w-full" disabled={isLoading}>
        {isLoading ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            Mendaftarkan...
          </>
        ) : (
          <>
            Buat Akun
            <ArrowRight className="h-4 w-4" />
          </>
        )}
      </Button>

      <p className="pt-1 text-center text-xs text-slate-500">
        Sudah punya akun?{" "}
        <Link
          href="/login"
          className="font-medium text-indigo-600 hover:text-indigo-700 hover:underline"
        >
          Masuk di sini
        </Link>
      </p>
    </form>
  );
}
