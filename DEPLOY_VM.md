# Panduan Deploy Portal Hilirisasi Provinsi Banten ke Virtual Machine (Opsi 1)

Panduan ini untuk deploy versi **Frontend React + Vite** (data masih lokal di `localStorage` browser, sebelum migrasi ke PostgreSQL / Opsi 2).

---

## Cara A — Deploy dengan Docker Compose (Paling Praktis)

Pastikan di VM sudah terpasang `git`, `docker`, dan `docker compose`.

```bash
# 1. Clone repository dari GitHub
git clone <URL_REPO_GITHUB_ANDA> hilirisasi-banten
cd hilirisasi-banten

# 2. Build dan jalankan container (default port 80)
docker compose up -d --build
```

> Jika port `80` di VM sudah dipakai layanan lain, jalankan dengan port berbeda (mis. `8080`):
> ```bash
> APP_PORT=8080 docker compose up -d --build
> ```

**Akses aplikasi:** `http://<IP_VM>` (atau `http://<IP_VM>:8080`).

**Update saat ada perubahan baru di GitHub:**
```bash
git pull origin main
docker compose up -d --build
```

**Cek log / hentikan:**
```bash
docker compose logs -f
docker compose down
```

---

## Cara B — Deploy dengan Nginx + Node.js Biasa (Ubuntu/Debian)

Cocok jika VM belum memakai Docker.

```bash
# 1. Install Nginx & Node.js 22 (jika belum ada)
sudo apt update && sudo apt install -y nginx git
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt install -y nodejs

# 2. Clone repo dan build production
git clone <URL_REPO_GITHUB_ANDA> hilirisasi-banten
cd hilirisasi-banten
npm install
npm run build

# 3. Salin hasil build ke folder web server
sudo mkdir -p /var/www/hilirisasi-banten
sudo cp -r dist/* /var/www/hilirisasi-banten/

# 4. Pasang konfigurasi Nginx
sudo cp nginx.conf /etc/nginx/sites-available/hilirisasi-banten
sudo sed -i 's|/usr/share/nginx/html|/var/www/hilirisasi-banten|g' /etc/nginx/sites-available/hilirisasi-banten
sudo ln -sf /etc/nginx/sites-available/hilirisasi-banten /etc/nginx/sites-enabled/hilirisasi-banten
sudo rm -f /etc/nginx/sites-enabled/default

# 5. Uji konfigurasi dan reload Nginx
sudo nginx -t
sudo systemctl reload nginx
```

**Update saat ada perubahan baru:**
```bash
cd hilirisasi-banten
git pull origin main
npm install && npm run build
sudo rm -rf /var/www/hilirisasi-banten/*
sudo cp -r dist/* /var/www/hilirisasi-banten/
sudo systemctl reload nginx
```

---

## Catatan Keamanan & HTTPS (Opsional)

1. Buka port **80** (dan **443** untuk HTTPS) pada firewall VM / Security Group:
   ```bash
   sudo ufw allow 'Nginx Full'
   ```
2. Jika sudah memiliki domain/subdomain (mis. `hilirisasi.bantenprov.go.id`), aktifkan HTTPS gratis dengan Certbot:
   ```bash
   sudo apt install -y certbot python3-certbot-nginx
   sudo certbot --nginx -d hilirisasi.bantenprov.go.id
   ```

---

## Akun Demo Bawaan (Mode Simulasi)

| Email | Kata Sandi | Peran RBAC | Cakupan |
| :--- | :--- | :--- | :--- |
| `eksekutif@bantenprov.go.id` | `banten2026` | Super Admin Portal | 6 Sektor, Portal CMS & RBAC |
| `pertanian@bantenprov.go.id` | `pertanian2026` | Kepala OPD | 2 Sektor (Pangan & Perkebunan) |
| `admin@bantenprov.go.id` | `admin2026` | Operator CMS | Sektor Pangan (kelola data) |
| `viewer@bantenprov.go.id` | `viewer2026` | Viewer | Sektor Pangan (baca saja) |
