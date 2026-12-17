# Panduan Deploy Kosuntai ke Vercel

Kosuntai sudah dikonfigurasi agar siap dijalankan di **Vercel** bersama **Neon Serverless PostgreSQL**.

---

## Ringkasan Konfigurasi Vercel yang Sudah Disiapkan

1. **`vercel.json`**
   - `framework: "nextjs"`
   - `regions: ["sin1"]` — menempatkan Serverless Functions di **Singapura (`sin1`)**, satu region dengan database Neon (`ap-southeast-1`) agar latensi query minimal (dan kompatibel dengan Vercel Hobby maupun Pro).
   - `crons`: memanggil `/api/cron/reminders` setiap hari pukul `01:00 UTC` (`08:00 WIB`).
2. **`package.json`**
   - `"build": "prisma generate && next build"` dan `"postinstall": "prisma generate"` agar Prisma Client selalu ter-generate meskipun `node_modules` di-cache oleh Vercel.
3. **`prisma/schema.prisma`**
   - `binaryTargets = ["native", "rhel-openssl-3.0.x"]` agar query engine Prisma cocok dengan runtime Linux serverless Vercel.
   - `url = env("DATABASE_URL")` (pooled Neon) dan `directUrl = env("DATABASE_URL_UNPOOLED")` (direct Neon).
4. **Serverless Background Tasks (`after()`)**
   - Notifikasi email saat mencatat/melunasi pembayaran di `app/api/pembayaran/route.ts` dan `app/api/pembayaran/[id]/route.ts` menggunakan `after()` dari `next/server` agar tidak terhenti ketika response API dikirim di Vercel Functions.
5. **Health Check & Cron Security**
   - Endpoint `/api/health` untuk mengecek koneksi database setelah deploy.
   - Endpoint `/api/cron/reminders` mewajibkan `CRON_SECRET` di environment production.

---

## Langkah Deploy ke Vercel

### 1. Push Kode ke GitHub
Pastikan semua perubahan terbaru sudah di-commit dan di-push ke repository GitHub (`origin`):

```bash
git add .
git commit -m "chore: prepare Kosuntai for Vercel deployment"
git push origin main
```

*(File `.env` dan `.neon` tetap terabaikan oleh `.gitignore`, sedangkan `.env.example` ikut ter-commit sebagai referensi.)*

### 2. Import Project di Vercel
1. Buka [Vercel Dashboard](https://vercel.com/new) dan login menggunakan akun GitHub.
2. Pilih **Import Git Repository** → pilih repository **Kosuntai**.
3. Pastikan **Framework Preset** adalah **Next.js** (otomatis terdeteksi).

### 3. Isi Environment Variables di Vercel
Pada bagian **Environment Variables** sebelum klik **Deploy** (atau di **Project Settings → Environment Variables**), isi variabel berikut (ambil nilai aslinya dari file `.env` lokal / dashboard Neon):

| Nama Variabel | Wajib | Keterangan |
| --- | --- | --- |
| `DATABASE_URL` | Ya | Connection string Neon **pooled** (`...-pooler.ap-southeast-1.aws.neon.tech/...?sslmode=require`) |
| `DATABASE_URL_UNPOOLED` | Ya | Connection string Neon **direct / unpooled** (tanpa `-pooler`) |
| `NEXTAUTH_SECRET` | Ya | Secret acak minimal 32 karakter (mis. hasil `openssl rand -base64 32`) |
| `NEXTAUTH_URL` | Disarankan (Production) | Isi URL production Vercel Anda, mis. `https://kosuntai.vercel.app` (jangan isi `http://localhost:3000` di Production) |
| `TZ` | Disarankan | Isi `Asia/Jakarta` agar perhitungan tanggal/bulan berjalan dalam WIB (UTC+7) |
| `CRON_SECRET` | Ya (untuk Cron) | Secret acak (`openssl rand -hex 32`) — Vercel otomatis mengirim header `Authorization: Bearer <CRON_SECRET>` ke `/api/cron/reminders` |
| `RESEND_API_KEY` atau `SMTP_*` | Opsional | Isi `RESEND_API_KEY` **atau** `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `EMAIL_FROM` jika ingin notifikasi email aktif |

### 4. Sinkronkan Skema Database (Jika Menggunakan Database Neon Baru)
Jika memakai database Neon yang sudah dipakai di lokal, tabelnya sudah tersedia. Jika membuat database/branch Neon baru untuk production:

```bash
npx prisma db push
```

### 5. Verifikasi Setelah Deploy
Setelah status deploy di Vercel menjadi **Ready**:
1. Buka `https://<domain-vercel-anda>/api/health` → pastikan merespons `{"ok":true,"db":"connected",...}`.
2. Buka `https://<domain-vercel-anda>/login` dan uji masuk, buka Dashboard (`/`), Penghuni, Pembayaran, dan Laporan.
