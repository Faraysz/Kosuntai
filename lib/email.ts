import nodemailer from "nodemailer";
import { formatDate, formatRupiah, getStatusBayarMeta } from "@/lib/utils";
import type { ReminderEntry } from "@/lib/reminders";

export interface SendEmailResult {
  sent: boolean;
  provider?: "resend" | "smtp";
  notConfigured?: boolean;
  error?: string;
}

export function getEmailTransportStatus(): {
  configured: boolean;
  provider: "resend" | "smtp" | null;
} {
  if (process.env.RESEND_API_KEY) {
    return { configured: true, provider: "resend" };
  }
  if (process.env.SMTP_USER && process.env.SMTP_PASS) {
    return { configured: true, provider: "smtp" };
  }
  return { configured: false, provider: null };
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export async function sendEmail({
  to,
  subject,
  html,
  text,
}: {
  to: string;
  subject: string;
  html: string;
  text: string;
}): Promise<SendEmailResult> {
  const status = getEmailTransportStatus();
  if (!status.configured) {
    return {
      sent: false,
      notConfigured: true,
      error:
        "Email belum dikonfigurasi. Tambahkan SMTP_USER + SMTP_PASS (Gmail App Password) atau RESEND_API_KEY di file .env.",
    };
  }

  try {
    if (status.provider === "resend" && process.env.RESEND_API_KEY) {
      const from =
        process.env.EMAIL_FROM || "Kosuntai <onboarding@resend.dev>";
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from,
          to: [to],
          subject,
          html,
          text,
        }),
      });

      if (!res.ok) {
        const errBody = await res.text();
        return {
          sent: false,
          provider: "resend",
          error: `Resend error (${res.status}): ${errBody}`,
        };
      }

      return { sent: true, provider: "resend" };
    }

    const host = process.env.SMTP_HOST || "smtp.gmail.com";
    const port = Number(process.env.SMTP_PORT || 465);
    const secure = port === 465;

    const transporter = nodemailer.createTransport({
      host,
      port,
      secure,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });

    const from =
      process.env.EMAIL_FROM || `Kosuntai <${process.env.SMTP_USER}>`;

    await transporter.sendMail({
      from,
      to,
      subject,
      html,
      text,
    });

    return { sent: true, provider: "smtp" };
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Gagal mengirim email";
    return {
      sent: false,
      provider: status.provider ?? undefined,
      error: message,
    };
  }
}

