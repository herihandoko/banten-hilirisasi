# Portal Hilirisasi Provinsi Banten

Sistem pemantauan potensi komoditas unggulan, produksi, rantai pengolahan, industri hilir, persebaran wilayah (8 kabupaten/kota), dan nilai tambah ekonomi lintas sektor Pemerintah Provinsi Banten.

> **Status saat ini (Tahap 2):** Full-stack **React + Vite + TypeScript + Express API + PostgreSQL 16** (Docker Compose). Jika `DATABASE_URL` tidak diset (mis. saat pratinjau lokal), aplikasi otomatis berjalan dalam mode simulasi lokal.

---

## Fitur Utama

- **Portal Multi-Sektor Adaptif**: Routing otomatis berdasarkan cakupan sektor pengguna (1 sektor langsung ke dashboard, 2 sektor grid 2 kolom, 6 sektor grid 3 kolom).
- **Dashboard Sektor Pangan (Aktif)**: Ringkasan eksekutif, grafik komoditas, tren produksi bulanan, rantai hilirisasi, direktori industri, peta geospasial GADM 4.1 Provinsi Banten, dan laporan.
- **CMS Data Sektor**: Manajemen data produksi, komoditas, industri, dan profil wilayah yang tersimpan di PostgreSQL dan tersinkronisasi langsung ke seluruh grafik dan peta.
- **CMS Portal Multi-Sektor**: Kelola daftar sektor, pengguna, penugasan sektor, dan riwayat audit.
- **RBAC (Role-Based Access Control)**: 4 peran dengan matriks izin yang ditegakkan di sisi frontend maupun backend server.
- **Autentikasi Server-Side**: Kata sandi di-hash dengan `scrypt` + salt acak, token sesi acak disimpan dalam bentuk hash SHA-256 di tabel `sessions` PostgreSQL, dan token klien disimpan hanya di memori JS.

---

## Akun Awal (Seed Otomatis)

Daftar akun awal disembunyikan dari halaman login publik dan didokumentasikan di sini untuk keperluan login pertama:

| Peran RBAC | Email | Kata Sandi Awal | Cakupan Sektor | Hak Akses Utama |
| :--- | :--- | :--- | :--- | :--- |
| **Super Admin Portal** | `eksekutif@bantenprov.go.id` | `banten2026` | 6 Sektor (Portal 3 kolom) | Akses penuh, Kelola Portal, RBAC, CMS Data, Ekspor |
| **Kepala OPD** | `pertanian@bantenprov.go.id` | `pertanian2026` | 2 Sektor (Pangan & Perkebunan) | Pantau dashboard, lihat audit, ekspor laporan (tanpa ubah data) |
| **Operator CMS** | `admin@bantenprov.go.id` | `admin2026` | 1 Sektor (Sektor Pangan) | Langsung masuk Dashboard, tambah/ubah data CMS & ekspor (tanpa hapus/RBAC) |
| **Viewer** | `viewer@bantenprov.go.id` | `viewer2026` | 1 Sektor (Sektor Pangan) | Langsung masuk Dashboard, baca saja (tanpa menu CMS) |

> **Penting:** Segera ubah kata sandi akun awal melalui menu **Kelola Portal → Pengguna & Akses** setelah deploy produksi.

---

## Menjalankan di Lokal

Frontend (mode simulasi lokal tanpa PostgreSQL):
```bash
npm install --legacy-peer-deps
npm run dev
```

Build produksi (frontend + server bundle):
```bash
npm run build && npm run build:server
```

---

## Deploy ke Virtual Machine (Tahap 2)

Panduan lengkap deploy, cek kesehatan database, backup/restore tersedia di [`DEPLOY_VM.md`](./DEPLOY_VM.md).

Ringkasnya (Docker Compose):
```bash
git pull origin main
cp .env.example .env   # isi POSTGRES_PASSWORD kuat
docker compose up -d --build
```
