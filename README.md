# KarsaMart — Platform E-Commerce Serba Ada (MERN Stack)

**KarsaMart** adalah proyek Capstone SmartBridge berbasis **MERN Stack** (MongoDB, Express.js, React 18 + Vite, Node.js) untuk topik **ShopEZ: One-Stop Shop for Online Purchases**, dirancang dengan antarmuka marketplace modern bergaya *social commerce* (**TikTok Shop × Shopee × Aroen**).

| Informasi | Detail |
| :--- | :--- |
| **Topik Capstone** | ShopEZ: One-Stop Shop for Online Purchases |
| **Nama Brand** | KarsaMart (*Belanja Seru, Harga Juara*) |
| **Developer / Author** | `[Isi Nama Lengkap Anda]` |
| **Team ID** | `[Isi Team ID, misal: SB-MERN-2026-KM01]` |
| **Bahasa & Mata Uang** | Bahasa Indonesia & Rupiah (`Rp`) |

---

## Fitur Utama

### Sisi Pelanggan
- **Beranda Social Commerce Modern:** Bento Hero Split Grid, 8 Shortcut Menu cepat, **Flash Sale dengan Countdown Real-Time** + indikator bar stok terjual, klaim cepat voucher (`LIVE30`, `FLASH20`, `PAYDAY50`, `AROEN15`), **Sorotan Live & Review** vertikal, serta tab kategori di atas feed produk.
- **Katalog 30 Produk Tren & Pencarian:** Lintas 6 kategori (*Kecantikan & Skincare*, *Rumah & Living*, *Gadget & Setup*, *Fashion & OOTD*, *Dapur & Camilan*, *Hobi & Aktif*) lengkap dengan galeri multi-foto dan fallback offline `SafeImage`.
- **Filter Bar Atas & Drawer Samping Kanan:** Grid produk penuh **5 kolom di desktop** & **2 kolom rapat di HP**, bar filter kategori horizontal di bagian atas, urutan (*Terpopuler*, *Terbaru*, *Harga Terendah/Tertinggi*, *Diskon Terbesar*, *Rating Tertinggi*), serta slide-over filter drawer di sisi kanan.
- **Ulasan Pembeli Terverifikasi:** Rating bintang dan ulasan hanya dapat dikirim oleh pelanggan yang pesanannya sudah berstatus selesai diterima (`delivered`).
- **Keranjang & Beli Langsung (*Shop Now*):** Sinkronisasi harga & stok real-time dari server, pilihan varian/ukuran, kalkulasi gratis ongkir otomatis (min. `Rp 150.000`), dan validasi voucher promo.
- **Pembayaran Indonesia & Pelacakan:** Metode `QRIS`, `Transfer Bank (VA)`, `E-Wallet`, dan `COD`, konfirmasi pembayaran, nomor resi pengiriman, bukti pesanan siap cetak, serta pembatalan pesanan dengan **restock & refund otomatis**.
- **Daftar Favorit & Profil:** Simpan produk favorit, kelola alamat pengiriman utama, ganti kata sandi, dan pantau status pesanan.

### Sisi Pengelola (Admin SaaS Dashboard)
- **Ringkasan KPI & Analitik:** Grafik tren pendapatan harian (7/14/30 hari), distribusi pendapatan per kategori, status pesanan, produk terlaris, dan peringatan stok menipis (`stock <= 5`).
- **Kelola Produk (CRUD):** Tambah, edit, sembunyikan/tampilkan, dan hapus produk beserta multi-foto, varian, diskon, dan stok (tersinkron otomatis dengan kategori toko).
- **Kelola Pesanan & Ekspor CSV:** Filter status pesanan, ubah status pengiriman (pembuatan nomor resi otomatis), pembatalan/refund otomatis, dan unduh laporan CSV.
- **Kelola Pelanggan, Voucher, Banner & Log Keamanan:** Pembaruan banner utama (tersinkron langsung ke Hero beranda), kategori aktif, aturan ongkos kirim, kupon diskon, aktivasi/nonaktivasi akun, serta audit log keamanan.

---

## Standar Keamanan Aplikasi

