# 🎨 Kosuntai Design System

**Sistem Informasi Manajemen Pembayaran Kos**  
*Version 1.0 | December 2026*

---

## 📖 Table of Contents

1. [Design Philosophy](#design-philosophy)
2. [Color System](#color-system)
3. [Typography](#typography)
4. [Spacing System](#spacing-system)
5. [Border Radius & Shadows](#border-radius--shadows)
6. [Components](#components)
7. [Page Layouts](#page-layouts)
8. [Responsive Breakpoints](#responsive-breakpoints)
9. [Accessibility](#accessibility)
10. [Tailwind Config](#tailwind-config)

---

## 🎯 Design Philosophy

### Core Principles

1. **Clarity Over Decoration** — Setiap elemen harus punya tujuan jelas. Tidak ada dekorasi tanpa fungsi.
2. **One Glance Understanding** — User paham status pembayaran hanya dengan melihat sekilas (color coding).
3. **Reduced Cognitive Load** — Form dibagi jadi step-step kecil agar user tidak overwhelmed.
4. **Trust Through Precision** — Desain rapi dan konsisten membangun kepercayaan bahwa data akurat.
5. **Mobile-First Thinking** — 70% pemilik kos akses via mobile, semua fitur harus sempurna di layar kecil.

### Design Inspiration

- **Linear** — Clean, modern SaaS aesthetic
- **Vercel Dashboard** — Excellent data visualization
- **Stripe Dashboard** — Beautiful financial UI
- **Notion** — Great information architecture

---

## 🎨 Color System

### Primary Colors (Brand)

| Token | Hex | Usage |
|-------|-----|-------|
| `primary-50` | `#EEF2FF` | Backgrounds, hover states |
| `primary-100` | `#E0E7FF` | Selected states, badges |
| `primary-500` | `#6366F1` | Primary buttons, links |
| `primary-600` | `#4F46E5` | Hover states |
| `primary-700` | `#4338CA` | Active states |

### Status Colors (Payment Status)

| Status | Background | Text | Icon | Badge Class |
|--------|-----------|------|------|-------------|
| ✅ Lunas | `#ECFDF5` | `#047857` | `Check` | `badge-success` |
| ½ Setengah/DP | `#FFFBEB` | `#B45309` | `AlertCircle` | `badge-warning` |
| ✗ Belum Bayar | `#FEF2F2` | `#B91C1C` | `X` | `badge-danger` |
| 🎉 Multi-bulan | `#EEF2FF` | `#4338CA` | `Calendar` | `badge-info` |

### Neutral Colors

| Token | Hex | Usage |
|-------|-----|-------|
| `gray-50` | `#F9FAFB` | Page background |
| `gray-100` | `#F3F4F6` | Card borders, dividers |
| `gray-200` | `#E5E7EB` | Input borders |
| `gray-500` | `#6B7280` | Secondary text |
| `gray-700` | `#374151` | Primary text |
| `gray-900` | `#111827` | Headings |

### Color Usage Rules

- **Primary Indigo** → Hanya untuk aksi utama (submit, CTA, active nav)
- **Status colors** → Hanya untuk badge & indikator status pembayaran
- **Jangan campur** status color dengan primary color dalam satu elemen
- **Background halaman** selalu `gray-50`, **card** selalu `white`

---

## 📝 Typography

### Font Family

```css
font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
```

### Type Scale

| Name | Size | Weight | Line Height | Usage |
|------|------|--------|-------------|-------|
| Display | 48px | 800 | 1.1 | Hero sections |
| H1 | 32px | 700 | 1.2 | Page titles |
| H2 | 24px | 700 | 1.3 | Section titles |
| H3 | 20px | 600 | 1.4 | Card titles |
| H4 | 16px | 600 | 1.5 | Subsection titles |
| Body LG | 16px | 400 | 1.6 | Important text |
| Body | 14px | 400 | 1.6 | Default text |
| Body SM | 12px | 400 | 1.5 | Secondary text, metadata |
| Caption | 11px | 500 | 1.4 | Labels (uppercase) |

### Font Weights

- `400` — Regular (body text)
- `500` — Medium (labels, captions)
- `600` — Semibold (headings, buttons)
- `700` — Bold (page titles, values)
- `800` — Extrabold (display/hero)

---

## 📏 Spacing System

**Base unit: 8px grid** — semua spacing kelipatan 8px.

| Token | Value | Usage |
|-------|-------|-------|
| `space-1` | 4px | Tight gaps |
| `space-2` | 8px | Small gaps, icon spacing |
| `space-3` | 12px | Form label to input |
| `space-4` | 16px | Form field gap |
| `space-5` | 20px | Card inner padding (compact) |
| `space-6` | 24px | Card padding default |
| `space-8` | 32px | Section gap |
| `space-10` | 40px | Large section gap |
| `space-12` | 48px | Page section separator |
| `space-16` | 64px | Hero spacing |

### Common Patterns

```
Card padding: 24px
Section gap: 32px
Form field gap: 16px
Button padding: 12px 24px (y, x)
Input padding: 12px 16px (y, x)
```

---

## 🔲 Border Radius & Shadows

### Border Radius

| Token | Value | Usage |
|-------|-------|-------|
| `radius-sm` | 6px | Badges, tags |
| `radius-md` | 8px | Buttons, inputs |
| `radius-lg` | 12px | Cards, modals |
| `radius-xl` | 16px | Large cards |
| `radius-2xl` | 24px | Hero sections |
| `radius-full` | 9999px | Avatars, pills |

### Shadows

| Token | Value | Usage |
|-------|-------|-------|
| `shadow-sm` | `0 1px 2px rgb(0 0 0 / 0.05)` | Cards default |
| `shadow-md` | `0 4px 6px rgb(0 0 0 / 0.1)` | Cards hover |
| `shadow-lg` | `0 10px 15px rgb(0 0 0 / 0.1)` | Dropdowns |
| `shadow-xl` | `0 20px 25px rgb(0 0 0 / 0.1)` | Modals |
| `shadow-primary` | `0 10px 15px rgb(99 102 241 / 0.3)` | Primary buttons |

---

## 🧩 Components

### Buttons

#### Primary Button
```tsx
<button className="
  bg-primary-600 hover:bg-primary-700 
  text-white font-semibold 
  px-6 py-3 rounded-xl 
  shadow-lg shadow-primary-500/30
  transition-all duration-150
  hover:-translate-y-0.5
">
  Catat Pembayaran
</button>
```

#### Secondary Button
```tsx
<button className="
  bg-white border border-gray-200 
  text-gray-700 font-semibold 
  px-6 py-3 rounded-xl
  hover:bg-gray-50
  transition-all duration-150
">
  Batal
</button>
```

#### Button Sizes
- `btn-sm`: `px-4 py-2 text-sm`
- `btn-md`: `px-6 py-3 text-sm` (default)
- `btn-lg`: `px-8 py-4 text-base`

### Inputs

```tsx
<input className="
  w-full px-4 py-3 
  rounded-xl border border-gray-200
  focus:border-primary-500 
  focus:ring-2 focus:ring-primary-100
  outline-none transition
" />
```

### Status Badge

```tsx
// Lunas
<span className="px-3 py-1 bg-green-100 text-green-700 text-xs font-semibold rounded-full">
  ✓ Lunas
</span>

// Setengah
<span className="px-3 py-1 bg-amber-100 text-amber-700 text-xs font-semibold rounded-full">
  ½ Setengah
</span>

// Belum Bayar
<span className="px-3 py-1 bg-red-100 text-red-700 text-xs font-semibold rounded-full">
  ✗ Belum Bayar
</span>

// Multi-bulan
<span className="px-3 py-1 bg-indigo-100 text-indigo-700 text-xs font-semibold rounded-full">
  🎉 Bayar 6 bulan
</span>
```

### Stat Card

```tsx
<div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm">
  <div className="flex items-center justify-between mb-3">
    <div className="w-10 h-10 bg-primary-100 rounded-xl flex items-center justify-center">
      <Icon className="text-primary-600" />
    </div>
    <span className="text-xs font-semibold bg-green-50 text-green-600 px-2 py-1 rounded-full">
      +2
    </span>
  </div>
  <div className="text-2xl font-bold text-gray-900">Rp 18.2 Jt</div>
  <div className="text-sm text-gray-500">Pemasukan Bulan Ini</div>
</div>
```

### Avatar (Initials)

```tsx
<div className="w-10 h-10 bg-primary-100 text-primary-700 rounded-xl flex items-center justify-center font-bold">
  BS
</div>
```

**Color variants untuk avatar** (rotate berdasarkan nama):
- `bg-primary-100 text-primary-700`
- `bg-purple-100 text-purple-700`
- `bg-pink-100 text-pink-700`
- `bg-amber-100 text-amber-700`
- `bg-emerald-100 text-emerald-700`

---

## 📐 Page Layouts

### 1. Login Page

**Structure:**
- Full-screen gradient background (`primary-500 → primary-600 → purple-700`)
- Centered card (max-width 448px)
- Logo/icon di atas card
- Judul "Selamat datang 👋"
- Form email + password
- Link "Daftar sekarang"

**Key Elements:**
- Card: `bg-white rounded-2xl shadow-2xl p-8`
- Button: full-width dengan `shadow-lg shadow-primary-500/30`
- Input: `rounded-xl` (lebih rounded dari input biasa)

### 2. Dashboard

**Structure:**
```
┌─────────────────────────────────────────────────┐
│ Sidebar (256px)  │  Main Content               │
│                  │                              │
│ - Logo           │  Header + CTA Button         │
│ - Nav Menu       │                              │
│   - Dashboard ●  │  ┌────┐ ┌────┐ ┌────┐ ┌────┐│
│   - Penghuni     │  │Stat│ │Stat│ │Stat│ │Stat││
│   - Pembayaran   │  └────┘ └────┘ └────┘ └────┘│
│   - Laporan      │                              │
│   - Pengaturan   │  ┌──────────────┐ ┌────────┐│
│                  │  │ Status Bulan │ │Reminder││
│                  │  │              │ │        ││
│                  │  │              │ │        ││
│                  │  └──────────────┘ └────────┘│
└─────────────────────────────────────────────────┘
```

**Stats Cards (4 kolom di desktop, 2 di mobile):**
1. 👥 Total Penghuni (primary icon)
2. ✅ Pemasukan Bulan Ini (success icon)
3. ⏳ Tunggakan (warning icon)
4. 🔔 Jatuh Tempo (danger icon)

**Status Pembayaran Table:**
- Avatar (initials) + Nama + Kamar + Tarif
- Badge status di kanan
- Hover: `bg-gray-50`

**Reminder Panel (sidebar kanan):**
- Card dengan list jatuh tempo
- Warna card berdasarkan urgensi:
  - Merah (`bg-red-50`) → "Besok!"
  - Kuning (`bg-amber-50`) → "3-7 hari"

### 3. Catat Pembayaran (FITUR UTAMA)

**Structure:**
```
┌────────────────────────────────────────┐
│ ← Kembali                              │
│ Catat Pembayaran Baru                  │
│ Fleksibel: setengah, lunas, dll        │
├────────────────────────────────────────┤
│                                        │
│ ① Pilih Penghuni                       │
│   [Dropdown penghuni_____________]     │
│                                        │
├────────────────────────────────────────┤
│                                        │
│ ② Periode Pembayaran                   │
│   [1Bln] [2Bln] [3Bln] [6Bln] [1Thn]  │
│   [Custom]                             │
│                                        │
├────────────────────────────────────────┤
│                                        │
│ ③ Status Pembayaran                    │
│   ┌──────┐ ┌──────┐ ┌──────┐          │
│   │  ✅  │ │  ½   │ │  💵  │          │
│   │Lunas │ │Seteng│ │Custom│          │
│   └──────┘ └──────┘ └──────┘          │
│                                        │
├────────────────────────────────────────┤
│                                        │
│ ④ Detail Pembayaran                    │
│   [Tanggal____] [Metode____]           │
│   [Catatan____________________]        │
│                                        │
├────────────────────────────────────────┤
│  📋 Ringkasan                          │
│  ┌──────────────────────────────────┐  │
│  │ Penghuni: Budi Santoso           │  │
│  │ Periode: Desember 2026           │  │
│  │ Status: ✓ Lunas                  │  │
│  │ ─────────────────────────────── │  │
│  │ Total: Rp 750.000                │  │
│  └──────────────────────────────────┘  │
│  ℹ️ Sistem akan otomatis membuat 1     │
│     record untuk bulan Desember 2026   │
│                                        │
│   [Batal]          [💾 Simpan]         │
└────────────────────────────────────────┘
```

**Key Design Decisions:**
- **Stepped form** (①②③④) → mengurangi cognitive load
- **Periode buttons** → quick selection, aktif = `border-primary-500 bg-primary-50`
- **Status cards** → visual choice dengan icon besar
- **Summary section** → `bg-gradient-to-br from-primary-50 to-purple-50` untuk menarik perhatian
- **Info box** → `bg-blue-50` untuk menjelaskan auto-generate

### 4. Data Penghuni

**Structure:**
```
┌────────────────────────────────────────┐
│ Data Penghuni              [+ Tambah]  │
│ Kelola semua penghuni kos Anda         │
├────────────────────────────────────────┤
│ [🔍 Cari nama/kamar...] [Status ▼]    │
├────────────────────────────────────────┤
│ Avatar │ Nama     │ Kamar │ Tarif │ Sta│
│────────┼──────────┼───────┼───────┼────│
│ [BS]   │ Budi S.  │ K-1   │ 750K  │ ✓ │
│ [SA]   │ Siti A.  │ K-2   │ 850K  │ ½ │
│ [AF]   │ Ahmad F. │ K-3   │ 750K  │ 🎉│
│ [DL]   │ Dewi L.  │ K-4   │ 900K  │ ✗ │
└────────────────────────────────────────┘
```

**Mobile:** Tabel berubah jadi card stack dengan info penting.

---

## 📱 Responsive Breakpoints

| Breakpoint | Width | Layout Changes |
|-----------|-------|----------------|
| `sm` | 640px | Small tablets |
| `md` | 768px | Stats jadi 2 kolom |
| `lg` | 1024px | Sidebar muncul, stats 4 kolom |
| `xl` | 1280px | Desktop penuh |
| `2xl` | 1536px | Large desktop |

### Mobile-Specific Patterns

1. **Sidebar** → Berubah jadi **Bottom Navigation Bar** (fixed di bawah)
2. **Stats Grid** → `grid-cols-2` (dari 4)
3. **Form Pembayaran** → Single column, periode buttons jadi scrollable
4. **Tabel Penghuni** → Berubah jadi card stack
5. **Reminder Panel** → Pindah ke bawah status pembayaran
6. **Spacing** → Padding dikurangi (`p-4` dari `p-8`)

### Bottom Navigation (Mobile)

```
┌────────────────────────────────────────┐
│                                        │
│            (Content)                   │
│                                        │
├────────────────────────────────────────┤
│  🏠     👥     💰     📈     ⚙️       │
│ Home   Pengh.  Bayar  Lap.   Setting  │
└────────────────────────────────────────┘
```

---

## ✨ Animation

### Timing

```css
--transition-fast: 150ms ease;   /* Micro-interactions */
--transition-normal: 200ms ease; /* Standard */
--transition-slow: 300ms ease;   /* Complex */
```

### Common Animations

| Element | Animation |
|---------|-----------|
| Button hover | `translateY(-1px)` + shadow increase |
| Card hover | Shadow `sm → md` |
| Page transition | `fadeIn` (opacity 0→1, translateY 10→0) |
| Modal | `fadeIn` + scale 0.95→1 |
| Toast notification | `slideIn` from right |

### Reduced Motion

```css
@media (prefers-reduced-motion: reduce) {
  * {
    animation-duration: 0.01ms !important;
    transition-duration: 0.01ms !important;
  }
}
```

---

## ♿ Accessibility

### Color Contrast (WCAG 2.1 AA)

✅ Gray 900 on White — 16.1:1  
✅ Gray 700 on White — 10.2:1  
✅ White on Primary 600 — 4.6:1  
✅ Success 700 on Success 50 — 7.2:1  
✅ Danger 700 on Danger 50 — 7.5:1  

### Focus States

```css
:focus-visible {
  outline: 2px solid var(--primary-500);
  outline-offset: 2px;
}
```

### Rules

- Semua icon-only button harus punya `aria-label`
- Form input harus punya `<label>` yang terhubung via `htmlFor`/`id`
- Gunakan semantic HTML (`<button>`, `<a>`, `<nav>`, `<main>`)
- Status badge harus punya text, bukan hanya warna (color-blind friendly)
- Skip-to-content link di setiap halaman

---

## 🎭 Icons

**Library:** [Lucide React](https://lucide.dev/)

```bash
npm install lucide-react
```

### Icon Mapping

| Context | Icon | Size | Color |
|---------|------|------|-------|
| Lunas | `Check` | 16px | `text-green-600` |
| Belum Bayar | `X` | 16px | `text-red-600` |
| Setengah | `AlertCircle` | 16px | `text-amber-600` |
| Multi-bulan | `Calendar` | 16px | `text-indigo-600` |
| Search | `Search` | 20px | `text-gray-400` |
| Add | `Plus` | 20px | `text-white` |
| Edit | `Pencil` | 16px | `text-primary-600` |
| Delete | `Trash2` | 16px | `text-red-600` |
| Reminder | `Bell` | 20px | `text-amber-500` |
| Money | `DollarSign` | 20px | `text-green-500` |
| User | `User` | 20px | `text-primary-500` |
| Home | `LayoutDashboard` | 20px | `text-gray-600` |

---

## ⚙️ Tailwind Config

```js
// tailwind.config.js
module.exports = {
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
      },
      colors: {
        primary: {
          50: '#EEF2FF',
          100: '#E0E7FF',
          500: '#6366F1',
          600: '#4F46E5',
          700: '#4338CA',
        },
        success: {
          50: '#ECFDF5',
          100: '#D1FAE5',
          500: '#10B981',
          600: '#059669',
          700: '#047857',
        },
        warning: {
          50: '#FFFBEB',
          100: '#FEF3C7',
          500: '#F59E0B',
          600: '#D97706',
          700: '#B45309',
        },
        danger: {
          50: '#FEF2F2',
          100: '#FEE2E2',
          500: '#EF4444',
          600: '#DC2626',
          700: '#B91C1C',
        },
      },
      borderRadius: {
        'sm': '6px',
        'md': '8px',
        'lg': '12px',
        'xl': '16px',
        '2xl': '24px',
      },
      boxShadow: {
        'sm': '0 1px 2px 0 rgb(0 0 0 / 0.05)',
        'md': '0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)',
        'lg': '0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1)',
        'xl': '0 20px 25px -5px rgb(0 0 0 / 0.1), 0 8px 10px -6px rgb(0 0 0 / 0.1)',
        'primary': '0 10px 15px -3px rgb(99 102 241 / 0.3)',
      },
      animation: {
        'fade-in': 'fadeIn 200ms ease',
        'slide-in': 'slideIn 300ms ease',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0', transform: 'translateY(10px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        slideIn: {
          '0%': { transform: 'translateX(-100%)' },
          '100%': { transform: 'translateX(0)' },
        },
      },
    },
  },
}
```

---

## 📦 Component Library

Gunakan **shadcn/ui** sebagai base, lalu customize sesuai design system ini:

```bash
npx shadcn@latest init
npx shadcn@latest add button input card badge dialog toast
```

### Custom Components yang Perlu Dibuat

1. `<PaymentStatusBadge />` — Badge dengan color coding status
2. `<StatCard />` — Card statistik untuk dashboard
3. `<AvatarInitials />` — Avatar dengan inisial nama
4. `<PeriodSelector />` — Button group untuk pilih periode (1/2/3/6/12 bulan)
5. `<PaymentStatusSelector />` — Card selection untuk status bayar
6. `<PaymentSummary />` — Summary box dengan gradient
7. `<ReminderCard />` — Card jatuh tempo dengan urgency color
8. `<Sidebar />` — Sidebar navigation
9. `<MobileBottomNav />` — Bottom nav untuk mobile

---

## 🔄 Changelog

### v1.0 — December 12, 2026
- ✨ Initial design system release
- 🎨 Color system dengan status color coding
- 📝 Typography scale (Inter)
- 🧩 Core components (buttons, inputs, cards, badges)
- 📐 Page layouts (Login, Dashboard, Catat Bayar, Penghuni)
- 📱 Responsive patterns (mobile-first)
- ♿ Accessibility guidelines (WCAG 2.1 AA)
- ⚙️ Tailwind config ready-to-use

---

## 📞 Resources

- **Figma File:** [TODO — link ketika dibuat]
- **Live Preview:** `kosuntai-preview.html`
- **Repository:** [TODO]
- **Contact:** tim@kosuntai.com

---

*Last Updated: December 12, 2026*  
*Maintained by: Kosuntai Design Team*