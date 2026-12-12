<div align="center">

# 🏠 Kosuntai

**Sistem Informasi Manajemen Pembayaran Kos untuk Pemilik Kos Modern**

[![Next.js](https://img.shields.io/badge/Next.js-15.x-000000?style=for-the-badge&logo=next.js&logoColor=white)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Prisma](https://img.shields.io/badge/Prisma-ORM-2D3748?style=for-the-badge&logo=prisma&logoColor=white)](https://www.prisma.io/)
[![Neon](https://img.shields.io/badge/Neon-Serverless%20Postgres-00E599?style=for-the-badge&logo=postgresql&logoColor=white)](https://neon.tech/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white)](https://tailwindcss.com/)
[![License](https://img.shields.io/badge/License-MIT-4CAF50?style=for-the-badge)](LICENSE)

</div>

---

## 🎯 Tentang Proyek Ini

**Kosuntai** adalah aplikasi web yang dirancang khusus untuk membantu **pemilik kos** mencatat dan memantau pembayaran kamar secara akurat. 

Aplikasi ini mendukung berbagai skema pembayaran — mulai dari DP/setengah bulan, lunas 1 bulan, hingga cicilan 2, 3, 6, bahkan 12 bulan — sehingga pemilik kos terhindar dari kesalahan tagih (*double charge* atau lupa menagih) serta dilengkapi dengan **sistem pengingat jatuh tempo otomatis**.

---

## ✨ Fitur Utama

| Fitur | Deskripsi |
|---------|-------------|
| 🔐 **Autentikasi Aman** | Registrasi & login pemilik kos menggunakan **NextAuth.js** dengan enkripsi `bcryptjs` dan sesi JWT. |
| 📊 **Dashboard Ringkasan** | Statistik penghuni aktif, status lunas bulan berjalan, total tunggakan, dan panel pengingat otomatis untuk tagihan lewat tempo atau jatuh tempo dalam **7 hari ke depan**. |
| 🧑‍🤝‍🧑 **Manajemen Penghuni** | Tambah, edit, cari, filter (`Aktif` / `Keluar`), dan hapus data penghuni. Dilengkapi halaman detail dengan riwayat pembayaran lengkap. |
| 💸 **Pencatatan Pembayaran Fleksibel** | Pilihan periode: 1, 2, 3, 6, 12 bulan, atau **Custom** (1–36 bulan). Mendukung status `Lunas`, `DP / Setengah`, dan `Custom Amount`. Dilengkapi **pratinjau otomatis** dan validasi anti-duplikasi. |
| 📈 **Laporan Keuangan & Ekspor CSV** | Filter laporan per bulan/tahun, visualisasi grafik pemasukan bulanan dengan **Recharts**, serta unduh laporan transaksi dalam format `.csv` (UTF-8 BOM, siap dibuka di Microsoft Excel). |

---

## 🛠️ Tech Stack

| Komponen | Teknologi |
| :--- | :--- |
| **Framework** | [Next.js](https://nextjs.org/) (App Router, TypeScript) |
| **Styling & UI** | [Tailwind CSS](https://tailwindcss.com/) + [shadcn/ui](https://ui.shadcn.com/) (Radix UI) |
| **Database** | [Neon](https://neon.tech/) (Serverless PostgreSQL) |
| **ORM** | [Prisma](https://www.prisma.io/) |
| **Authentication** | [NextAuth.js](https://next-auth.js.org/) (Credentials Provider + JWT) |
| **Forms & Validation** | [React Hook Form](https://react-hook-form.com/) + [Zod](https://zod.dev/) |
| **Charts & Icons** | [Recharts](https://recharts.org/), [Lucide React](https://lucide.dev/), [Sonner](https://sonner.emilkowal.ski/) |

---

## 📂 Struktur Proyek

```text
Kosuntai/
├── app/
│   ├── (auth)/                 # Halaman login & register
│   ├── (dashboard)/            # Area utama aplikasi (dilindungi auth)
│   │   ├── page.tsx            # Dashboard ringkasan & pengingat
│   │   ├── penghuni/           # Manajemen data penghuni
│   │   ├── pembayaran/         # Pencatatan & riwayat pembayaran
│   │   └── laporan/            # Laporan keuangan & ekspor CSV
│   └── api/                    # API Routes (Auth, Penghuni, Pembayaran)
├── components/                 # Komponen UI reusable (shadcn/ui & custom)
├── lib/                        # Utilitas, konfigurasi Prisma, dan helper
├── prisma/
│   └── schema.prisma           # Skema database PostgreSQL
├── types/                      # Definisi TypeScript
├── public/                     # Aset statis (favicon, logo)
├── DESIGN.md                   # Dokumentasi desain sistem
├── AGENTS.md                   # Panduan untuk AI coding agents
├── next.config.ts              # Konfigurasi Next.js
├── package.json                # Dependensi & skrip npm
└── tsconfig.json               # Konfigurasi TypeScript