- Pemisahan portal login **Pelanggan** (`/login`) dan **Pengelola** (`/admin/login`) dengan validasi peran di server (`HTTP 403 WRONG_PORTAL` jika salah portal).
- Pendaftaran publik (`/api/auth/register`) selalu membuat akun `customer` (percobaan injeksi `usertype: 'admin'` diabaikan & dicatat ke Audit Log); pendaftaran Admin (`/api/auth/admin/register`) wajib `ADMIN_INVITE_CODE` dengan `crypto.timingSafeEqual` + rate limit khusus (10 percobaan / 15 menit).
- Password di-hash menggunakan `bcryptjs` (**12 rounds**), minimal 8 karakter kombinasi huruf dan angka + konfirmasi kata sandi.
- Autentikasi **JWT (`HS256`)** dengan `jti` unik dan **server-side logout blacklist** di koleksi MongoDB `revokedtokens` (`HTTP 401 TOKEN_REVOKED` jika token lama dipakai ulang).
- Middleware `securityGuard` global memblokir **NoSQL `$`-operator injection**, **SQL injection** (tautologi, `UNION SELECT`, *stacked queries*, *time-based blind*), **Prototype Pollution** (`__proto__`), dan mensterilkan **XSS**, ditambah `helmet`, `express-rate-limit`, serta **brute-force lockout 5x gagal login (`HTTP 429`)**.
- Perhitungan harga, diskon produk, potongan voucher, ongkos kirim, dan pengurangan stok dilakukan **100% di server** (*server-authoritative*).

---

## Struktur Folder

```text
Capstone/
├── Client/                  # React 18 + Vite + React Router + Axios + Lucide Icons
│   ├── src/
│   │   ├── api/             # Axios instance & interceptor token 401
│   │   ├── components/      # SafeImage, ProductCard, ProtectedRoute, SimpleCharts
│   │   ├── context/         # AuthContext, CartContext, ToastContext
│   │   ├── layouts/         # StoreLayout (desktop + mobile bottom nav), AdminLayout
│   │   └── pages/           # customer/, auth/, admin/
│   └── vite.config.js       # Proxy /api -> http://127.0.0.1:8000
├── Server/                  # Node.js + Express (MVC)
│   ├── config/              # env.js, db.js
│   ├── controllers/         # auth, product, cart, order, review, wishlist, coupon, admin
│   ├── middleware/          # auth.js, security.js, rateLimit.js, errorHandler.js
│   ├── models/              # User, Admin, Product, Orders, Cart, Review, Wishlist, Coupon, RevokedToken, AuditLog
│   ├── routes/              # Pemisahan endpoint API publik, customer, & admin
│   ├── utils/               # jwt.js, sanitize.js, pricing.js, audit.js, errors.js, seed.js
│   ├── .env.example
│   ├── index.js
│   └── server.js            # Bind ke 0.0.0.0:8000
├── scripts/
│   ├── check-server.mjs     # Pengecekan syntax 40 file Server
│   ├── e2e-test.mjs         # Pengujian end-to-end 19 skenario fungsional & keamanan
│   └── security-qa.mjs      # Pengujian khusus 14 skenario anti-eskalasi & anti-injeksi
├── docs/
│   ├── Project_Documentation_KarsaMart.docx
│   ├── PHASE_WISE_SUMMARY.md
│   └── Phase_Wise_Templates/  # 14 file .docx dalam 6 folder fase
├── package.json
├── start-all.cmd            # Launcher Windows (Backend + Frontend)
└── .gitignore
```

---

## Menjalankan Proyek Secara Lokal

### 1. Instalasi Dependency
```bash
npm run install:all
```

### 2. Konfigurasi Environment
Salin `Server/.env.example` menjadi `Server/.env` dan sesuaikan `MONGO_URI`, `JWT_SECRET`, serta `ADMIN_INVITE_CODE`.

### 3. Isi Data Awal (Seeder 30 Produk)
```bash
npm run seed
# atau reset bersih:
npm run seed:reset
```

### 4. Jalankan Aplikasi
- **Windows (1 klik):** jalankan `start-all.cmd`
- **Manual:**
  - Terminal 1 (Backend): `npm run dev:server` → `http://127.0.0.1:8000`
  - Terminal 2 (Frontend): `npm run dev:client` → `http://localhost:5173`

---

## Pengujian & Verifikasi Build

```bash
npm run check:server        # Cek syntax seluruh 40 file backend
npm run build               # Production build frontend (Client/dist, 0 error)
npm run test:security       # 14 skenario uji anti-eskalasi admin & anti-injeksi SQL/NoSQL
node scripts/e2e-test.mjs   # 19 skenario uji end-to-end API (saat server aktif)
```

---

## Dokumentasi Lengkap

Seluruh dokumen laporan akhir tersimpan di folder `docs/` dalam format **Word `.docx` 100% polos monokrom profesional**:
- `docs/Project_Documentation_KarsaMart.docx` — Laporan Lengkap 13 Bab sesuai `FSD Documentation Format.pdf`
- `docs/Phase_Wise_Templates/` — 14 file `.docx` dalam 6 folder fase sesuai Google Drive SmartBridge
- `docs/PHASE_WISE_SUMMARY.md` — Ringkasan sinkron seluruh fase pengembangan
