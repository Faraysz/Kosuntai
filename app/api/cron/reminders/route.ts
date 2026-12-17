import { NextResponse, connection } from "next/server";
import prisma from "@/lib/db";
import { getUserDashboardAndReminders } from "@/lib/reminders";
import {
  buildReminderEmailContent,
  getEmailTransportStatus,
  sendEmail,
} from "@/lib/email";

export const maxDuration = 60;

export async function GET(req: Request) {
  await connection();

  try {
    const cronSecret = process.env.CRON_SECRET;
    const isProd = process.env.VERCEL === "1" || process.env.NODE_ENV === "production";
    if (!cronSecret && isProd) {
      return NextResponse.json(
        { error: "CRON_SECRET belum dikonfigurasi pada server production." },
        { status: 500 }
      );
    }
    if (cronSecret) {
      const authHeader = req.headers.get("authorization");
      if (authHeader !== `Bearer ${cronSecret}`) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
      }
    }

    const transport = getEmailTransportStatus();
    if (!transport.configured) {
      return NextResponse.json(
        {
          ok: false,
          error: "SMTP/Resend belum dikonfigurasi pada environment variables.",
        },
        { status: 400 }
      );
    }

    const users = await prisma.user.findMany({
      select: {
        id: true,
        email: true,
        name: true,
        kosName: true,
      },
    });

    const results: Array<{ email: string; count: number; sent: boolean }> = [];

    for (const user of users) {
      const { reminders } = await getUserDashboardAndReminders(user.id);
      if (reminders.length === 0) continue;

      const content = buildReminderEmailContent({
        ownerName: user.name,
        kosName: user.kosName,
        reminders,
      });

      const res = await sendEmail({
        to: user.email,
        subject: content.subject,
        html: content.html,
        text: content.text,
      });

      results.push({
        email: user.email,
        count: reminders.length,
        sent: res.sent,
      });
    }

    return NextResponse.json({ ok: true, processed: results.length, results });
  } catch (error) {
    console.error("GET /api/cron/reminders error:", error);
    return NextResponse.json(
      { error: "Gagal menjalankan cron pengingat email" },
      { status: 500 }
    );
  }
}
