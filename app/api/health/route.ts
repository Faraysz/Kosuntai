import { NextResponse, connection } from "next/server";
import prisma from "@/lib/db";

export async function GET() {
  await connection();

  try {
    await prisma.$queryRaw`SELECT 1`;
    return NextResponse.json({
      ok: true,
      db: "connected",
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error("GET /api/health error:", error);
    return NextResponse.json(
      { ok: false, db: "error" },
      { status: 500 }
    );
  }
}
