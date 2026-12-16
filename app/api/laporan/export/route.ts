import { NextResponse } from "next/server";
import ExcelJS from "exceljs";
import prisma from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import {
  NAMA_BULAN,
  TIPE_SEWA_META,
  formatBulanTahun,
  formatDate,
  formatPembayaranPeriode,
  getStatusBayarMeta,
  getTipeSewaMeta,
  type TipeSewaType,
} from "@/lib/utils";

export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {

    const { searchParams } = new URL(req.url);
    const tahunParam = Number(searchParams.get("tahun")) || new Date().getFullYear();
    const bulanParam = searchParams.get("bulan");
    const bulanFilter =
      bulanParam && bulanParam !== "semua" ? Number(bulanParam) : null;

    const payments = await prisma.pembayaran.findMany({
      where: {
        penghuni: {
          userId: user.id,
        },
        tahun: tahunParam,
        ...(bulanFilter && bulanFilter >= 1 && bulanFilter <= 12
          ? { bulan: bulanFilter }
          : {}),
      },
      include: {
        penghuni: {
          select: {
            nama: true,
            noKamar: true,
            tipeSewa: true,
            tarifBulanan: true,
          },
        },
      },
      orderBy: [{ tahun: "asc" }, { bulan: "asc" }, { createdAt: "asc" }],
    });

    const workbook = new ExcelJS.Workbook();
    workbook.creator = "Kosuntai";
    workbook.created = new Date();

    const sheet = workbook.addWorksheet("Laporan Keuangan");

    const periodTitle = bulanFilter
      ? formatBulanTahun(bulanFilter, tahunParam)
      : `Tahun ${tahunParam}`;
    const kosLabel = (user.kosName || "Kosuntai").toUpperCase();

    // Judul Laporan
    sheet.mergeCells("A1:L1");
    const titleCell = sheet.getCell("A1");
    titleCell.value = `LAPORAN KEUANGAN ${kosLabel}`;
    titleCell.font = { name: "Calibri", size: 14, bold: true, color: { argb: "FF0F172A" } };
    titleCell.alignment = { vertical: "middle" };
    sheet.getRow(1).height = 24;

    sheet.mergeCells("A2:L2");
    const subCell = sheet.getCell("A2");
    subCell.value = `Periode: ${periodTitle}  |  Pengelola: ${user.name || "Admin"}  |  Dicetak: ${formatDate(new Date())}`;
    subCell.font = { name: "Calibri", size: 10, color: { argb: "FF64748B" } };
    sheet.getRow(2).height = 18;

    const headers = [
      "No",
      "Kamar",
      "Nama Penghuni",
      "Tipe Sewa",
      "Periode",
      "Tagihan",
      "Dibayar",
      "Sisa",
      "Status",
      "Tgl Bayar",
      "Jatuh Tempo",
      "Keterangan",
    ];

    const headerRowIdx = 4;
    const headerRow = sheet.getRow(headerRowIdx);
    headerRow.height = 24;

    headers.forEach((h, idx) => {
      const cell = headerRow.getCell(idx + 1);
      cell.value = h;
      cell.font = { name: "Calibri", size: 10, bold: true, color: { argb: "FFFFFFFF" } };
      cell.fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: "FF4F46E5" },
      };
      cell.alignment = {
        vertical: "middle",
        horizontal:
          idx === 0 || idx === 1 || idx === 3 || idx === 8
            ? "center"
            : idx >= 5 && idx <= 7
            ? "right"
            : "left",
      };
      cell.border = {
        top: { style: "thin", color: { argb: "FF4338CA" } },
        bottom: { style: "thin", color: { argb: "FF4338CA" } },
      };
    });

    const currencyFmt = '"Rp" #,##0';
    const firstDataRow = headerRowIdx + 1;

    payments.forEach((p, idx) => {
      const tipe =
        p.tipePeriode === "mingguan" || p.tipePeriode === "harian"
          ? (p.tipePeriode as TipeSewaType)
          : "bulanan";
      const unitRate =
        p.penghuni.tipeSewa === tipe
          ? p.penghuni.tarifBulanan
          : TIPE_SEWA_META[tipe].defaultTarif;
      const tagihan = unitRate * (p.jumlahUnit || 1);
      const sisa = Math.max(0, tagihan - p.jumlahBayar);
      const statusMeta = getStatusBayarMeta(p.statusBayar);

      const row = sheet.getRow(firstDataRow + idx);
      row.height = 20;

      const values = [
        idx + 1,
        p.penghuni.noKamar,
        p.penghuni.nama,
        getTipeSewaMeta(p.tipePeriode).label,
        formatPembayaranPeriode(p),
        tagihan,
        p.jumlahBayar,
        sisa,
        statusMeta.label,
        p.tanggalBayar ? formatDate(p.tanggalBayar) : "—",
        formatDate(p.jatuhTempo),
        (p.keterangan || "—").replace(/[\r\n]+/g, " "),
      ];

      values.forEach((val, colIdx) => {
        const cell = row.getCell(colIdx + 1);
        cell.value = val;
        cell.font = { name: "Calibri", size: 10, color: { argb: "FF1E293B" } };
        if (idx % 2 === 1) {
          cell.fill = {
            type: "pattern",
            pattern: "solid",
            fgColor: { argb: "FFF8FAFC" },
          };
        }
        cell.border = {
          bottom: { style: "thin", color: { argb: "FFE2E8F0" } },
        };

        if (colIdx === 0 || colIdx === 1 || colIdx === 3 || colIdx === 8) {
          cell.alignment = { vertical: "middle", horizontal: "center" };
        } else if (colIdx >= 5 && colIdx <= 7) {
          cell.alignment = { vertical: "middle", horizontal: "right" };
          cell.numFmt = currencyFmt;
        } else {
          cell.alignment = { vertical: "middle", horizontal: "left" };
        }

        if (colIdx === 8) {
          cell.font = {
            name: "Calibri",
            size: 10,
            bold: true,
            color: {
              argb:
                p.statusBayar === "lunas"
                  ? "FF047857"
                  : p.statusBayar === "belum_bayar"
                  ? "FFBE123C"
                  : "FFB45309",
            },
          };
        }
      });
    });

    // Baris TOTAL
    const totalRowIdx = firstDataRow + payments.length;
    const lastDataRow = Math.max(firstDataRow, totalRowIdx - 1);
    const totalRow = sheet.getRow(totalRowIdx);
    totalRow.height = 24;

    totalRow.getCell(3).value = "TOTAL";
    totalRow.getCell(5).value = `${payments.length} transaksi`;
    if (payments.length > 0) {
      totalRow.getCell(6).value = { formula: `SUM(F${firstDataRow}:F${lastDataRow})` };
      totalRow.getCell(7).value = { formula: `SUM(G${firstDataRow}:G${lastDataRow})` };
      totalRow.getCell(8).value = { formula: `SUM(H${firstDataRow}:H${lastDataRow})` };
    } else {
      totalRow.getCell(6).value = 0;
      totalRow.getCell(7).value = 0;
      totalRow.getCell(8).value = 0;
    }

    for (let c = 1; c <= headers.length; c++) {
      const cell = totalRow.getCell(c);
      cell.font = { name: "Calibri", size: 10, bold: true, color: { argb: "FF0F172A" } };
      cell.fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: "FFF1F5F9" },
      };
      cell.border = {
        top: { style: "thin", color: { argb: "FF94A3B8" } },
        bottom: { style: "double", color: { argb: "FF94A3B8" } },
      };
      if (c >= 6 && c <= 8) {
        cell.alignment = { vertical: "middle", horizontal: "right" };
        cell.numFmt = currencyFmt;
      } else {
        cell.alignment = { vertical: "middle", horizontal: "left" };
      }
    }

    // Auto-fit lebar kolom agar tidak ada teks terpotong atau ########
    const minWidths = [6, 10, 22, 12, 26, 16, 16, 16, 14, 15, 15, 28];
    headers.forEach((h, idx) => {
      const colNumber = idx + 1;
      let maxLen = Math.max(minWidths[idx] || 12, h.length + 3);
      for (let r = firstDataRow; r <= totalRowIdx; r++) {
        const val = sheet.getRow(r).getCell(colNumber).value;
        if (val !== null && val !== undefined && typeof val !== "object") {
          const strLen = String(val).length + 4;
          if (strLen > maxLen) maxLen = strLen;
        }
      }
      sheet.getColumn(colNumber).width = Math.min(44, maxLen);
    });

    const buffer = await workbook.xlsx.writeBuffer();
    const periodSlug = bulanFilter
      ? `${NAMA_BULAN[bulanFilter - 1]?.toLowerCase()}-${tahunParam}`
      : `tahun-${tahunParam}`;

    return new Response(buffer, {
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="laporan-kosuntai-${periodSlug}.xlsx"`,
      },
    });
  } catch (error) {
    console.error("GET /api/laporan/export error:", error);
    return NextResponse.json(
      { error: "Gagal mengekspor laporan Excel" },
      { status: 500 }
    );
  }
}
