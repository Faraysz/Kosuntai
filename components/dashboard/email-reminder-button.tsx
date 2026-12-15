"use client";

import { useState } from "react";
import { Loader2, Mail, Send, CheckCircle2, AlertCircle } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface PreviewPayload {
  targetEmail: string;
  emailConfigured: boolean;
  provider: "resend" | "smtp" | null;
  count: number;
  subject: string;
  textPreview: string;
}

export function EmailReminderButton({
  disabled,
}: {
  disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [sending, setSending] = useState(false);
  const [preview, setPreview] = useState<PreviewPayload | null>(null);

  async function handleOpen() {
    setOpen(true);
    setLoadingPreview(true);
    try {
      const res = await fetch("/api/reminders/email");
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Gagal memuat pratinjau email.");
        return;
      }
      setPreview(data);
    } catch {
      toast.error("Gagal menghubungi server.");
    } finally {
      setLoadingPreview(false);
    }
  }

  async function handleSend() {
    setSending(true);
    try {
      const res = await fetch("/api/reminders/email", { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Gagal mengirim email pengingat.");
        return;
      }
      toast.success(`Email pengingat terkirim ke ${data.to}`);
      setOpen(false);
    } catch {
      toast.error("Gagal menghubungi server.");
    } finally {
      setSending(false);
    }
  }

  const mailtoUrl =
    preview && preview.count > 0
      ? `mailto:${encodeURIComponent(
          preview.targetEmail
        )}?subject=${encodeURIComponent(
          preview.subject
        )}&body=${encodeURIComponent(preview.textPreview)}`
      : null;

  return (
    <>
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={disabled}
        onClick={handleOpen}
        className="h-7 px-2.5 text-xs"
      >
        <Mail className="h-3.5 w-3.5 text-indigo-600" />
        Email
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Kirim Pengingat Tagihan ke Email</DialogTitle>
            <DialogDescription>
              Kirim daftar penghuni yang menunggak atau jatuh tempo ke email akun pemilik kos Anda.
            </DialogDescription>
          </DialogHeader>

          {loadingPreview ? (
            <div className="flex items-center justify-center py-8 text-xs text-slate-500">
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Memuat pratinjau pengingat...
            </div>
          ) : preview ? (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs">
                <div>
                  <span className="text-slate-500">Email Tujuan: </span>
                  <strong className="text-slate-900">
                    {preview.targetEmail}
                  </strong>
                </div>
                {preview.emailConfigured ? (
                  <Badge variant="success">
                    <CheckCircle2 className="h-3 w-3" />
                    Aktif ({preview.provider?.toUpperCase()})
                  </Badge>
                ) : (
                  <Badge variant="warning">
                    <AlertCircle className="h-3 w-3" />
                    SMTP/Resend belum diisi
                  </Badge>
                )}
              </div>

              {!preview.emailConfigured ? (
                <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800 space-y-1">
                  <p className="font-semibold">
                    Konfigurasi Email Otomatis Belum Aktif
                  </p>
                  <p>
                    Agar Kosuntai bisa kirim email otomatis (saat ada yang bayar/melunasi dan pengingat harian), isi{" "}
                    <code className="rounded bg-amber-100 px-1">SMTP_USER</code>{" "}
                    &amp;{" "}
                    <code className="rounded bg-amber-100 px-1">SMTP_PASS</code>{" "}
                    (Gmail App Password) atau{" "}
                    <code className="rounded bg-amber-100 px-1">
                      RESEND_API_KEY
                    </code>{" "}
                    di file <code className="rounded bg-amber-100 px-1">.env</code>.
                  </p>
                </div>
              ) : null}

              <div className="space-y-1.5">
                <p className="text-xs font-medium text-slate-700">
                  Pratinjau Pesan ({preview.count} tagihan)
                </p>
                <pre className="max-h-56 overflow-y-auto whitespace-pre-wrap rounded-lg border border-slate-200 bg-slate-50 p-3 font-sans text-xs leading-relaxed text-slate-700">
                  {preview.textPreview}
                </pre>
              </div>
            </div>
          ) : null}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
              disabled={sending}
            >
              Tutup
            </Button>
            {mailtoUrl && !preview?.emailConfigured ? (
              <Button asChild variant="outline">
                <a href={mailtoUrl}>
                  <Mail className="h-4 w-4" />
                  Buka di Aplikasi Email
                </a>
              </Button>
            ) : null}
            <Button
              type="button"
              onClick={handleSend}
              disabled={
                sending ||
                loadingPreview ||
                !preview?.emailConfigured ||
                preview.count === 0
              }
            >
              {sending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Mengirim...
                </>
              ) : (
                <>
                  <Send className="h-4 w-4" />
                  Kirim Email Sekarang
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
