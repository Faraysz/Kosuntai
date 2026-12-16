import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import prisma from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { penghuniStatusSchema } from "@/lib/validations";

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
    const body = await req.json();
    const parsed = penghuniStatusSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Status tidak valid" },
        { status: 400 }
      );
    }

    if (parsed.data.status === "keluar") {
      const updatedCount = await prisma.penghuni.updateMany({
        where: { id, userId: user.id },
        data: { status: "keluar" },
      });

      if (updatedCount.count === 0) {
        return NextResponse.json(
          { error: "Penghuni tidak ditemukan" },
          { status: 404 }
        );
      }

      revalidatePath("/");
      revalidatePath("/penghuni");
      revalidatePath(`/penghuni/${id}`);
      revalidatePath("/pembayaran/baru");

      return NextResponse.json({ penghuni: { id, status: "keluar" } });
    }

    const existing = await prisma.penghuni.findFirst({
      where: { id, userId: user.id },
      select: { id: true, noKamar: true },
    });

    if (!existing) {
      return NextResponse.json(
        { error: "Penghuni tidak ditemukan" },
        { status: 404 }
      );
    }

    const occupied = await prisma.penghuni.findFirst({
      where: {
        userId: user.id,
        noKamar: existing.noKamar,
        status: "aktif",
        id: { not: id },
      },
      select: { id: true, nama: true },
    });

    if (occupied) {
      return NextResponse.json(
        {
          error: `Kamar ${existing.noKamar} sedang ditempati oleh ${occupied.nama}. Silakan edit penghuni ini untuk memilih kamar lain yang kosong.`,
          conflictRoom: existing.noKamar,
        },
        { status: 409 }
      );
    }

    const updated = await prisma.penghuni.update({
      where: { id },
      data: { status: "aktif" },
    });

    revalidatePath("/");
    revalidatePath("/penghuni");
    revalidatePath(`/penghuni/${id}`);
    revalidatePath("/pembayaran/baru");

    return NextResponse.json({ penghuni: updated });
  } catch (error) {
    console.error("PATCH /api/penghuni/[id]/status error:", error);
    return NextResponse.json(
      { error: "Gagal mengubah status penghuni" },
      { status: 500 }
    );
  }
}
