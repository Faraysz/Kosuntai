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
  tipeSewa: z.enum(["bulanan", "mingguan", "harian"]),
  tarifBulanan: z.coerce
    .number()
    .int("Tarif harus bilangan bulat")
    .min(5000, "Tarif minimal Rp 5.000")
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

export const MINGGUAN_OPTIONS = [
  { value: "1", label: "1 Minggu (7 Hari)" },
  { value: "2", label: "2 Minggu (14 Hari)" },
  { value: "3", label: "3 Minggu (21 Hari)" },
  { value: "4", label: "4 Minggu (28 Hari)" },
  { value: "custom", label: "Custom Minggu" },
] as const;

export const HARIAN_OPTIONS = [
  { value: "1", label: "1 Hari" },
  { value: "2", label: "2 Hari" },
  { value: "3", label: "3 Hari" },
  { value: "4", label: "4 Hari" },
  { value: "5", label: "5 Hari" },
  { value: "custom", label: "Custom Hari" },
] as const;

export const pembayaranBatchSchema = z
  .object({
    penghuniId: z.string().min(1, "Pilih penghuni terlebih dahulu"),
    tipePeriode: z.enum(["bulanan", "mingguan", "harian"]).default("bulanan"),
    bulanMulai: z.coerce.number().int().min(1).max(12).optional(),
    tahunMulai: z.coerce.number().int().min(2020).max(2100).optional(),
    tanggalMulai: z.string().optional(),
    periodeTipe: z.enum(["1", "2", "3", "4", "5", "6", "12", "custom"]).default("1"),
    customUnit: z.coerce.number().int().min(1).max(90).optional(),
    customBulan: z.coerce.number().int().min(1).max(36).optional(),
    statusPilihan: z.enum(["lunas", "setengah", "custom"]),
    customAmount: z.coerce.number().int().min(0).optional(),
    tanggalBayar: z.string().min(1, "Tanggal bayar wajib diisi"),
    keterangan: z.string().max(300, "Keterangan maksimal 300 karakter").optional(),
  })
  .superRefine((data, ctx) => {
    if (data.tipePeriode === "bulanan") {
      if (!data.bulanMulai || !data.tahunMulai) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["bulanMulai"],
          message: "Bulan dan tahun mulai wajib dipilih",
        });
      }
      if (data.periodeTipe === "custom") {
        const val = data.customUnit ?? data.customBulan;
        if (!val || val < 1 || val > 36) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["customUnit"],
            message: "Masukkan jumlah bulan (1–36)",
          });
        }
      }
    } else {
      if (!data.tanggalMulai) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["tanggalMulai"],
          message: "Tanggal mulai sewa wajib diisi",
        });
      }
      if (data.periodeTipe === "custom" && (!data.customUnit || data.customUnit < 1)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["customUnit"],
          message:
            data.tipePeriode === "mingguan"
              ? "Masukkan jumlah minggu (minimal 1)"
              : "Masukkan jumlah hari (minimal 1)",
        });
      }
    }

    if (
      data.statusPilihan === "custom" &&
      (data.customAmount === undefined || data.customAmount < 1000)
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["customAmount"],
        message: "Masukkan nominal pembayaran minimal Rp 1.000",
      });
    }
  });

export const updatePembayaranSchema = z.object({
  mode: z.enum(["set", "tambah"]).default("set"),
  jumlahBayar: z.coerce.number().int().min(0, "Nominal tidak boleh negatif"),
  statusBayar: z.enum(["lunas", "setengah", "dp", "belum_bayar"]).optional(),
  keterangan: z.string().max(300).optional().nullable(),
  tanggalBayar: z.string().optional().nullable(),
  jatuhTempo: z.string().optional().nullable(),
  tipePeriode: z.enum(["bulanan", "mingguan", "harian"]).optional(),
  bulan: z.coerce.number().int().min(1).max(12).optional(),
  tahun: z.coerce.number().int().min(2020).max(2100).optional(),
  periodeMulai: z.string().optional().nullable(),
  periodeSelesai: z.string().optional().nullable(),
  jumlahUnit: z.coerce.number().int().min(1).max(90).optional(),
});

export const penghuniStatusSchema = z.object({
  status: z.enum(["aktif", "keluar"]),
});

export const profileSchema = z
  .object({
    name: z.string().min(2, "Nama pemilik minimal 2 karakter").max(80),
    kosName: z
      .string()
      .min(2, "Nama kos minimal 2 karakter")
      .max(100, "Nama kos maksimal 100 karakter"),
    email: z.string().email("Format email tidak valid"),
    currentPassword: z.string().optional(),
    newPassword: z.string().optional(),
    confirmPassword: z.string().optional(),
  })
  .superRefine((data, ctx) => {
    const wantsPasswordChange = Boolean(
      data.newPassword?.trim() || data.confirmPassword?.trim()
    );
    if (wantsPasswordChange) {
      if (!data.currentPassword || data.currentPassword.length < 1) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["currentPassword"],
          message: "Masukkan password saat ini untuk mengganti password",
        });
      }
      if (!data.newPassword || data.newPassword.length < 6) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["newPassword"],
          message: "Password baru minimal 6 karakter",
        });
      }
      if (data.newPassword !== data.confirmPassword) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["confirmPassword"],
          message: "Konfirmasi password baru tidak cocok",
        });
      }
    }
  });

export type LoginInput = z.infer<typeof loginSchema>;
export type ProfileInput = z.infer<typeof profileSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
export type PenghuniInput = z.infer<typeof penghuniSchema>;
export type PembayaranBatchInput = z.infer<typeof pembayaranBatchSchema>;
export type UpdatePembayaranInput = z.infer<typeof updatePembayaranSchema>;
