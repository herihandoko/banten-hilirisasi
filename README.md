# Portal Hilirisasi Provinsi Banten

Sistem pemantauan potensi komoditas unggulan, produksi, rantai pengolahan, industri hilir, persebaran wilayah (8 kabupaten/kota), dan nilai tambah ekonomi lintas sektor Pemerintah Provinsi Banten.

> **Status saat ini:** Prototype (PoC) berbasis React + Vite + TypeScript dengan penyimpanan lokal di `localStorage` browser (data simulasi).

---

## Fitur Utama

- **Portal Multi-Sektor Adaptif**: Routing otomatis berdasarkan cakupan sektor pengguna (1 sektor langsung ke dashboard, 2 sektor grid 2 kolom, 6 sektor grid 3 kolom).
- **Dashboard Sektor Pangan (Aktif)**: Ringkasan eksekutif, grafik komoditas, tren produksi bulanan, rantai hilirisasi, direktori industri, peta geospasial GADM 4.1 Provinsi Banten, dan laporan.
- **CMS Data Sektor**: Manajemen data produksi, komoditas, industri, dan profil wilayah yang langsung tersinkronisasi ke seluruh grafik dan peta dashboard.
- **CMS Portal Multi-Sektor**: Kelola daftar sektor, pengguna, penugasan sektor, dan riwayat audit.
- **RBAC (Role-Based Access Control)**: 4 peran dengan matriks izin yang dapat diubah langsung melalui tab **Hak Akses (RBAC)** di Kelola Portal.

---

## Akun Demo (Mode Simulasi)

Daftar akun simulasi ini disembunyikan dari halaman login publik dan didokumentasikan di sini untuk keperluan pengujian:

| Peran RBAC | Email | Kata Sandi | Cakupan Sektor | Hak Akses Utama |
| :--- | :--- | :--- | :--- | :--- |
| **Super Admin Portal** | `eksekutif@bantenprov.go.id` | `banten2026` | 6 Sektor (Portal 3 kolom) | Akses penuh, Kelola Portal, RBAC, CMS Data, Ekspor |
| **Kepala OPD** | `pertanian@bantenprov.go.id` | `pertanian2026` | 2 Sektor (Pangan & Perkebunan) | Pantau dashboard, lihat audit, ekspor laporan (tanpa ubah data) |
| **Operator CMS** | `admin@bantenprov.go.id` | `admin2026` | 1 Sektor (Sektor Pangan) | Langsung masuk Dashboard, tambah/ubah data CMS & ekspor (tanpa hapus/RBAC) |
| **Viewer** | `viewer@bantenprov.go.id` | `viewer2026` | 1 Sektor (Sektor Pangan) | Langsung masuk Dashboard, baca saja (tanpa menu CMS) |

> **Catatan:** Setelah login, perubahan data, sektor, pengguna, dan matriks RBAC disimpan pada `localStorage` browser masing-masing perangkat.

---

## Menjalankan di Lokal

```bash
npm install --legacy-peer-deps
npm run dev
```

Build produksi:
```bash
npm run build
```

---

## Deploy ke Virtual Machine

Panduan lengkap deploy menggunakan **Docker Compose** maupun **Nginx + Node.js biasa** tersedia di file [`DEPLOY_VM.md`](./DEPLOY_VM.md).

Ringkasnya (Docker Compose):
```bash
git pull origin main
docker compose up -d --build
```
