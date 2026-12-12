# Kosuntai — Sistem Informasi Manajemen Pembayaran Kos

**Kosuntai** adalah aplikasi web untuk pemilik kos guna mencatat dan memantau pembayaran kamar secara akurat (DP/setengah, lunas 1 bulan, 2 bulan, 3 bulan, 6 bulan, hingga 1 tahun) agar terhindar dari kesalahan tagih (*double charge* atau lupa menagih) serta memiliki sistem pengingat jatuh tempo otomatis.

---

## Fitur Utama

1. **Autentikasi Pemilik Kos (NextAuth.js)**
   - Registrasi akun pemilik kos beserta nama properti kos (`kosName`) dan login berbasis email + password terenkripsi (`bcryptjs`) dengan sesi JWT.
2. **Dashboard Ringkasan & Sistem Pengingat**
   - Statistik penghuni aktif, status lunas bulan berjalan, dan total tunggakan.
   - Daftar status pembayaran penghuni bulan berjalan dengan indikator warna (hijau = Lunas, kuning = Setengah/DP, merah = Belum Bayar).
   - Panel pengingat otomatis untuk tagihan yang lewat tempo atau jatuh tempo dalam **7 hari ke depan**.
3. **Manajemen Penghuni**
   - Tambah, edit, cari, filter (`Aktif` / `Keluar`), dan hapus penghuni dengan dialog konfirmasi.
   - Halaman detail penghuni berisi riwayat pembayaran lengkap.
4. **Pencatatan Pembayaran Fleksibel (Auto-Generate & Anti-Duplikasi)**
   - Pilihan periode: `1 bulan`, `2 bulan`, `3 bulan`, `6 bulan`, `1 tahun`, atau `Custom` (1–36 bulan).
   - Pilihan status: `Lunas`, `DP / Setengah` (record pertama `setengah`, bulan berikutnya otomatis `belum_bayar`), atau `Custom Amount`.
   - **Pratinjau Otomatis** sebelum simpan dan validasi anti-duplikasi untuk kombinasi `(penghuniId, bulan, tahun)`.
5. **Laporan Keuangan & Ekspor CSV**
   - Filter berdasarkan bulan dan tahun.
   - Grafik pemasukan bulanan menggunakan **Recharts**.
   - Unduh laporan transaksi dalam format `.csv` (UTF-8 BOM, siap buka di Microsoft Excel).

---

## Tech Stack

- **Framework**: Next.js (App Router, TypeScript)
- **Styling**: Tailwind CSS + komponen UI bergaya shadcn/ui (Radix UI)
- **Database**: Neon (Serverless PostgreSQL)
- **ORM**: Prisma
- **Auth**: NextAuth.js (Credentials Provider + JWT)
- **Forms & Validation**: React Hook Form + Zod
- **Charts & Icons**: Recharts, Lucide React, Sonner

---

## Panduan Setup & Menjalankan Lokal

### 1. Clone / Masuk ke Direktori Project
```bash
npm install
```

### 2. Siapkan Database Neon PostgreSQL
1. Buat project baru di [Neon Console](https://console.neon.tech).
2. Ambil dua connection string:
   - **Pooled connection string** (mengandung `-pooler`) untuk `DATABASE_URL`
   - **Direct connection string** (tanpa `-pooler`) untuk `DIRECT_URL`

### 3. Konfigurasi Environment Variables
Salin `.env.example` menjadi `.env`:
```bash
cp .env.example .env
```
Lalu isi nilai pada `.env`:
```env
DATABASE_URL="postgresql://USER:PASSWORD@ep-xxxx-pooler.region.aws.neon.tech/kosuntai?sslmode=require"
DIRECT_URL="postgresql://USER:PASSWORD@ep-xxxx.region.aws.neon.tech/kosuntai?sslmode=require"
NEXTAUTH_SECRET="isi-dengan-string-acak-minimal-32-karakter"
NEXTAUTH_URL="http://localhost:3000"
```
> Anda dapat membuat `NEXTAUTH_SECRET` dengan perintah:
> `openssl rand -base64 32` (atau `node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"`)

### 4. Sinkronisasi Schema Prisma ke Database
```bash
npx prisma generate
npx prisma db push
```
*(Untuk workflow migrasi terstruktur di production, Anda dapat menggunakan `npx prisma migrate dev --name init` dan `npx prisma migrate deploy`.)*

### 5. Jalankan Server Development
```bash
npm run dev
```
Buka `http://localhost:3000` di browser, lalu daftar akun pemilik kos baru di `/register`.

---

## Deploy ke Vercel

1. Push repository ke GitHub/GitLab/Bitbucket.
2. Import project di [Vercel](https://vercel.com).
3. Tambahkan Environment Variables di Vercel Project Settings:
   - `DATABASE_URL` (pooled Neon URL)
   - `DIRECT_URL` (direct Neon URL)
   - `NEXTAUTH_SECRET`
   - `NEXTAUTH_URL` (URL domain production Vercel, mis. `https://kosuntai.vercel.app`)
4. Build command default `npx prisma generate && next build` (atau tambahkan `postinstall: "prisma generate"` di `package.json`).

---

## Struktur Utama

```text
app/
├── (auth)/
│   ├── login/page.tsx
│   └── register/page.tsx
├── (dashboard)/
│   ├── layout.tsx
│   ├── page.tsx
│   ├── penghuni/
│   │   ├── page.tsx
│   │   └── [id]/page.tsx
│   ├── pembayaran/
│   │   ├── page.tsx
│   │   └── baru/page.tsx
│   └── laporan/page.tsx
└── api/
    ├── auth/
    │   ├── [...nextauth]/route.ts
    │   └── register/route.ts
    ├── penghuni/
    │   ├── route.ts
    │   └── [id]/route.ts
    └── pembayaran/
        ├── route.ts
        └── [id]/route.ts
```
