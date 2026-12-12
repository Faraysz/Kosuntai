import { NextResponse } from "next/server";
import prisma from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { pembayaranBatchSchema } from "@/lib/validations";
import { generatePembayaranSchedule } from "@/lib/payment-calculator";
import { formatBulanTahun } from "@/lib/utils";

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
        ...(penghuniId ? { penghuniId } : {}),
      },
      include: {
        penghuni: {
          select: {
            id: true,
            nama: true,
            noKamar: true,
            noHp: true,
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

    const schedule = generatePembayaranSchedule({
      tarifBulanan: penghuni.tarifBulanan,
      bulanMulai: data.bulanMulai,
      tahunMulai: data.tahunMulai,
      periodeTipe: data.periodeTipe,
      customBulan: data.customBulan,
      statusPilihan: data.statusPilihan,
      customAmount: data.customAmount,
      tanggalMasuk: penghuni.tanggalMasuk,
      tanggalBayar: new Date(data.tanggalBayar),
      keterangan: data.keterangan,
    });

    // Cek duplikasi untuk setiap kombinasi (penghuniId, bulan, tahun)
    const existingRecords = await prisma.pembayaran.findMany({
      where: {
        penghuniId: penghuni.id,
        OR: schedule.map((item) => ({
          bulan: item.bulan,
          tahun: item.tahun,
        })),
      },
      select: {
        bulan: true,
        tahun: true,
        statusBayar: true,
      },
    });

    if (existingRecords.length > 0) {
      const conflictLabels = existingRecords
        .map((r) => formatBulanTahun(r.bulan, r.tahun))
        .join(", ");

      return NextResponse.json(
        {
          error: `Pembayaran sudah ada untuk bulan: ${conflictLabels}. Gunakan aksi Lunasi / Edit pada daftar pembayaran untuk menghindari tagihan ganda.`,
          conflicts: existingRecords,
        },
        { status: 409 }
      );
    }

    const created = await prisma.$transaction(
      schedule.map((item) =>
        prisma.pembayaran.create({
          data: {
            penghuniId: penghuni.id,
            bulan: item.bulan,
            tahun: item.tahun,
            jumlahBayar: item.jumlahBayar,
            statusBayar: item.statusBayar,
            tanggalBayar: item.tanggalBayar,
            jatuhTempo: item.jatuhTempo,
            keterangan: item.keterangan,
          },
        })
      )
    );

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