export function buildReminderEmailContent({
  ownerName,
  kosName,
  reminders,
}: {
  ownerName: string;
  kosName?: string | null;
  reminders: ReminderEntry[];
}) {
  const kosLabel = kosName || "Kosuntai";
  const overdueCount = reminders.filter((r) => r.sisaHari < 0).length;
  const totalSisa = reminders.reduce((sum, r) => sum + r.sisaTagihan, 0);

  const subject =
    overdueCount > 0
      ? `[Kosuntai] ${overdueCount} Tunggakan & ${reminders.length} Pengingat Tagihan (${kosLabel})`
      : `[Kosuntai] ${reminders.length} Tagihan Jatuh Tempo (${kosLabel})`;

  const textLines = [
    `Halo ${ownerName},`,
    "",
    `Berikut ringkasan tagihan kos ${kosLabel} yang menunggak atau jatuh tempo dalam 7 hari ke depan:`,
    "",
    ...reminders.map((r, idx) => {
      const waktu =
        r.sisaHari < 0
          ? `Lewat ${Math.abs(r.sisaHari)} hari`
          : r.sisaHari === 0
          ? "Jatuh tempo hari ini"
          : `H-${r.sisaHari}`;
      return `${idx + 1}. ${r.nama} (Kamar ${r.noKamar}) | ${r.periodeLabel} | Sisa ${formatRupiah(
        r.sisaTagihan
      )} | ${waktu} (Tempo ${formatDate(r.jatuhTempo)})`;
    }),
    "",
    `Total Sisa Tagihan: ${formatRupiah(totalSisa)}`,
    "",
    "— Kosuntai",
  ];

  const rowsHtml = reminders
    .map((r) => {
      const waktu =
        r.sisaHari < 0
          ? `Lewat ${Math.abs(r.sisaHari)} hari`
          : r.sisaHari === 0
          ? "Hari ini"
          : `H-${r.sisaHari}`;
      const badgeBg = r.sisaHari < 0 ? "#fef2f2" : "#fffbeb";
      const badgeText = r.sisaHari < 0 ? "#b91c1c" : "#b45309";
      return `
        <tr>
          <td style="padding:10px 12px;border-bottom:1px solid #e2e8f0;">
            <strong style="color:#0f172a;">${escapeHtml(r.nama)}</strong><br/>
            <span style="color:#64748b;font-size:12px;">Kamar ${escapeHtml(
              r.noKamar
            )} · ${escapeHtml(r.periodeLabel)}</span>
          </td>
          <td style="padding:10px 12px;border-bottom:1px solid #e2e8f0;text-align:right;font-weight:600;color:#0f172a;">
            ${escapeHtml(formatRupiah(r.sisaTagihan))}
          </td>
          <td style="padding:10px 12px;border-bottom:1px solid #e2e8f0;text-align:right;">
            <span style="display:inline-block;padding:2px 8px;border-radius:6px;background:${badgeBg};color:${badgeText};font-size:12px;font-weight:600;">
              ${escapeHtml(waktu)}
            </span>
          </td>
        </tr>`;
    })
    .join("");

  const html = `
    <div style="font-family:Inter,Arial,sans-serif;background:#f8fafc;padding:24px;color:#0f172a;">
      <div style="max-width:600px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:12px;padding:24px;">
        <p style="margin:0;font-size:12px;font-weight:600;color:#4f46e5;text-transform:uppercase;">Pengingat Kosuntai</p>
        <h2 style="margin:6px 0 4px;font-size:18px;color:#0f172a;">Tagihan Menunggak &amp; Jatuh Tempo</h2>
        <p style="margin:0 0 18px;font-size:13px;color:#64748b;">Halo ${escapeHtml(
          ownerName
        )}, berikut daftar penghuni ${escapeHtml(
    kosLabel
  )} yang perlu ditindaklanjuti:</p>
        <table style="width:100%;border-collapse:collapse;font-size:13px;">
          <thead>
            <tr style="border-bottom:1px solid #cbd5e1;color:#64748b;text-align:left;">
              <th style="padding:8px 12px;">Penghuni &amp; Periode</th>
              <th style="padding:8px 12px;text-align:right;">Sisa</th>
              <th style="padding:8px 12px;text-align:right;">Tempo</th>
            </tr>
          </thead>
          <tbody>${rowsHtml}</tbody>
        </table>
        <div style="margin-top:16px;padding:12px 14px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;display:flex;justify-content:space-between;font-size:13px;">
          <span style="color:#64748b;">Total Sisa Tagihan</span>
          <strong style="color:#0f172a;"> ${escapeHtml(
            formatRupiah(totalSisa)
          )}</strong>
        </div>
        <p style="margin:18px 0 0;font-size:11px;color:#94a3b8;">Email pengingat otomatis dari sistem manajemen kos Kosuntai.</p>
      </div>
    </div>
  `;

  return { subject, html, text: textLines.join("\n") };
}

