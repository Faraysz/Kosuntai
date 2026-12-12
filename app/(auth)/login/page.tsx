import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { getCurrentUser } from "@/lib/auth";
import { BrandLogo } from "@/components/brand-logo";
import { LoginForm } from "@/components/forms/login-form";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Masuk",
};

async function LoginGuard() {
  const user = await getCurrentUser();
  if (user) {
    redirect("/");
  }
  return null;
}

export default function LoginPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 py-12">
      <Suspense fallback={null}>
        <LoginGuard />
      </Suspense>
      <div className="w-full max-w-sm space-y-6">
        <div className="flex flex-col items-center text-center">
          <BrandLogo className="mb-3" />
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">
            Masuk ke Kosuntai
          </h1>
          <p className="mt-1 text-xs text-slate-500">
            Catat pembayaran kos fleksibel tanpa salah tagih.
          </p>
        </div>

        <Card>
          <CardHeader className="pb-4">
            <CardTitle>Akun Pemilik Kos</CardTitle>
            <CardDescription>
              Masukkan email dan password Anda untuk melanjutkan.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <LoginForm />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
