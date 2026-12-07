# Fusion Design System

**Version:** 1.0.0  
**Figma File:** `<FIGMA_FILE_KEY>` — Fusion Design System Desktop  
**Stack:** Vanilla HTML + CSS · Tailwind CSS · React/Vue compatible  
**Font:** [Inter](https://fonts.google.com/specimen/Inter) — 400 / 500 / 600 / 700

---

## File Referensi

| File | Deskripsi |
|---|---|
| `variable.css` | CSS Custom Properties (design tokens) — import di semua halaman |
| `tailwind.css` | Tailwind extension: `@layer base/components/utilities` |
| `design-token.js` | JS/ES module tokens — untuk React, Vue, atau build tools |
| `fusion-design-system.html` | Showcase visual semua komponen |
| `finance-dashboard.html` | Contoh halaman: Finance Dashboard |
| `finance-analitik.html` | Contoh halaman: Analytics Chart Page |

---

## Cara Penggunaan

### Vanilla HTML
```html
<link rel="stylesheet" href="variable.css">
<!-- Semua var() token langsung tersedia -->
```

### Tailwind CSS
```css
/* Di tailwind.config.js */
content: ['./**/*.html', './**/*.js'],

/* Di entry CSS */
@import './tailwind.css';
```

### JavaScript / React / Vue
```js
import { color, typography, radius, tokens } from './design-token.js';

// Gunakan token langsung
const primaryColor = color.primary.base; // '#0d5eba'
```

---

## Color Tokens

### Primary
| Token | Nilai | CSS Variable | Kegunaan |
|---|---|---|---|
| Primary Base | `#0d5eba` | `--primary-base` | Button, link, active UI, highlight |
| Primary Hover | `#0a4ea8` | `--primary-hover` | Button hover — warna lebih gelap |
| Primary Active | `#093e86` | `--primary-active` | State aktif saat klik |
| Primary Light | `#e7eff8` | `--primary-light` | Active menu bg, tinted fill |
| Primary 50 | `#f0f7ff` | `--primary-50` | Lightest tint, hover upload zone |

### Background
| Token | Nilai | CSS Variable | Kegunaan |
|---|---|---|---|
| BG Primary | `#ffffff` | `--bg-primary` | Card, modal, input, sidebar |
| BG Secondary | `#f5f7fa` | `--bg-secondary` | Page canvas, search bar |
| BG Overlay | `rgba(5,5,5,.40)` | `--bg-overlay` | Modal backdrop |

### Border
| Token | Nilai | CSS Variable | Kegunaan |
|---|---|---|---|
| Border Primary | `#e6e9f0` | `--border-primary` | Semua border & divider |
| Border Hover | `#c9cdd8` | `--border-hover` | Border saat hover |
| Border Focus | `#0d5eba` | `--border-focus` | Input focus ring |

### Font / Text
| Token | Nilai | CSS Variable | Kegunaan |
|---|---|---|---|
| Font Primary | `#050505` | `--font-primary` | Heading, body text |
| Font Secondary | `#5b5d63` | `--font-secondary` | Secondary text, sidebar label |
| Font Placeholder | `#7a7c81` | `--font-placeholder` | Placeholder, hint |
| Font Disabled | `#b0b2b8` | `--font-disabled` | Disabled state |
| Font On Accent | `#ffffff` | `--font-on-accent` | Teks di atas background berwarna |

### Semantic Colors
| State | Base | Light | Border |
|---|---|---|---|
| **Success** | `#167c30` | `#e8f2ea` | `#a5d4af` |
| **Error** | `#d12727` | `#fae9e9` | `#f0adad` |
| **Info** | `#0177ad` | `#e6f1f7` | `#93cce8` |
| **Warning** | `#e89f05` | `#fff7e6` | `#f6d07a` |

### Neutral Scale
| Token | Nilai |
|---|---|
| `--neutral-200` | `#e6e9f0` |
| `--neutral-300` | `#d0d5e0` |
| `--neutral-400` | `#9b9da3` |
| `--neutral-500` | `#6b7280` |
| `--neutral-600` | `#4b5563` |
| `--neutral-700` | `#374151` |

---

## Typography

**Font Family:** Inter (import dari Google Fonts)
```html
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">
```

### Font Size
| Token | Nilai | CSS Variable | Kegunaan |
|---|---|---|---|
| `xs` | 12px | `--text-xs` | Badge, chip, hint, caption |
| `sm` | 14px | `--text-sm` | Body default, label, sidebar |
| `base` | 16px | `--text-base` | Card title, modal title |
| `lg` | 18px | `--text-lg` | Large body |
| `xl` | 20px | `--text-xl` | Section heading |
| `2xl` | 24px | `--text-2xl` | Page title |
| `3xl` | 30px | `--text-3xl` | Display / stat number |
| `4xl` | 36px | `--text-4xl` | Hero headline |

### Font Weight
| Token | Nilai | CSS Variable |
|---|---|---|
| Regular | 400 | `--fw-regular` |
| Medium | 500 | `--fw-medium` |
| Semibold | 600 | `--fw-semibold` |
| Bold | 700 | `--fw-bold` |

---

## Border Radius
| Token | Nilai | CSS Variable | Kegunaan |
|---|---|---|---|
| `xs` | 4px | `--r-xs` | Category chip, tag |
| `sm` | 6px | `--r-sm` | Status badge |
| `md` | 8px | `--r-md` | Button, icon container, navbar menu |
| `lg` | 10px | `--r-lg` | Input field |
| `xl` | 12px | `--r-xl` | Card, sidebar menu item |
| `2xl` | 16px | `--r-2xl` | Modal, large card |
| `3xl` | 20px | `--r-3xl` | Extra large card |
| `full` | 9999px | `--r-full` | Avatar, pill badge, toggle |

---

## Shadow / Elevation
| Token | Nilai | CSS Variable | Kegunaan |
|---|---|---|---|
| `xs` | `0 1px 1px 0 rgba(0,0,0,.04)` | `--shadow-xs` | Sangat subtle |
| `sm` | `0 1px 2px 0 rgba(0,0,0,.05)` | `--shadow-sm` | Card default |
| `md` | `0 4px 8px -1px rgba(0,0,0,.08)` | `--shadow-md` | Card hover |
| `lg` | `0 8px 16px 0 rgba(0,0,0,.10)` | `--shadow-lg` | Dropdown, popover |
| `xl` | `0 8px 36px 0 rgba(0,0,0,.16)` | `--shadow-xl` | Modal, dialog |

---

## Spacing Scale
| Token | Nilai |
|---|---|
| `--space-1` | 4px |
| `--space-2` | 8px |
| `--space-3` | 12px |
| `--space-4` | 16px |
| `--space-5` | 20px |
| `--space-6` | 24px |
| `--space-8` | 32px |
| `--space-12` | 48px |
| `--space-16` | 64px |

---

## Layout
| Komponen | Nilai | CSS Variable |
|---|---|---|
| Max Width | 1440px | `--layout-max-width` |
| Sidebar (expanded) | 260px | `--sidebar-w` |
| Sidebar (collapsed) | 92px | `--sidebar-w-collapsed` |
| Navbar Height | 64px | `--navbar-h` |
| Page Padding | 24px | `--page-padding` |

### App Shell Pattern
```html
<div class="app-shell">
  <aside class="sidebar">…</aside>
  <div class="app-main">
    <nav class="navbar">…</nav>
    <main class="page">
      <!-- konten halaman -->
    </main>
  </div>
</div>
```

```css
/* CSS yang diperlukan */
.app-shell { display: flex; height: 100vh; overflow: hidden; }
.sidebar   { width: 260px; flex-shrink: 0; }
.app-main  { flex: 1; display: flex; flex-direction: column; overflow: hidden; }
.navbar    { height: 64px; flex-shrink: 0; }
.page      { flex: 1; overflow-y: auto; padding: 24px; }
```

---

## Components (19 Total)

### 1. Button
```html
<!-- Primary -->
<button class="btn btn-primary btn-md">Simpan</button>

<!-- Border -->
<button class="btn btn-border btn-sm">Batal</button>

<!-- Ghost -->
<button class="btn btn-ghost btn-sm">Lihat</button>

<!-- Destructive -->
<button class="btn btn-destructive btn-md">Hapus</button>
```

**Sizes:** `btn-xs` · `btn-sm` · `btn-md` · `btn-lg`  
**Variants:** `btn-primary` · `btn-border` · `btn-ghost` · `btn-destructive`

| Size | Font | Padding | Radius |
|---|---|---|---|
| xs | 12px | 6px 12px | `--r-md` |
| sm | 14px | 8px 14px | `--r-lg` |
| md | 14px | 10px 16px | `--r-lg` |
| lg | 16px | 12px 20px | `--r-lg` |

---

### 2. Input
```html
<input class="input" type="text" placeholder="Masukkan nilai…">
<input class="input input-error" type="text" placeholder="Error state">
```

---

### 3. Badge / Status
```html
<span class="badge badge-success">Aktif</span>
<span class="badge badge-error">Gagal</span>
<span class="badge badge-warning badge-pill">Pending</span>
<span class="badge badge-info">Info</span>
<span class="badge badge-default">Draft</span>
```

---

### 4. Card
```html
<div class="card">
  <h3>Judul Card</h3>
  <p>Isi konten card.</p>
</div>

<!-- Card dengan hover effect -->
<div class="card card-hover">…</div>
```

---

### 5. Avatar
```html
<div class="avatar avatar-md">AB</div>
<div class="avatar avatar-lg">JD</div>
```
**Sizes:** `avatar-sm` (28px) · `avatar-md` (34px) · `avatar-lg` (40px) · `avatar-xl` (48px)

---

### 6. Toggle
```html
<div class="toggle on"></div>   <!-- aktif -->
<div class="toggle"></div>      <!-- nonaktif -->
```

---

### 7. Progress Bar
```html
<div class="progress-track">
  <div class="progress-fill" style="width: 72%"></div>
</div>
<div class="progress-track">
  <div class="progress-fill progress-fill-success" style="width: 85%"></div>
</div>
```

---

### 8. Chip / Category Tag
```html
<button class="chip active">Semua</button>
<button class="chip">Pendapatan</button>
<button class="chip">Pengeluaran</button>
```

---

### 9. Modal
```html
<div class="modal-overlay">
  <div class="modal modal-md">
    <h2>Judul Modal</h2>
    <p>Konten modal…</p>
    <div style="display:flex;gap:8px;margin-top:20px">
      <button class="btn btn-border btn-md">Batal</button>
      <button class="btn btn-primary btn-md">Simpan</button>
    </div>
  </div>
</div>
```
**Sizes:** `modal-sm` (480px) · `modal-md` (620px) · `modal-lg` (1132px)

---

### 10. Tab
```html
<div class="tabs">
  <button class="tab active">Ringkasan</button>
  <button class="tab">Detail</button>
  <button class="tab">Riwayat</button>
</div>
```

---

### 11. Stepper
```html
<div class="stepper">
  <div class="step">
    <div class="step-dot done">✓</div>
  </div>
  <div class="step-line done"></div>
  <div class="step">
    <div class="step-dot active">2</div>
  </div>
  <div class="step-line"></div>
  <div class="step">
    <div class="step-dot">3</div>
  </div>
</div>
```

---

### 12. Pagination
```html
<div class="pagination">
  <button class="page-btn">‹</button>
  <button class="page-btn active">1</button>
  <button class="page-btn">2</button>
  <button class="page-btn">3</button>
  <button class="page-btn">›</button>
</div>
```

---

### 13. Table
```html
<table class="table">
  <thead>
    <tr><th>Nama</th><th>Kategori</th><th>Jumlah</th></tr>
  </thead>
  <tbody>
    <tr><td>Gaji Bulanan</td><td>Pendapatan</td><td>Rp 22.000.000</td></tr>
  </tbody>
</table>
```

---

### 14. Divider
```html
<hr class="divider">

<!-- Divider dengan teks -->
<div class="divider-text">atau</div>
```

---

### 15. Tooltip
```html
<div class="tooltip-wrap">
  <button class="btn btn-ghost btn-sm">Hover saya</button>
  <div class="tooltip">Ini adalah tooltip</div>
</div>
```

---

### 16. Panel (Chart Container)
```html
<div class="panel">
  <div class="panel-header">
    <div>
      <div class="panel-title">Judul Panel</div>
      <div class="panel-sub">Subtitle / periode</div>
    </div>
    <button class="btn btn-border btn-sm">Aksi</button>
  </div>
  <div class="panel-body">
    <!-- chart atau konten -->
  </div>
</div>
```

---

## Chart Colors (ECharts)

CDN: `https://cdn.jsdelivr.net/npm/echarts@5/dist/echarts.min.js`

```js
// Palet warna selaras dengan Fusion DS
const chartColors = {
  primary:  '#0d5eba',  // Pendapatan / utama
  success:  '#167c30',  // Laba / positif
  error:    '#d12727',  // Pengeluaran / negatif
  warning:  '#e89f05',  // Peringatan
  info:     '#0177ad',  // Informasi
  neutral:  '#9b9da3',  // Netral / lainnya
};

// Tooltip style standar
const tooltipStyle = {
  backgroundColor: '#fff',
  borderColor: '#e6e9f0',
  borderWidth: 1,
  textStyle: { color: '#5b5d63', fontSize: 12, fontFamily: 'Inter' },
};

// Grid standar
const gridStyle = { top: 36, right: 20, bottom: 24, left: 60 };

// Axis style standar
const axisStyle = {
  axisLine:  { lineStyle: { color: '#e6e9f0' } },
  axisTick:  { show: false },
  axisLabel: { color: '#5b5d63', fontSize: 11, fontFamily: 'Inter' },
  splitLine: { lineStyle: { color: '#e6e9f0', type: 'dashed' } },
};
```

---

## Z-Index Scale
| Level | Nilai | Kegunaan |
|---|---|---|
| Base | 0 | Elemen normal |
| Raised | 10 | Elevated card |
| Dropdown | 100 | Dropdown menu |
| Sticky | 200 | Sticky header |
| Overlay | 300 | Overlay/backdrop |
| Modal | 400 | Dialog/modal |
| Toast | 500 | Notifikasi toast |
| Tooltip | 600 | Tooltip |

---

## Transition
| Token | Nilai | Kegunaan |
|---|---|---|
| `--trans-fast` | 100ms ease | Hover cepat |
| `--trans` | 150ms ease | Default |
| `--trans-slow` | 300ms ease | Animasi buka/tutup |

---

## Utility Classes (Tailwind Extension)

### Text
```html
<p class="text-primary">Teks utama</p>
<p class="text-secondary">Teks sekunder</p>
<p class="text-placeholder">Placeholder</p>
<p class="text-accent">Teks aksen/biru</p>
<p class="text-success">Sukses</p>
<p class="text-error">Error</p>
```

### Background
```html
<div class="bg-canvas">Page background</div>
<div class="bg-surface">Card background</div>
<div class="bg-accent">Primary blue bg</div>
<div class="bg-accent-soft">Light blue tint</div>
<div class="bg-success-soft">Light green tint</div>
```

### Shadow
```html
<div class="shadow-fusion-sm">Subtle</div>
<div class="shadow-fusion-md">Card hover</div>
<div class="shadow-fusion-lg">Dropdown</div>
<div class="shadow-fusion-xl">Modal</div>
```

### Animation
```html
<div class="animate-fade-up">Muncul dari bawah</div>
<div class="animate-fade-in">Fade in</div>
```

---

## Changelog
| Versi | Tanggal | Catatan |
|---|---|---|
| 1.0.0 | Mei 2026 | Initial release — 19 komponen, token lengkap |