export function buildPaymentNotificationEmailContent({
  ownerName,
  kosName,
  penghuniNama,
  noKamar,
  periodeLabel,
  jumlahDibayarSekarang,
  totalTerbayarPeriode,
  sisaTagihan,
  statusBayar,
  isPelunasan,
}: {
  ownerName: string;
  kosName?: string | null;
  penghuniNama: string;
  noKamar: string;
  periodeLabel: string;
  jumlahDibayarSekarang: number;
  totalTerbayarPeriode: number;
  sisaTagihan: number;
  statusBayar: string;
  isPelunasan?: boolean;
}) {
  const kosLabel = kosName || "Kosuntai";
  const statusMeta = getStatusBayarMeta(statusBayar);
  const actionLabel = isPelunasan
    ? "Pelunasan / Cicilan Masuk"
    : "Pembayaran Baru Tercatat";

  const subject = `[Kosuntai] ${actionLabel}: ${penghuniNama} (${noKamar}) — ${formatRupiah(
    jumlahDibayarSekarang
  )}`;

  const text = [
    `Halo ${ownerName},`,
    "",
    `${actionLabel} di ${kosLabel}:`,
    `- Penghuni: ${penghuniNama} (Kamar ${noKamar})`,
    `- Periode: ${periodeLabel}`,
    `- Nominal masuk kali ini: ${formatRupiah(jumlahDibayarSekarang)}`,
    `- Total terbayar periode: ${formatRupiah(totalTerbayarPeriode)}`,
    `- Status: ${statusMeta.label}`,
    sisaTagihan > 0
      ? `- Sisa tagihan periode ini: ${formatRupiah(sisaTagihan)}`
      : "- Tagihan periode ini sudah lunas.",
    "",
    "— Kosuntai",
  ].join("\n");

  const html = `
    <div style="font-family:Inter,Arial,sans-serif;background:#f8fafc;padding:24px;color:#0f172a;">
      <div style="max-width:540px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:12px;padding:24px;">
        <p style="margin:0;font-size:12px;font-weight:600;color:#4f46e5;text-transform:uppercase;">Notifikasi Pembayaran</p>
        <h2 style="margin:6px 0 4px;font-size:18px;color:#0f172a;">${escapeHtml(
          actionLabel
        )}</h2>
        <p style="margin:0 0 16px;font-size:13px;color:#64748b;">Halo ${escapeHtml(
          ownerName
        )}, catatan transaksi untuk ${escapeHtml(kosLabel)} telah disimpan:</p>
        <table style="width:100%;border-collapse:collapse;font-size:13px;border:1px solid #e2e8f0;border-radius:8px;">
          <tr><td style="padding:8px 12px;color:#64748b;">Penghuni</td><td style="padding:8px 12px;text-align:right;font-weight:600;">${escapeHtml(
            penghuniNama
          )} (Kamar ${escapeHtml(noKamar)})</td></tr>
          <tr style="background:#f8fafc;"><td style="padding:8px 12px;color:#64748b;">Periode</td><td style="padding:8px 12px;text-align:right;font-weight:600;">${escapeHtml(
            periodeLabel
          )}</td></tr>
          <tr><td style="padding:8px 12px;color:#64748b;">Nominal Masuk</td><td style="padding:8px 12px;text-align:right;font-weight:700;color:#4f46e5;">${escapeHtml(
            formatRupiah(jumlahDibayarSekarang)
          )}</td></tr>
          <tr style="background:#f8fafc;"><td style="padding:8px 12px;color:#64748b;">Total Terbayar</td><td style="padding:8px 12px;text-align:right;font-weight:600;">${escapeHtml(
            formatRupiah(totalTerbayarPeriode)
          )}</td></tr>
          <tr><td style="padding:8px 12px;color:#64748b;">Status</td><td style="padding:8px 12px;text-align:right;font-weight:600;">${escapeHtml(
            statusMeta.label
          )}</td></tr>
          ${
            sisaTagihan > 0
              ? `<tr style="background:#fffbeb;"><td style="padding:8px 12px;color:#b45309;">Sisa Kekurangan</td><td style="padding:8px 12px;text-align:right;font-weight:700;color:#b45309;">${escapeHtml(
                  formatRupiah(sisaTagihan)
                )}</td></tr>`
              : ""
          }
        </table>
      </div>
    </div>
  `;

  return { subject, html, text };
}
