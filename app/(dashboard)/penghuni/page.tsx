import type { Metadata } from "next";
import { Suspense } from "react";
import prisma from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import {
  PenghuniManager,
  type PenghuniListItem,
} from "@/components/penghuni/penghuni-manager";
import PenghuniLoading from "./loading";

export const metadata: Metadata = {
  title: "Penghuni",
};

async function PenghuniPageContent() {
  const user = await getCurrentUser();
  if (!user) return null;

  const now = new Date();
  const currentMonth = now.getMonth() + 1;
  const currentYear = now.getFullYear();

  const penghuniList = await prisma.penghuni.findMany({
    where: { userId: user.id },
    include: {
      pembayaran: {
        select: {
          tipePeriode: true,
          bulan: true,
          tahun: true,
          statusBayar: true,
          periodeSelesai: true,
          createdAt: true,
        },
        orderBy: { createdAt: "desc" },
      },
    },
    orderBy: [{ status: "asc" }, { noKamar: "asc" }],
  });

  const items: PenghuniListItem[] = penghuniList.map((p) => {
    const latestPay =
      p.tipeSewa === "bulanan"
        ? p.pembayaran.find(
            (pay) =>
              pay.tipePeriode === "bulanan" &&
              pay.bulan === currentMonth &&
              pay.tahun === currentYear
          )
        : p.pembayaran[0];

    return {
      id: p.id,
      nama: p.nama,
      noKamar: p.noKamar,
      noHp: p.noHp,
      tipeSewa: p.tipeSewa,
      tarifBulanan: p.tarifBulanan,
      tanggalMasuk: p.tanggalMasuk.toISOString(),
      status: p.status,
      currentMonthStatus: latestPay?.statusBayar ?? "belum_bayar",
      totalRiwayat: p.pembayaran.length,
    };
  });

  return <PenghuniManager initialData={items} />;
}

export default function PenghuniPage() {
  return (
    <Suspense fallback={<PenghuniLoading />}>
      <PenghuniPageContent />
    </Suspense>
  );
}
