import { NextResponse, after } from "next/server";
import { revalidatePath } from "next/cache";
import prisma from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { updatePembayaranSchema } from "@/lib/validations";
import {
  TIPE_SEWA_META,
  buildBulananPeriodeKey,
  buildDatePeriodeKey,
  computeJatuhTempo,
  formatPembayaranPeriode,
  parseLocalDate,
  type TipeSewaType,
} from "@/lib/utils";
import {
  buildPaymentNotificationEmailContent,
  getEmailTransportStatus,
  sendEmail,
} from "@/lib/email";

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
        penghuni: {
          select: {
            nama: true,
            noKamar: true,
            tarifBulanan: true,
            tipeSewa: true,
            tanggalMasuk: true,
          },
        },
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

    const d = parsed.data;
    const nextTipe: TipeSewaType =
      d.tipePeriode ??
      (existing.tipePeriode === "mingguan" || existing.tipePeriode === "harian"
        ? (existing.tipePeriode as TipeSewaType)
        : "bulanan");

    let nextBulan = d.bulan ?? existing.bulan;
    let nextTahun = d.tahun ?? existing.tahun;
    let nextPeriodeMulai: Date | null = existing.periodeMulai;
    let nextPeriodeSelesai: Date | null = existing.periodeSelesai;
    let nextPeriodeKey = existing.periodeKey;
    const nextJumlahUnit = d.jumlahUnit ?? existing.jumlahUnit;
    let nextJatuhTempo = existing.jatuhTempo;

    if (d.mode === "set") {
      if (nextTipe === "bulanan") {
        nextPeriodeMulai = null;
        nextPeriodeSelesai = null;
        nextPeriodeKey = buildBulananPeriodeKey(nextBulan, nextTahun);
        nextJatuhTempo = d.jatuhTempo
          ? parseLocalDate(d.jatuhTempo)
          : d.bulan || d.tahun
          ? computeJatuhTempo(
              nextBulan,
              nextTahun,
              existing.penghuni.tanggalMasuk
            )
          : existing.jatuhTempo;
      } else {
        if (d.periodeMulai) {
          nextPeriodeMulai = parseLocalDate(d.periodeMulai);
          nextBulan = nextPeriodeMulai.getMonth() + 1;
          nextTahun = nextPeriodeMulai.getFullYear();
        }
        if (d.periodeSelesai) {
          nextPeriodeSelesai = parseLocalDate(d.periodeSelesai);
        }
        if (nextPeriodeMulai) {
          nextPeriodeKey = buildDatePeriodeKey(nextTipe, nextPeriodeMulai);
        }
        if (d.jatuhTempo) {
          nextJatuhTempo = parseLocalDate(d.jatuhTempo);
        } else if (d.periodeMulai && nextPeriodeMulai) {
          nextJatuhTempo = new Date(
            nextPeriodeMulai.getFullYear(),
            nextPeriodeMulai.getMonth(),
            nextPeriodeMulai.getDate(),
            23,
            59,
            59,
            0
          );
        }
      }

      if (nextPeriodeKey !== existing.periodeKey) {
        const conflict = await prisma.pembayaran.findFirst({
          where: {
            penghuniId: existing.penghuniId,
            periodeKey: nextPeriodeKey,
            id: { not: existing.id },
          },
          select: { id: true },
        });
        if (conflict) {
          return NextResponse.json(
            {
              error:
                "Periode tersebut sudah memiliki catatan pembayaran lain untuk penghuni ini.",
            },
            { status: 409 }
          );
        }
      }
    }

    const unitRate =
      existing.penghuni.tipeSewa === nextTipe
        ? existing.penghuni.tarifBulanan
        : TIPE_SEWA_META[nextTipe].defaultTarif;
    const expectedTotal = unitRate * (nextJumlahUnit || 1);

    let nextJumlahBayar = d.jumlahBayar;
    let nextStatus = d.statusBayar;

    if (d.mode === "tambah") {
      nextJumlahBayar = existing.jumlahBayar + d.jumlahBayar;
      if (!nextStatus) {
        if (nextJumlahBayar >= expectedTotal) {
          nextStatus = "lunas";
        } else if (nextJumlahBayar >= Math.round(expectedTotal / 2)) {
          nextStatus = "setengah";
        } else if (nextJumlahBayar > 0) {
          nextStatus = "dp";
        } else {
          nextStatus = "belum_bayar";
        }
      }
    } else if (!nextStatus) {
      nextStatus = existing.statusBayar as
        | "lunas"
        | "setengah"
        | "dp"
        | "belum_bayar";
    }

    const updated = await prisma.pembayaran.update({
      where: { id },
      data: {
        tipePeriode: nextTipe,
        periodeKey: nextPeriodeKey,
        bulan: nextBulan,
        tahun: nextTahun,
        jumlahUnit: nextJumlahUnit,
        periodeMulai: nextPeriodeMulai,
        periodeSelesai: nextPeriodeSelesai,
        jatuhTempo: nextJatuhTempo,
        jumlahBayar: nextJumlahBayar,
        statusBayar: nextStatus,
        keterangan:
          d.keterangan !== undefined ? d.keterangan : existing.keterangan,
        tanggalBayar:
          nextStatus === "belum_bayar"
            ? null
            : d.tanggalBayar
            ? parseLocalDate(d.tanggalBayar)
            : existing.tanggalBayar ?? new Date(),
      },
    });

    const deltaPaid = nextJumlahBayar - existing.jumlahBayar;
    if (deltaPaid > 0 && user.email && getEmailTransportStatus().configured) {
      const emailContent = buildPaymentNotificationEmailContent({
        ownerName: user.name || "Pemilik Kos",
        kosName: user.kosName,
        penghuniNama: existing.penghuni.nama,
        noKamar: existing.penghuni.noKamar,
        periodeLabel: formatPembayaranPeriode(updated),
        jumlahDibayarSekarang: deltaPaid,
        totalTerbayarPeriode: updated.jumlahBayar,
        sisaTagihan: Math.max(0, expectedTotal - updated.jumlahBayar),
        statusBayar: updated.statusBayar,
        isPelunasan: true,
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
          console.error("Pelunasan email notify error:", err);
        }
      });
    }

    revalidatePath("/");
    revalidatePath("/pembayaran");
    revalidatePath("/penghuni");
    revalidatePath(`/penghuni/${existing.penghuniId}`);
    revalidatePath("/laporan");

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
    const deleted = await prisma.pembayaran.deleteMany({
      where: {
        id,
        penghuni: { userId: user.id },
      },
    });

    if (deleted.count === 0) {
      return NextResponse.json(
        { error: "Data pembayaran tidak ditemukan" },
        { status: 404 }
      );
    }

    revalidatePath("/");
    revalidatePath("/pembayaran");
    revalidatePath("/penghuni");
    revalidatePath("/laporan");

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("DELETE /api/pembayaran/[id] error:", error);
    return NextResponse.json(
      { error: "Gagal menghapus data pembayaran" },
      { status: 500 }
    );
  }
}
