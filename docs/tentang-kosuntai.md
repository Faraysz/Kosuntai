# Tentang Kosuntai

**Kosuntai** adalah aplikasi web **Sistem Informasi Manajemen Pembayaran Kos** yang dirancang untuk membantu pemilik atau pengelola kos mencatat, memantau, dan menagih pembayaran kamar secara rapi dan akurat.

---

## Masalah yang Diselesaikan

Dalam pengelolaan kos sehari-hari, pencatatan manual sering menimbulkan kesalahan seperti:
- **Tagihan ganda (*double charge*)** atau lupa menagih penghuni yang jatuh tempo.
- Kesulitan mencatat pembayaran yang **tidak seragam** — misalnya bayar DP/cicilan sebagian, bayar langsung 2 bulan, 6 bulan, 1 tahun, maupun penghuni harian dan mingguan.
- Sulit melacak siapa saja yang sudah lewat jatuh tempo atau akan jatuh tempo dalam beberapa hari ke depan.

Kosuntai mengatasi masalah tersebut dengan **auto-generate jadwal pembayaran**, **validasi anti-duplikasi & anti-bentrok tanggal**, serta **pengingat jatuh tempo otomatis**.

---

## Skema Sewa & Pembayaran yang Didukung

Kosuntai mendukung tiga skema sewa kamar (lihat `lib/utils.ts` dan `prisma/schema.prisma`):

1. **Bulanan** (default tarif Rp 1.000.000/bulan)
   - Pilihan paket: `1 Bulan`, `2 Bulan`, `3 Bulan`, `6 Bulan`, `1 Tahun (12 Bulan)`, atau `Custom Bulan` (1–36 bulan).
   - Membayar multi-bulan otomatis membuat beberapa record terpisah per bulan sehingga histori tiap bulan tetap tercatat rapi.
2. **Mingguan** (default tarif Rp 150.000/minggu)
   - Pilihan durasi: `1 Minggu (7 Hari)` hingga `4 Minggu (28 Hari)` atau `Custom Minggu`.
3. **Harian** (default tarif Rp 35.000/hari)
   - Pilihan durasi: `1 Hari` hingga `5 Hari` atau `Custom Hari`.

Untuk setiap pencatatan, pemilik kos bisa memilih metode pembayaran:
- **Lunas** (penuh sesuai tarif periode)
- **DP / Setengah** (record pertama berstatus `setengah`, dan untuk paket multi-bulan, bulan-bulan berikutnya otomatis dibuat dengan status `belum_bayar`)
- **Custom Amount** (nominal bebas, termasuk cicilan/pelunasan bertahap via dialog *Tambah Bayar / Cicil*)

---

## Fitur Utama

### 1. Ringkasan Dashboard (`/`)
- Menampilkan statistik **Penghuni Aktif**, jumlah kamar **Lunas Bulan Ini** beserta total pemasukan berjalan, dan **Tunggakan Aktif**.
- Daftar status pembayaran penghuni dengan badge warna (`Lunas`, `Setengah`, `DP`, `Belum Bayar`).
- Panel **Pengingat Jatuh Tempo** untuk tagihan yang sudah lewat tempo atau akan jatuh tempo dalam **7 hari ke depan**.
- Tombol cepat **Tagih WA** (membuka WhatsApp dengan template pesan tagihan terisi otomatis), cetak nota/invoice, dan kirim pengingat ke email pemilik kos.

### 2. Manajemen Penghuni (`/penghuni` dan `/penghuni/[id]`)
- Tambah, edit, cari, filter berdasarkan tipe sewa (`Bulanan`, `Mingguan`, `Harian`) dan status (`Aktif`, `Keluar`), serta hapus penghuni.
- Validasi nomor kamar agar tidak ada dua penghuni berstatus `Aktif` di kamar yang sama.
- Aksi cepat **Tandai Keluar** dan **Sewa Lagi** (untuk penghuni lama yang kembali menyewa).
- Halaman detail penghuni berisi ringkasan kamar, total terbayar, dan riwayat pembayaran lengkap.

### 3. Pencatatan, Pelunasan & Cetak Nota (`/pembayaran`, `/pembayaran/baru`, `/pembayaran/[id]/nota`, `/tagihan/[penghuniId]`)
- Form pencatatan pembayaran baru dengan pratinjau jadwal otomatis sebelum disimpan serta deteksi duplikasi `periodeKey` dan bentrok rentang tanggal.
- Fitur **Lunasi / Cicil** untuk menambah nominal pembayaran pada tagihan DP/Setengah hingga lunas, serta **Edit Total & Periode** atau hapus catatan.
- Halaman cetak **Nota Pembayaran** (`/pembayaran/[id]/nota`) untuk pembayaran yang masuk dan **Invoice Tagihan** (`/tagihan/[penghuniId]`) untuk penghuni yang belum membayar.

### 4. Laporan Keuangan & Ekspor Data (`/laporan`)
- Filter laporan berdasarkan **bulan** dan **tahun**.
- Grafik pemasukan bulanan menggunakan **Recharts**.
- Ekspor laporan transaksi dalam format **CSV** (UTF-8 BOM dengan pemisah titik koma `;` agar rapi di Excel) dan **Excel (`.xlsx`)** melalui `/api/laporan/export`.

### 5. Notifikasi Email & Profil Admin (`/profil`)
- Pengingat tagihan ke email pemilik kos secara manual dari dashboard (`/api/reminders/email`), notifikasi otomatis saat ada pembayaran/pelunasan masuk, serta endpoint cron `/api/cron/reminders` (mendukung **Resend** atau **SMTP / Nodemailer**).
- Halaman **Profil Admin** (`/profil`) untuk mengubah nama pemilik, nama kos, email, dan password akun.

---

## Teknologi yang Digunakan

Berdasarkan `package.json` dan konfigurasi proyek:
- **Framework**: Next.js 16 (`16.5.1`, App Router + Turbopack) & React 19
- **Bahasa**: TypeScript
- **Styling & UI**: Tailwind CSS v4, komponen UI berbasis Radix UI, Lucide React, Sonner, font self-hosted Inter & JetBrains Mono
- **Database & ORM**: Neon (Serverless PostgreSQL) dengan Prisma ORM (`@prisma/client`)
- **Autentikasi**: NextAuth.js (`CredentialsProvider` + sesi JWT, enkripsi password `bcryptjs`)
- **Form & Validasi**: React Hook Form + Zod
- **Visualisasi & Ekspor**: Recharts, ExcelJS
- **Email**: Resend API / Nodemailer
