import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import prisma from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { penghuniSchema } from "@/lib/validations";

export async function GET(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const status = searchParams.get("status");
    const q = searchParams.get("q")?.trim();

    const penghuni = await prisma.penghuni.findMany({
      where: {
        userId: user.id,
        ...(status && status !== "semua" ? { status } : {}),
        ...(q
          ? {
              OR: [
                { nama: { contains: q, mode: "insensitive" } },
                { noKamar: { contains: q, mode: "insensitive" } },
                { noHp: { contains: q, mode: "insensitive" } },
              ],
            }
          : {}),
      },
      include: {
        pembayaran: {
          orderBy: [{ tahun: "desc" }, { bulan: "desc" }],
          take: 12,
        },
      },
      orderBy: [{ status: "asc" }, { noKamar: "asc" }],
    });

    return NextResponse.json({ penghuni });
  } catch (error) {
    console.error("GET /api/penghuni error:", error);
    return NextResponse.json(
      { error: "Gagal mengambil data penghuni" },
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
    const parsed = penghuniSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: parsed.error.issues[0]?.message || "Data penghuni tidak valid",
          issues: parsed.error.issues,
        },
        { status: 400 }
      );
    }

    const noKamar = parsed.data.noKamar.trim();
    if (parsed.data.status === "aktif") {
      const existingKamar = await prisma.penghuni.findFirst({
        where: {
          userId: user.id,
          noKamar,
          status: "aktif",
        },
        select: { id: true, nama: true },
      });

      if (existingKamar) {
        return NextResponse.json(
          {
            error: `Kamar ${noKamar} sedang ditempati oleh ${existingKamar.nama} (status Aktif). Tandai Keluar terlebih dahulu jika kamar sudah kosong.`,
          },
          { status: 409 }
        );
      }
    }

    const created = await prisma.penghuni.create({
      data: {
        userId: user.id,
        nama: parsed.data.nama.trim(),
        noKamar,
        noHp: parsed.data.noHp.trim(),
        tipeSewa: parsed.data.tipeSewa,
        tarifBulanan: parsed.data.tarifBulanan,
        tanggalMasuk: new Date(parsed.data.tanggalMasuk),
        status: parsed.data.status,
      },
    });

    revalidatePath("/");
    revalidatePath("/penghuni");
    revalidatePath("/pembayaran/baru");

    return NextResponse.json({ penghuni: created }, { status: 201 });
  } catch (error) {
    console.error("POST /api/penghuni error:", error);
    return NextResponse.json(
      { error: "Gagal menambahkan penghuni" },
      { status: 500 }
    );
  }
}
