import { NextResponse, after } from "next/server";
import { revalidatePath } from "next/cache";
import prisma from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { pembayaranBatchSchema } from "@/lib/validations";
import { generatePembayaranSchedule } from "@/lib/payment-calculator";
import {
  TIPE_SEWA_META,
  formatPembayaranPeriode,
  parseLocalDate,
} from "@/lib/utils";
import {
  buildPaymentNotificationEmailContent,
  getEmailTransportStatus,
  sendEmail,
} from "@/lib/email";

export async function GET(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const bulanParam = searchParams.get("bulan");
    const tahunParam = searchParams.get("tahun");
    const statusBayar = searchParams.get("statusBayar");
    const tipePeriode = searchParams.get("tipePeriode");
    const penghuniId = searchParams.get("penghuniId");
    const q = searchParams.get("q")?.trim();

    const pembayaran = await prisma.pembayaran.findMany({
      where: {
        penghuni: {
          userId: user.id,
          ...(q
            ? {
                OR: [
                  { nama: { contains: q, mode: "insensitive" } },
                  { noKamar: { contains: q, mode: "insensitive" } },
                ],
              }
            : {}),
        },
        ...(bulanParam && bulanParam !== "semua"
          ? { bulan: parseInt(bulanParam, 10) }
          : {}),
        ...(tahunParam && tahunParam !== "semua"
          ? { tahun: parseInt(tahunParam, 10) }
          : {}),
        ...(statusBayar && statusBayar !== "semua" ? { statusBayar } : {}),
        ...(tipePeriode && tipePeriode !== "semua" ? { tipePeriode } : {}),
        ...(penghuniId ? { penghuniId } : {}),
      },
      include: {
        penghuni: {
          select: {
            id: true,
            nama: true,
            noKamar: true,
            noHp: true,
            tipeSewa: true,
            tarifBulanan: true,
            status: true,
          },
        },
      },
      orderBy: [{ tahun: "desc" }, { bulan: "desc" }, { createdAt: "desc" }],
    });

    return NextResponse.json({ pembayaran });
  } catch (error) {
    console.error("GET /api/pembayaran error:", error);
    return NextResponse.json(
      { error: "Gagal mengambil data pembayaran" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const parsed = pembayaranBatchSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: parsed.error.issues[0]?.message || "Data pembayaran tidak valid",
          issues: parsed.error.issues,
        },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const penghuni = await prisma.penghuni.findFirst({
      where: { id: data.penghuniId, userId: user.id },
    });

    if (!penghuni) {
      return NextResponse.json(
        { error: "Penghuni tidak ditemukan" },
        { status: 404 }
      );
    }

    const now = new Date();
    const tarifPerUnit =
      data.tipePeriode === penghuni.tipeSewa
        ? penghuni.tarifBulanan
        : TIPE_SEWA_META[data.tipePeriode].defaultTarif;

    const schedule = generatePembayaranSchedule({
      tipePeriode: data.tipePeriode,
      tarifPerUnit,
      bulanMulai: data.bulanMulai ?? now.getMonth() + 1,
      tahunMulai: data.tahunMulai ?? now.getFullYear(),
      tanggalMulai: data.tanggalMulai,
      periodeTipe: data.periodeTipe,
      customUnit: data.customUnit,
      customBulan: data.customBulan,
      statusPilihan: data.statusPilihan,
      customAmount: data.customAmount,
      tanggalMasuk: penghuni.tanggalMasuk,
      tanggalBayar: parseLocalDate(data.tanggalBayar),
      keterangan: data.keterangan,
    });

    const scheduleKeys = schedule.map((item) => item.periodeKey);
    const hasDatedRange =
      data.tipePeriode !== "bulanan" &&
      schedule.some((item) => item.periodeMulai && item.periodeSelesai);

    // 1. Cek duplikasi periodeKey & bentrok rentang tanggal dalam 1 query
    const existingConflicts = await prisma.pembayaran.findMany({
      where: {
        penghuniId: penghuni.id,
        ...(hasDatedRange
          ? {
              OR: [
                { periodeKey: { in: scheduleKeys } },
                {
                  AND: [
                    { periodeMulai: { not: null } },
                    { periodeSelesai: { not: null } },
                  ],
                },
              ],
            }
          : {
              periodeKey: { in: scheduleKeys },
            }),
      },
      select: {
        periodeKey: true,
        tipePeriode: true,
        bulan: true,
        tahun: true,
        jumlahUnit: true,
        periodeMulai: true,
        periodeSelesai: true,
      },
    });

    const keySet = new Set(scheduleKeys);
    const existingByKey = existingConflicts.filter((r) =>
      keySet.has(r.periodeKey)
    );

    if (existingByKey.length > 0) {
      const conflictLabels = existingByKey
        .map((r) => formatPembayaranPeriode(r))
        .join(", ");

      return NextResponse.json(
        {
          error: `Pembayaran sudah tercatat untuk periode: ${conflictLabels}. Gunakan aksi Lunasi / Edit pada daftar pembayaran untuk menghindari tagihan ganda.`,
          conflicts: existingByKey,
        },
        { status: 409 }
      );
    }

    // 2. Untuk harian / mingguan, cek bentrok rentang tanggal [periodeMulai, periodeSelesai)
    if (hasDatedRange) {
      const overlapping = existingConflicts.filter((existing) =>
        schedule.some(
          (item) =>
            item.periodeMulai &&
            item.periodeSelesai &&
            existing.periodeMulai &&
            existing.periodeSelesai &&
            existing.periodeMulai < item.periodeSelesai &&
            existing.periodeSelesai > item.periodeMulai
        )
      );

      if (overlapping.length > 0) {
        const conflictLabels = overlapping
          .map((r) => formatPembayaranPeriode(r))
          .join(", ");

        return NextResponse.json(
          {
            error: `Tanggal sewa bentrok dengan pembayaran yang sudah ada: ${conflictLabels}.`,
            conflicts: overlapping,
          },
          { status: 409 }
        );
      }
    }

    // Bulk insert dalam 1 round-trip database (bukan N insert berurutan)
    const created = await prisma.pembayaran.createManyAndReturn({
      data: schedule.map((item) => ({
        penghuniId: penghuni.id,
        tipePeriode: item.tipePeriode,
        periodeKey: item.periodeKey,
        bulan: item.bulan,
        tahun: item.tahun,
        jumlahUnit: item.jumlahUnit,
        periodeMulai: item.periodeMulai,
        periodeSelesai: item.periodeSelesai,
        jumlahBayar: item.jumlahBayar,
        statusBayar: item.statusBayar,
        tanggalBayar: item.tanggalBayar,
        jatuhTempo: item.jatuhTempo,
        keterangan: item.keterangan,
      })),
    });

    revalidatePath("/");
    revalidatePath("/pembayaran");
    revalidatePath("/penghuni");
    revalidatePath(`/penghuni/${penghuni.id}`);
    revalidatePath("/laporan");

    // Kirim notifikasi email ke pemilik kos jika ada pembayaran masuk (non-blocking)
    const totalPaidNow = created.reduce((sum, item) => sum + item.jumlahBayar, 0);
    if (totalPaidNow > 0 && user.email && getEmailTransportStatus().configured) {
      const first = created[0];
      const totalExpectedAll = schedule.length * tarifPerUnit;
      const periodeRingkas =
        created.length > 1
          ? `${formatPembayaranPeriode(created[0])} s/d ${formatPembayaranPeriode(
              created[created.length - 1]
            )} (${created.length} periode)`
          : formatPembayaranPeriode(first);
      const emailContent = buildPaymentNotificationEmailContent({
        ownerName: user.name || "Pemilik Kos",
        kosName: user.kosName,
        penghuniNama: penghuni.nama,
        noKamar: penghuni.noKamar,
        periodeLabel: periodeRingkas,
        jumlahDibayarSekarang: totalPaidNow,
        totalTerbayarPeriode: totalPaidNow,
        sisaTagihan: Math.max(0, totalExpectedAll - totalPaidNow),
        statusBayar: first.statusBayar,
        isPelunasan: false,
      });
      const recipientEmail = user.email;
      after(async () => {
        try {
          await sendEmail({
            to: recipientEmail,
            subject: emailContent.subject,
            html: emailContent.html,
            text: emailContent.text,
          });
        } catch (err) {
          console.error("Payment email notify error:", err);
        }
      });
    }

    return NextResponse.json(
      {
        pembayaran: created,
        count: created.length,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/pembayaran error:", error);
    return NextResponse.json(
      { error: "Gagal menyimpan data pembayaran" },
      { status: 500 }
    );
  }
}
