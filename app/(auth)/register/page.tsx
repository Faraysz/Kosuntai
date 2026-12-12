import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { getCurrentUser } from "@/lib/auth";
import { BrandLogo } from "@/components/brand-logo";
import { RegisterForm } from "@/components/forms/register-form";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Daftar Akun",
};

async function RegisterGuard() {
  const user = await getCurrentUser();
  if (user) {
    redirect("/");
  }
  return null;
}

export default function RegisterPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 py-12">
      <Suspense fallback={null}>
        <RegisterGuard />
      </Suspense>
      <div className="w-full max-w-sm space-y-6">
        <div className="flex flex-col items-center text-center">
          <BrandLogo className="mb-3" />
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">
            Mulai Kelola Kos Lebih Rapi
          </h1>
          <p className="mt-1 text-xs text-slate-500">
            Buat akun pemilik kos untuk memantau tagihan dan pembayaran.
          </p>
        </div>

        <Card>
          <CardHeader className="pb-4">
            <CardTitle>Daftar Pemilik Kos</CardTitle>
            <CardDescription>
              Lengkapi informasi akun dan nama properti kos Anda.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <RegisterForm />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
