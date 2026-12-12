import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().email("Format email tidak valid"),
  password: z.string().min(6, "Password minimal 6 karakter"),
});

export const registerSchema = z.object({
  name: z.string().min(2, "Nama minimal 2 karakter").max(80, "Nama terlalu panjang"),
  kosName: z.string().min(2, "Nama kos minimal 2 karakter").max(100, "Nama kos terlalu panjang"),
  email: z.string().email("Format email tidak valid"),
  password: z.string().min(6, "Password minimal 6 karakter"),
});

export const penghuniSchema = z.object({
  nama: z.string().min(2, "Nama penghuni minimal 2 karakter").max(100),
  noKamar: z.string().min(1, "Nomor kamar wajib diisi").max(20),
  noHp: z
    .string()
    .min(8, "Nomor HP minimal 8 digit")
    .max(20, "Nomor HP maksimal 20 karakter")
    .regex(/^[0-9+\-\s()]+$/, "Nomor HP hanya boleh berisi angka dan simbol telepon"),
  tarifBulanan: z.coerce
    .number()
    .int("Tarif harus bilangan bulat")
    .min(50000, "Tarif minimal Rp 50.000")
    .max(100000000, "Tarif terlalu besar"),
  tanggalMasuk: z.string().min(1, "Tanggal masuk wajib diisi"),
  status: z.enum(["aktif", "keluar"]),
});

export const PERIODE_OPTIONS = [
  { value: "1", label: "1 Bulan", months: 1 },
  { value: "2", label: "2 Bulan", months: 2 },
  { value: "3", label: "3 Bulan", months: 3 },
  { value: "6", label: "6 Bulan", months: 6 },
  { value: "12", label: "1 Tahun (12 Bulan)", months: 12 },
  { value: "custom", label: "Custom Bulan", months: 0 },
] as const;

export const pembayaranBatchSchema = z
  .object({
    penghuniId: z.string().min(1, "Pilih penghuni terlebih dahulu"),
    bulanMulai: z.coerce.number().int().min(1).max(12),
    tahunMulai: z.coerce.number().int().min(2020).max(2100),
    periodeTipe: z.enum(["1", "2", "3", "6", "12", "custom"]),
    customBulan: z.coerce.number().int().min(1).max(36).optional(),
    statusPilihan: z.enum(["lunas", "setengah", "custom"]),
    customAmount: z.coerce.number().int().min(0).optional(),
    tanggalBayar: z.string().min(1, "Tanggal bayar wajib diisi"),
    keterangan: z.string().max(300, "Keterangan maksimal 300 karakter").optional(),
  })
  .superRefine((data, ctx) => {
    if (data.periodeTipe === "custom" && (!data.customBulan || data.customBulan < 1)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["customBulan"],
        message: "Masukkan jumlah bulan (minimal 1 bulan)",
      });
    }
    if (data.statusPilihan === "custom" && (data.customAmount === undefined || data.customAmount < 1000)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["customAmount"],
        message: "Masukkan nominal pembayaran minimal Rp 1.000",
      });
    }
  });

export const updatePembayaranSchema = z.object({
  jumlahBayar: z.coerce.number().int().min(0, "Nominal tidak boleh negatif"),
  statusBayar: z.enum(["lunas", "setengah", "dp", "belum_bayar"]),
  keterangan: z.string().max(300).optional().nullable(),
  tanggalBayar: z.string().optional().nullable(),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
export type PenghuniInput = z.infer<typeof penghuniSchema>;
export type PembayaranBatchInput = z.infer<typeof pembayaranBatchSchema>;
export type UpdatePembayaranInput = z.infer<typeof updatePembayaranSchema>;
