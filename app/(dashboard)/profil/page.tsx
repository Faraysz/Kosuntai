import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import prisma from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { ProfileForm } from "@/components/forms/profile-form";
import ProfilLoading from "./loading";

export const metadata: Metadata = {
  title: "Profil Admin",
};

async function ProfilPageContent() {
  const sessionUser = await getCurrentUser();
  if (!sessionUser) {
    redirect("/login");
  }

  const user = await prisma.user.findUnique({
    where: { id: sessionUser.id },
    select: {
      name: true,
      kosName: true,
      email: true,
    },
  });

  if (!user) {
    redirect("/login");
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-slate-900">
          Profil Admin
        </h1>
        <p className="mt-0.5 text-xs text-slate-500">
          Perbarui nama pemilik, nama kos, email notifikasi, atau password akun Anda.
        </p>
      </div>

      <ProfileForm
        initialUser={{
          name: user.name,
          kosName: user.kosName || "",
          email: user.email,
        }}
      />
    </div>
  );
}

export default function ProfilPage() {
  return (
    <Suspense fallback={<ProfilLoading />}>
      <ProfilPageContent />
    </Suspense>
  );
}
