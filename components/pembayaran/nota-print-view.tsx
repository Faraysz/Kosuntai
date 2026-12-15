"use client";

import Link from "next/link";
import { ArrowLeft, MessageCircle, Printer } from "lucide-react";
import {
  buildWhatsAppTagihanUrl,
  formatDate,
  formatPembayaranPeriode,
  formatRupiah,
  getTipeSewaMeta,
} from "@/lib/utils";
import { Button } from "@/components/ui/button";

export interface NotaData {
  id: string;
  nomorNota: string;
  kosName: string;
  ownerName: string;
  penghuniId: string;
  namaPenghuni: string;
  noKamar: string;
  noHp: string;
  tipePeriode: string;
  bulan: number;
  tahun: number;
  jumlahUnit: number;
  periodeMulai: string | null;
  periodeSelesai: string | null;
  tagihanTotal: number;
  jumlahBayar: number;
  sisaTagihan: number;
  statusBayar: string;
  tanggalBayar: string | null;
  jatuhTempo: string;
  keterangan: string | null;
}

export function NotaPrintView({
  nota,
  backHref,
  backLabel = "Kembali ke Detail Penghuni",
}: {
  nota: NotaData;
  backHref?: string;
  backLabel?: string;
}) {
  const isLunas = nota.statusBayar === "lunas";
  const isBelumBayar = nota.statusBayar === "belum_bayar";
  const tipeMeta = getTipeSewaMeta(nota.tipePeriode);
  const periodeText = formatPembayaranPeriode(nota);
  const waUrl = !isLunas
    ? buildWhatsAppTagihanUrl({
        noHp: nota.noHp,
        nama: nota.namaPenghuni,
        noKamar: nota.noKamar,
        kosName: nota.kosName,
        periodeLabel: periodeText,
        totalTagihan: nota.tagihanTotal,
        sudahDibayar: nota.jumlahBayar,
        sisaTagihan: nota.sisaTagihan,
        jatuhTempo: nota.jatuhTempo,
      })
    : null;

  return (
    <div className="mx-auto max-w-xl space-y-5 print:max-w-none print:space-y-0">
      {/* Toolbar (sembunyi saat print) */}
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Button asChild variant="outline" size="sm">
          <Link href={backHref || `/penghuni/${nota.penghuniId}`}>
            <ArrowLeft className="h-4 w-4" />
            {backLabel}
          </Link>
        </Button>

        <div className="flex items-center gap-2">
          {waUrl ? (
            <Button asChild variant="outline" size="sm">
              <a href={waUrl} target="_blank" rel="noopener noreferrer">
                <MessageCircle className="h-4 w-4 text-emerald-600" />
                Kirim via WA
              </a>
            </Button>
          ) : null}
          <Button size="sm" onClick={() => window.print()}>
            <Printer className="h-4 w-4" />
            {isBelumBayar ? "Cetak Tagihan / PDF" : "Cetak Nota / PDF"}
          </Button>
        </div>
      </div>

      {/* Kertas Nota / Invoice */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8 print:rounded-none print:border-slate-300 print:shadow-none">
        {/* Header Kos & Nomor */}
        <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-start">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-indigo-600">
              {isBelumBayar
                ? "Invoice / Surat Tagihan Kos"
                : "Nota Pembayaran Kos"}
            </p>
            <h1 className="mt-1 text-xl font-bold tracking-tight text-slate-900">
              {nota.kosName}
            </h1>
            <p className="mt-0.5 text-xs text-slate-500">
              Pengelola: {nota.ownerName}
            </p>
          </div>

          <div className="sm:text-right">
            <p className="font-mono text-xs font-semibold text-slate-800">
              {nota.nomorNota}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {isBelumBayar ? "Jatuh Tempo: " : "Tgl Bayar: "}
              <span className="font-medium text-slate-700 tabular-nums">
                {isBelumBayar
                  ? formatDate(nota.jatuhTempo)
                  : nota.tanggalBayar
                  ? formatDate(nota.tanggalBayar)
                  : "—"}
              </span>
            </p>
            <div className="mt-2 inline-flex">
              {isLunas ? (
                <span className="inline-flex items-center rounded-md border-2 border-emerald-600 bg-emerald-50 px-3 py-0.5 text-xs font-bold uppercase tracking-wider text-emerald-700">
                  LUNAS
                </span>
              ) : isBelumBayar ? (
                <span className="inline-flex items-center rounded-md border-2 border-rose-600 bg-rose-50 px-3 py-0.5 text-xs font-bold uppercase tracking-wider text-rose-700">
                  MENUNGGU PEMBAYARAN
                </span>
              ) : (
                <span className="inline-flex items-center rounded-md border-2 border-amber-500 bg-amber-50 px-3 py-0.5 text-xs font-bold uppercase tracking-wider text-amber-700">
                  DP / BELUM LUNAS
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Info Penghuni */}
        <div className="grid grid-cols-2 gap-4 border-b border-slate-100 py-4 text-xs">
          <div className="space-y-1">
            <p className="text-slate-400">
              {isBelumBayar ? "Ditagihkan kepada" : "Diterima dari"}
            </p>
            <p className="text-sm font-semibold text-slate-900">
              {nota.namaPenghuni}
            </p>
            <p className="text-slate-600 tabular-nums">{nota.noHp}</p>
          </div>
          <div className="space-y-1 sm:text-right">
            <p className="text-slate-400">Kamar & Skema</p>
            <p className="text-sm font-semibold text-slate-900">
              Kamar {nota.noKamar}
            </p>
            <p className="text-slate-600">Sewa {tipeMeta.label}</p>
          </div>
        </div>

        {/* Rincian Tagihan */}
        <div className="py-4">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="pb-2 text-left font-medium">Keterangan Sewa</th>
                <th className="pb-2 text-right font-medium">Nominal</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              <tr>
                <td className="py-3">
                  <p className="font-medium text-slate-900">
                    Sewa Kamar {nota.noKamar} ({tipeMeta.label})
                  </p>
                  <p className="mt-0.5 text-slate-500">
                    Periode: {periodeText}
                  </p>
                  <p className="mt-0.5 text-slate-400 tabular-nums">
                    Jatuh tempo: {formatDate(nota.jatuhTempo)}
                  </p>
                </td>
                <td className="py-3 text-right align-top font-medium text-slate-900 tabular-nums">
                  {formatRupiah(nota.tagihanTotal)}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Ringkasan Pembayaran */}
        <div className="space-y-2 rounded-lg border border-slate-200 bg-slate-50/70 p-4 text-xs">
          <div className="flex items-center justify-between text-slate-600">
            <span>Total Tagihan Periode</span>
            <span className="font-medium text-slate-900 tabular-nums">
              {formatRupiah(nota.tagihanTotal)}
            </span>
          </div>
          <div className="flex items-center justify-between text-slate-900">
            <span className="font-semibold">Total Dibayar</span>
            <span className="text-base font-bold text-indigo-700 tabular-nums">
              {formatRupiah(nota.jumlahBayar)}
            </span>
          </div>
          {!isLunas ? (
            <div
              className={`flex items-center justify-between border-t border-slate-200 pt-2 ${
                isBelumBayar ? "text-rose-700" : "text-amber-700"
              }`}
            >
              <span className="font-semibold">
                {isBelumBayar ? "Total yang Harus Dibayar" : "Sisa Kekurangan"}
              </span>
              <span className="text-sm font-bold tabular-nums">
                {formatRupiah(nota.sisaTagihan)}
              </span>
            </div>
          ) : null}
        </div>

        {nota.keterangan ? (
          <div className="mt-4 text-xs text-slate-600">
            <span className="font-medium text-slate-700">Catatan: </span>
            {nota.keterangan}
          </div>
        ) : null}

        {/* Footer Tanda Tangan */}
        <div className="mt-8 flex items-end justify-between border-t border-dashed border-slate-200 pt-5 text-xs text-slate-500">
          <div>
            <p>
              {isBelumBayar
                ? "Mohon lakukan pembayaran sebelum tanggal jatuh tempo."
                : "Simpan nota ini sebagai bukti pembayaran yang sah."}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-400">
              Diterbitkan otomatis oleh Kosuntai
            </p>
          </div>
          <div className="text-right">
            <p className="text-slate-400">Pengelola,</p>
            <p className="mt-7 font-semibold text-slate-800">{nota.ownerName}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
