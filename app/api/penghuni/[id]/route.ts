import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import prisma from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { penghuniSchema } from "@/lib/validations";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await context.params;
    const penghuni = await prisma.penghuni.findFirst({
      where: { id, userId: user.id },
      include: {
        pembayaran: {
          orderBy: [{ tahun: "desc" }, { bulan: "desc" }],
        },
      },
    });

    if (!penghuni) {
      return NextResponse.json(
        { error: "Penghuni tidak ditemukan" },
        { status: 404 }
      );
    }

    return NextResponse.json({ penghuni });
  } catch (error) {
    console.error("GET /api/penghuni/[id] error:", error);
    return NextResponse.json(
      { error: "Gagal mengambil detail penghuni" },
      { status: 500 }
    );
  }
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await context.params;
    const existing = await prisma.penghuni.findFirst({
      where: { id, userId: user.id },
    });

    if (!existing) {
      return NextResponse.json(
        { error: "Penghuni tidak ditemukan" },
        { status: 404 }
      );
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
      const duplicate = await prisma.penghuni.findFirst({
        where: {
          userId: user.id,
          noKamar,
          status: "aktif",
          id: { not: id },
        },
        select: { id: true, nama: true },
      });

      if (duplicate) {
        return NextResponse.json(
          {
            error: `Kamar ${noKamar} sedang ditempati oleh ${duplicate.nama} (status Aktif).`,
          },
          { status: 409 }
        );
      }
    }

    const updated = await prisma.penghuni.update({
      where: { id },
      data: {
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
    revalidatePath(`/penghuni/${id}`);
    revalidatePath("/pembayaran");
    revalidatePath("/pembayaran/baru");

    return NextResponse.json({ penghuni: updated });
  } catch (error) {
    console.error("PATCH /api/penghuni/[id] error:", error);
    return NextResponse.json(
      { error: "Gagal memperbarui data penghuni" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await context.params;
    const deleted = await prisma.penghuni.deleteMany({
      where: { id, userId: user.id },
    });

    if (deleted.count === 0) {
      return NextResponse.json(
        { error: "Penghuni tidak ditemukan" },
        { status: 404 }
      );
    }

    revalidatePath("/");
    revalidatePath("/penghuni");
    revalidatePath("/pembayaran");
    revalidatePath("/pembayaran/baru");
    revalidatePath("/laporan");

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("DELETE /api/penghuni/[id] error:", error);
    return NextResponse.json(
      { error: "Gagal menghapus penghuni" },
      { status: 500 }
    );
  }
}
