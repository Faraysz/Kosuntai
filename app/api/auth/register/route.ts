import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import prisma from "@/lib/db";
import { registerSchema } from "@/lib/validations";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = registerSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: parsed.error.issues[0]?.message || "Data registrasi tidak valid",
          issues: parsed.error.issues,
        },
        { status: 400 }
      );
    }

    const email = parsed.data.email.trim().toLowerCase();
    const existing = await prisma.user.findUnique({
      where: { email },
      select: { id: true },
    });

    if (existing) {
      return NextResponse.json(
        { error: "Email sudah terdaftar. Silakan gunakan email lain atau masuk." },
        { status: 409 }
      );
    }

    const hashedPassword = await bcrypt.hash(parsed.data.password, 12);

    const user = await prisma.user.create({
      data: {
        name: parsed.data.name.trim(),
        kosName: parsed.data.kosName.trim(),
        email,
        password: hashedPassword,
      },
      select: {
        id: true,
        name: true,
        email: true,
        kosName: true,
      },
    });

    return NextResponse.json({ user }, { status: 201 });
  } catch (error) {
    console.error("Register error:", error);
    const code = (error as { code?: string })?.code;
    if (!process.env.DATABASE_URL) {
      return NextResponse.json(
        {
          error:
            "Konfigurasi database belum diisi. Buat file .env dari .env.example lalu isi DATABASE_URL Neon Anda.",
        },
        { status: 500 }
      );
    }
    if (code === "P2021") {
      return NextResponse.json(
        {
          error:
            "Tabel database belum dibuat. Jalankan `npx prisma db push` terlebih dahulu.",
        },
        { status: 500 }
      );
    }
    return NextResponse.json(
      { error: "Terjadi kesalahan saat mendaftarkan akun. Periksa koneksi database Anda." },
      { status: 500 }
    );
  }
}
