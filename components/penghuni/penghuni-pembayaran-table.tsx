"use client";

import { startTransition, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  MessageCircle,
  Pencil,
  Printer,
  Trash2,
} from "lucide-react";
import {
  buildWhatsAppTagihanUrl,
  formatDate,
  formatPembayaranPeriode,
  formatRupiah,
} from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  PaymentStatusBadge,
  RentalTypeBadge,
} from "@/components/status-badge";
import {
  PembayaranDeleteDialog,
  PembayaranEditDialog,
  getExpectedPembayaranTotal,
  type EditablePembayaranItem,
} from "@/components/pembayaran/pembayaran-edit-dialog";

export interface PenghuniPaymentRow extends EditablePembayaranItem {
  jatuhTempo: string;
  penghuni: {
    nama: string;
    noKamar: string;
    noHp?: string;
    tipeSewa: string;
    tarifBulanan: number;
  };
}

export function PenghuniPembayaranTable({
  payments,
  kosName,
}: {
  payments: PenghuniPaymentRow[];
  kosName?: string | null;
}) {
  const router = useRouter();
  const [items, setItems] = useState<PenghuniPaymentRow[]>(payments);
  const [prevPayments, setPrevPayments] = useState(payments);
  if (payments !== prevPayments) {
    setPrevPayments(payments);
    setItems(payments);
  }
  const [editTarget, setEditTarget] = useState<EditablePembayaranItem | null>(
    null
  );
  const [editMode, setEditMode] = useState<"tambah" | "set">("tambah");
  const [deleteTarget, setDeleteTarget] =
    useState<EditablePembayaranItem | null>(null);

  return (
    <>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Periode</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="text-right">Jumlah Bayar</TableHead>
            <TableHead className="hidden sm:table-cell">Tgl Bayar</TableHead>
            <TableHead className="hidden sm:table-cell">Jatuh Tempo</TableHead>
            <TableHead className="hidden md:table-cell">Keterangan</TableHead>
            <TableHead className="text-right">Aksi</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {items.map((pay) => {
            const expectedTotal = getExpectedPembayaranTotal(pay);
            const sisa = Math.max(0, expectedTotal - pay.jumlahBayar);
            const waUrl =
              pay.statusBayar !== "lunas" && pay.penghuni.noHp
                ? buildWhatsAppTagihanUrl({
                    noHp: pay.penghuni.noHp,
                    nama: pay.penghuni.nama,
                    noKamar: pay.penghuni.noKamar,
                    kosName,
                    periodeLabel: formatPembayaranPeriode(pay),
                    totalTagihan: expectedTotal,
                    sudahDibayar: pay.jumlahBayar,
                    sisaTagihan: sisa,
                    jatuhTempo: pay.jatuhTempo,
                  })
                : null;

            return (
              <TableRow key={pay.id}>
                <TableCell className="font-medium text-slate-900 whitespace-nowrap">
                  <div className="flex flex-wrap items-center gap-2">
                    <span>{formatPembayaranPeriode(pay)}</span>
                    <RentalTypeBadge tipe={pay.tipePeriode} />
                  </div>
                </TableCell>
                <TableCell className="whitespace-nowrap">
                  <PaymentStatusBadge status={pay.statusBayar} />
                </TableCell>
                <TableCell className="text-right font-medium tabular-nums whitespace-nowrap">
                  {formatRupiah(pay.jumlahBayar)}
                </TableCell>
                <TableCell className="hidden text-xs text-slate-500 sm:table-cell tabular-nums whitespace-nowrap">
                  {formatDate(pay.tanggalBayar)}
                </TableCell>
                <TableCell className="hidden text-xs text-slate-500 sm:table-cell tabular-nums whitespace-nowrap">
                  {formatDate(pay.jatuhTempo)}
                </TableCell>
                <TableCell className="hidden max-w-[200px] truncate text-xs text-slate-500 md:table-cell">
                  {pay.keterangan || "—"}
                </TableCell>
                <TableCell className="text-right whitespace-nowrap">
                  <div className="inline-flex items-center justify-end gap-0.5">
                    {waUrl ? (
                      <Button
                        asChild
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        title="Tagih via WhatsApp"
                      >
                        <a
                          href={waUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <MessageCircle className="h-4 w-4 text-emerald-600" />
                        </a>
                      </Button>
                    ) : null}
                    <Button
                      asChild
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      title={
                        pay.statusBayar === "belum_bayar"
                          ? "Cetak Invoice Tagihan"
                          : "Cetak Nota"
                      }
                    >
                      <Link href={`/pembayaran/${pay.id}/nota`}>
                        <Printer className="h-4 w-4 text-indigo-600" />
                      </Link>
                    </Button>
                    {pay.statusBayar !== "lunas" ? (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setEditMode("tambah");
                          setEditTarget(pay);
                        }}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                        Lunasi
                      </Button>
                    ) : null}
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      title="Edit / Koreksi Pembayaran"
                      onClick={() => {
                        setEditMode("set");
                        setEditTarget(pay);
                      }}
                    >
                      <Pencil className="h-4 w-4 text-slate-500" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      title="Hapus Pembayaran"
                      onClick={() => setDeleteTarget(pay)}
                    >
                      <Trash2 className="h-4 w-4 text-rose-500" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>

      <PembayaranEditDialog
        target={editTarget}
        initialMode={editMode}
        onOpenChange={(open) => {
          if (!open) setEditTarget(null);
        }}
        onSuccess={(updated) => {
          setItems((prev) =>
            prev.map((row) =>
              row.id === updated.id
                ? {
                    ...row,
                    ...updated,
                    jatuhTempo: updated.jatuhTempo ?? row.jatuhTempo,
                    penghuni: row.penghuni,
                  }
                : row
            )
          );
          startTransition(() => {
            router.refresh();
          });
        }}
      />

      <PembayaranDeleteDialog
        target={deleteTarget}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        onSuccess={(deletedId) => {
          setItems((prev) => prev.filter((row) => row.id !== deletedId));
          startTransition(() => {
            router.refresh();
          });
        }}
      />
    </>
  );
}
