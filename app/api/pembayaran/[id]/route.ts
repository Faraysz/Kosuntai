import { NextResponse } from "next/server";
import prisma from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { updatePembayaranSchema } from "@/lib/validations";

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
    const existing = await prisma.pembayaran.findFirst({
      where: {
        id,
        penghuni: { userId: user.id },
      },
      include: {
        penghuni: { select: { tarifBulanan: true } },
      },
    });

    if (!existing) {
      return NextResponse.json(
        { error: "Data pembayaran tidak ditemukan" },
        { status: 404 }
      );
    }

    const body = await req.json();
    const parsed = updatePembayaranSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: parsed.error.issues[0]?.message || "Data tidak valid",
          issues: parsed.error.issues,
        },
        { status: 400 }
      );
    }

    const updated = await prisma.pembayaran.update({
      where: { id },
      data: {
        jumlahBayar: parsed.data.jumlahBayar,
        statusBayar: parsed.data.statusBayar,
        keterangan: parsed.data.keterangan ?? existing.keterangan,
        tanggalBayar:
          parsed.data.statusBayar === "belum_bayar"
            ? null
            : parsed.data.tanggalBayar
            ? new Date(parsed.data.tanggalBayar)
            : existing.tanggalBayar ?? new Date(),
      },
    });

    return NextResponse.json({ pembayaran: updated });
  } catch (error) {
    console.error("PATCH /api/pembayaran/[id] error:", error);
    return NextResponse.json(
      { error: "Gagal memperbarui data pembayaran" },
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
    const existing = await prisma.pembayaran.findFirst({
      where: {
        id,
        penghuni: { userId: user.id },
      },
      select: { id: true },
    });

    if (!existing) {
      return NextResponse.json(
        { error: "Data pembayaran tidak ditemukan" },
        { status: 404 }
      );
    }

    await prisma.pembayaran.delete({ where: { id } });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("DELETE /api/pembayaran/[id] error:", error);
    return NextResponse.json(
      { error: "Gagal menghapus data pembayaran" },
      { status: 500 }
    );
  }
}
