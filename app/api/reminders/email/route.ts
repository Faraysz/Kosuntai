import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getUserDashboardAndReminders } from "@/lib/reminders";
import {
  buildReminderEmailContent,
  getEmailTransportStatus,
  sendEmail,
} from "@/lib/email";

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user || !user.email) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { reminders } = await getUserDashboardAndReminders(user.id);
    const transport = getEmailTransportStatus();
    const content = buildReminderEmailContent({
      ownerName: user.name || "Pemilik Kos",
      kosName: user.kosName,
      reminders,
    });

    return NextResponse.json({
      targetEmail: user.email,
      emailConfigured: transport.configured,
      provider: transport.provider,
      count: reminders.length,
      subject: content.subject,
      textPreview: content.text,
      reminders,
    });
  } catch (error) {
    console.error("GET /api/reminders/email error:", error);
    return NextResponse.json(
      { error: "Gagal memuat pratinjau pengingat email" },
      { status: 500 }
    );
  }
}

export async function POST() {
  try {
    const user = await getCurrentUser();
    if (!user || !user.email) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { reminders } = await getUserDashboardAndReminders(user.id);
    if (reminders.length === 0) {
      return NextResponse.json(
        { error: "Tidak ada tagihan yang menunggak atau mendekati jatuh tempo." },
        { status: 400 }
      );
    }

    const content = buildReminderEmailContent({
      ownerName: user.name || "Pemilik Kos",
      kosName: user.kosName,
      reminders,
    });

    const result = await sendEmail({
      to: user.email,
      subject: content.subject,
      html: content.html,
      text: content.text,
    });

    if (!result.sent) {
      return NextResponse.json(
        {
          error: result.error || "Gagal mengirim email pengingat",
          notConfigured: Boolean(result.notConfigured),
        },
        { status: result.notConfigured ? 400 : 500 }
      );
    }

    return NextResponse.json({
      success: true,
      to: user.email,
      count: reminders.length,
      provider: result.provider,
    });
  } catch (error) {
    console.error("POST /api/reminders/email error:", error);
    return NextResponse.json(
      { error: "Terjadi kesalahan saat mengirim email pengingat" },
      { status: 500 }
    );
  }
}
