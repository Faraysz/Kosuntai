import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import prisma from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { profileSchema } from "@/lib/validations";

export async function GET() {
  try {
    const sessionUser = await getCurrentUser();
    if (!sessionUser) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const user = await prisma.user.findUnique({
      where: { id: sessionUser.id },
      select: {
        id: true,
        name: true,
        email: true,
        kosName: true,
        createdAt: true,
      },
    });

    if (!user) {
      return NextResponse.json(
        { error: "Akun tidak ditemukan" },
        { status: 404 }
      );
    }

    return NextResponse.json({ user });
  } catch (error) {
    console.error("GET /api/profile error:", error);
    return NextResponse.json(
      { error: "Gagal mengambil profil admin" },
      { status: 500 }
    );
  }
}

export async function PATCH(req: Request) {
  try {
    const sessionUser = await getCurrentUser();
    if (!sessionUser) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const parsed = profileSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: parsed.error.issues[0]?.message || "Data profil tidak valid",
          issues: parsed.error.issues,
        },
        { status: 400 }
      );
    }

    const existing = await prisma.user.findUnique({
      where: { id: sessionUser.id },
    });

    if (!existing) {
      return NextResponse.json(
        { error: "Akun tidak ditemukan" },
        { status: 404 }
      );
    }

    const nextEmail = parsed.data.email.trim().toLowerCase();
    if (nextEmail !== existing.email) {
      const emailTaken = await prisma.user.findUnique({
        where: { email: nextEmail },
        select: { id: true },
      });
      if (emailTaken && emailTaken.id !== existing.id) {
        return NextResponse.json(
          { error: "Email tersebut sudah digunakan oleh akun lain." },
          { status: 409 }
        );
      }
    }

    let nextPasswordHash = existing.password;
    if (parsed.data.newPassword && parsed.data.newPassword.trim().length > 0) {
      const validCurrent = await bcrypt.compare(
        parsed.data.currentPassword || "",
        existing.password
      );
      if (!validCurrent) {
        return NextResponse.json(
          { error: "Password saat ini tidak sesuai." },
          { status: 400 }
        );
      }
      nextPasswordHash = await bcrypt.hash(parsed.data.newPassword, 12);
    }

    const updated = await prisma.user.update({
      where: { id: existing.id },
      data: {
        name: parsed.data.name.trim(),
        kosName: parsed.data.kosName.trim(),
        email: nextEmail,
        password: nextPasswordHash,
      },
      select: {
        id: true,
        name: true,
        email: true,
        kosName: true,
      },
    });

    return NextResponse.json({ user: updated });
  } catch (error) {
    console.error("PATCH /api/profile error:", error);
    return NextResponse.json(
      { error: "Gagal memperbarui profil admin" },
      { status: 500 }
    );
  }
}
