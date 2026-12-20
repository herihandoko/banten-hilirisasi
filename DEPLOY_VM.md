# Panduan Deploy Portal Hilirisasi Provinsi Banten ke VM (Tahap 2: Full-Stack PostgreSQL)

Versi Tahap 2 menjalankan **Frontend React + Backend Express API + PostgreSQL 16** sekaligus melalui **Docker Compose**. Skema tabel dan data awal (6 sektor, 4 peran RBAC, 4 akun awal, 8 kab/kota, 9 komoditas, data produksi & industri) otomatis dibuat saat server pertama kali dijalankan.

---

## 1. Deploy Pertama Kali / Upgrade dari Tahap 1

Pastikan di VM sudah terpasang `git`, `docker`, dan `docker compose`.

```bash
cd /var/www/hilirisasi-banten
git pull origin main

# Salin contoh env dan buat password database yang kuat (huruf/angka aman untuk URL)
cp .env.example .env
echo "POSTGRES_PASSWORD=$(openssl rand -hex 24)" >> .env
nano .env
# (Hapus baris POSTGRES_PASSWORD= yang kosong jika ada, pastikan hanya 1 baris terisi)

# Jalankan PostgreSQL + Backend Express + Frontend
docker compose up -d --build
```

> Jika port `80` sedang dipakai layanan lain, ubah `APP_PORT=8080` di file `.env`, lalu jalankan ulang `docker compose up -d`.

Cek status & kesehatan database:
```bash
docker compose ps
docker compose logs -f app
curl http://localhost/api/health
```
Output sehat: `{"ok":true,"mode":"postgres"}`.

---

## 2. Update Aplikasi di Masa Mendatang

Data PostgreSQL tersimpan di Docker named volume (`pgdata`), sehingga **tidak hilang** saat rebuild container:

```bash
cd /var/www/hilirisasi-banten
git pull origin main
docker compose up -d --build
```

> **Catatan:** Jangan jalankan `docker compose down -v` karena flag `-v` akan menghapus volume database!

---

## 3. Backup & Restore Database PostgreSQL

**Backup harian/manual:**
```bash
docker compose exec -T postgres pg_dump -U hilirisasi hilirisasi_banten > backup_$(date +%F).sql
```

**Restore dari file backup:**
```bash
cat backup_YYYY-MM-DD.sql | docker compose exec -T postgres psql -U hilirisasi -d hilirisasi_banten
```

---

## 4. Akun Awal (Otomatis Diseed Saat Boot Pertama)

| Peran RBAC | Email | Kata Sandi Awal | Cakupan Sektor |
| :--- | :--- | :--- | :--- |
| **Super Admin Portal** | `eksekutif@bantenprov.go.id` | `banten2026` | 6 Sektor, Portal CMS & RBAC |
| **Kepala OPD** | `pertanian@bantenprov.go.id` | `pertanian2026` | 2 Sektor (Pangan & Perkebunan) |
| **Operator CMS** | `admin@bantenprov.go.id` | `admin2026` | Sektor Pangan (kelola data) |
| **Viewer** | `viewer@bantenprov.go.id` | `viewer2026` | Sektor Pangan (baca saja) |

> **Sangat disarankan:** Segera ganti kata sandi semua akun awal melalui menu **Kelola Portal → Pengguna & Akses** setelah login pertama.

---

## 5. Akses Database via Navicat (SSH Tunnel)

Port PostgreSQL sudah di-bind **hanya ke localhost VM (`127.0.0.1:5432`)**, sehingga aman dari akses publik internet namun bisa diakses dari Navicat melalui SSH Tunnel:

- **Tab SSH**: Centang *Use SSH Tunnel*, isi Host/IP VM, Port `22`, User SSH (`hilirisasi`), dan Password/Private Key SSH.
- **Tab General**:
  - **Host**: `127.0.0.1`
  - **Port**: `5432`
  - **Initial Database**: `hilirisasi_banten` (atau sesuai `POSTGRES_DB` di `.env`)
  - **Username**: `hilirisasi` (atau sesuai `POSTGRES_USER` di `.env`)
  - **Password**: nilai `POSTGRES_PASSWORD` dari file `.env`

