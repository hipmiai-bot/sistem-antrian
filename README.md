# Q-Vibe Apps Script

Q-Vibe adalah aplikasi sistem antrean seperti di bank, dibuat untuk berjalan di Google Apps Script dengan Google Sheets sebagai database.

Aplikasi ini cocok untuk kantor layanan, sekolah, klinik kecil, loket administrasi, koperasi, bank internal, dan kebutuhan antrean sederhana yang ingin cepat dipakai tanpa server sendiri.

## Halaman Aplikasi

Aplikasi memakai satu Web App URL dengan parameter `page` dan `slug`.

```text
?page=kiosk&slug=bank-demo
?page=operator&slug=bank-demo
?page=monitor&slug=bank-demo
?page=admin&slug=bank-demo
```

## Fungsi Tiap Halaman

| Halaman | Pengguna | Fungsi |
| --- | --- | --- |
| `kiosk` | Pelanggan/pengunjung | Mengambil nomor antrean Teller. |
| `operator` | Petugas Loket 1 | Memanggil antrean berikutnya, panggil ulang, dan menyelesaikan layanan. |
| `monitor` | TV ruang tunggu | Menampilkan nomor yang sedang dipanggil dan antrean berikutnya. |
| `admin` | Admin/pengelola | Melihat ringkasan antrean dan reset antrean hari ini. |

## Cara Menggunakan Aplikasi

Versi saat ini dibuat sederhana agar tidak membingungkan:

```text
1 layanan: Teller
1 loket: Loket 1
prefix nomor: A
contoh nomor: A-001, A-002, A-003
```

Penting:

```text
Gunakan URL Web App Apps Script untuk operasional asli.
Jangan gunakan file:///Users/.../Index.html untuk operasional karena itu hanya preview lokal.
```

### 1. Pengunjung Mengambil Nomor

1. Buka halaman `kiosk`.
2. Tekan tombol besar `Ambil Nomor`.
3. Sistem membuat nomor antrean otomatis, misalnya `A-001`.
4. Jika pengunjung berikutnya menekan tombol lagi, nomor naik menjadi `A-002`, lalu `A-003`, dan seterusnya.
5. Saat tanggal berganti, nomor antrean, nomor dipanggil, dan daftar menunggu otomatis mulai kosong lagi dari `A-001`.

Catatan:

```text
Huruf A bukan tombol yang harus dipilih.
A adalah kode antrean untuk layanan Teller.
```

URL:

```text
WEB_APP_URL?page=kiosk&slug=bank-demo
```

### 2. Petugas Memanggil Nomor

1. Buka halaman `operator`.
2. Sistem memakai `Loket 1` dan layanan `Teller`.
3. Klik `Panggil Selanjutnya`.
4. Nomor antrean pertama yang menunggu berubah menjadi nomor yang sedang dipanggil.
5. Klik `Panggil Ulang` jika ingin mengulang suara panggilan.
6. Klik `Selesai & Panggil Berikutnya` jika ingin menyelesaikan nomor aktif lalu langsung memanggil nomor berikutnya.
7. Jika listrik mati atau browser tertutup, buka halaman `operator` lagi. Nomor yang masih berstatus `Dipanggil` akan otomatis muncul kembali.

URL:

```text
WEB_APP_URL?page=operator&slug=bank-demo
```

### 3. Monitor Ruang Tunggu

1. Buka halaman `monitor` di TV atau layar besar.
2. Monitor akan menampilkan nomor yang sedang dipanggil.
3. Monitor juga menampilkan daftar nomor berikutnya.
4. Halaman monitor otomatis memperbarui data setiap beberapa detik.

URL:

```text
WEB_APP_URL?page=monitor&slug=bank-demo
```

### 4. Admin Reset Antrean

1. Buka halaman `admin`.
2. Lihat ringkasan antrean hari ini.
3. Klik `Reset Antrean Hari Ini` setelah operasional selesai.

Catatan:

```text
Reset harian berjalan otomatis saat tanggal berganti.
Tombol reset admin hanya dipakai jika antrean hari ini ingin dikosongkan manual.
```

URL:

```text
WEB_APP_URL?page=admin&slug=bank-demo
```

## Ringkasan Alur Harian

1. Buka halaman `kiosk` di tablet/laptop depan layanan.
2. Pengunjung menekan tombol layanan `Teller`.
3. Sistem membuat nomor antrean seperti `A-001`.
4. Petugas membuka halaman `operator`.
5. Petugas memakai `Loket 1` dan layanan `Teller`.
6. Petugas klik `Panggil Selanjutnya`.
7. TV yang membuka halaman `monitor` menampilkan nomor yang dipanggil.
8. Setelah pelanggan dilayani, petugas klik `Selesai & Panggil Berikutnya`.
9. Setelah operasional selesai, admin bisa reset antrean hari ini dari halaman `admin`.

## Cara Deploy

1. Buka project di Google Apps Script.
2. Pastikan file berikut sudah ada:
   - `00_Config.gs`
   - `01_WebApp.gs`
   - `02_Setup.gs`
   - `03_PublicApi.gs`
   - `04_QueueService.gs`
   - `05_SheetRepository.gs`
   - `06_Utils.gs`
   - `Index.html`
   - `appsscript.json`
3. Klik `Deploy`.
4. Pilih `New deployment`.
5. Pilih tipe `Web app`.
6. Atur:
   - `Execute as`: `Me`
   - `Who has access`: `Anyone` atau sesuai kebutuhan organisasi
7. Klik `Deploy`.
8. Salin URL Web App.

Contoh URL:

```text
https://script.google.com/macros/s/DEPLOYMENT_ID/exec?page=kiosk&slug=bank-demo
```

## Jika Aplikasi Dipakai Orang Lain

Ada dua cara menggunakan aplikasi ini untuk orang lain.

### 1. Orang Lain Hanya Sebagai Pengguna

Gunakan cara ini jika aplikasi dipakai di kantor/lokasi yang sama.

Contoh:

- pelanggan mengambil nomor dari halaman `kiosk`,
- petugas memakai halaman `operator`,
- TV ruang tunggu memakai halaman `monitor`,
- admin memakai halaman `admin`.

Kamu cukup membagikan link Web App:

```text
WEB_APP_URL?page=kiosk&slug=bank-demo
WEB_APP_URL?page=operator&slug=bank-demo
WEB_APP_URL?page=monitor&slug=bank-demo
WEB_APP_URL?page=admin&slug=bank-demo
```

Setting deployment yang disarankan:

```text
Execute as: Me
Who has access: Anyone
```

Dengan setting ini, orang lain bisa memakai aplikasi tanpa akses edit ke Google Sheet. Data tetap ditulis oleh akun pemilik Apps Script ke Google Sheet yang sudah dikonfigurasi.

Catatan penting:

```text
Semua orang yang memakai link ini akan masuk ke database antrean yang sama.
```

### 2. Orang Lain Ingin Punya Sistem Sendiri

Gunakan cara ini jika aplikasi ingin dipakai oleh kantor/cabang/instansi lain dengan database terpisah.

Langkahnya:

1. Copy project Apps Script.
2. Buat atau copy Google Sheet baru.
3. Ambil ID Google Sheet baru.
4. Isi `manualSpreadsheetId` di `00_Config.gs` dengan ID Google Sheet mereka.
5. Jalankan fungsi `setupDemoData`.
6. Deploy Web App baru.
7. Bagikan link Web App milik mereka.

Dengan cara ini, antrean kantor A dan kantor B tidak bercampur.

### Rekomendasi

Untuk versi saat ini:

```text
1 project Apps Script = 1 lokasi/kantor
1 Google Sheet = 1 database antrean
```

Jika nanti ingin satu project untuk banyak cabang, sistem bisa dikembangkan menjadi multi-cabang dengan beberapa `slug`.

## Setup Database

Database dibuat otomatis saat aplikasi pertama kali dibuka jika Script Property `SPREADSHEET_ID` belum ada.

Script akan membuat spreadsheet berisi sheet:

- `Tenants`
- `Services`
- `Counters`
- `Queues`

Jika ingin membuat ulang database demo secara manual, jalankan fungsi berikut dari editor Apps Script:

```text
setupDemoData
```

### Memakai Google Sheet Milik Sendiri

Jika kamu sudah punya Google Sheet dan ingin aplikasi menulis ke sheet itu:

1. Buka Google Sheet yang ingin dipakai.
2. Ambil ID dari URL.

Contoh URL:

```text
https://docs.google.com/spreadsheets/d/1ABCDEFxxxxxxx/edit
```

ID sheet adalah bagian ini:

```text
1ABCDEFxxxxxxx
```

3. Buka file `00_Config.gs`.
4. Isi:

```javascript
manualSpreadsheetId: '1ABCDEFxxxxxxx',
```

5. Push ulang dengan `clasp push -f`.
6. Di Apps Script editor, jalankan fungsi:

```text
setupDemoData
```

7. Beri izin akses jika diminta.
8. Setelah itu sheet akan otomatis dibuatkan tab:

```text
Tenants
Services
Counters
Queues
```

Catatan: membuat Google Sheet menjadi public tidak wajib. Yang penting Web App dijalankan sebagai `Me`, dan akun Apps Script punya akses edit ke sheet tersebut.

## Data Demo Default

Tenant default:

```text
slug: bank-demo
nama: Bank Demo Makassar
```

Layanan default:

| Prefix | Layanan |
| --- | --- |
| `A` | Teller |

Loket default:

```text
Loket 1
```

## URL Siap Pakai

Ganti `WEB_APP_URL` dengan URL deployment Apps Script.

```text
WEB_APP_URL?page=kiosk&slug=bank-demo
WEB_APP_URL?page=operator&slug=bank-demo
WEB_APP_URL?page=monitor&slug=bank-demo
WEB_APP_URL?page=admin&slug=bank-demo
WEB_APP_URL?page=diagnostic&slug=bank-demo
```

Contoh URL yang benar biasanya terlihat seperti ini:

```text
https://script.google.com/macros/s/DEPLOYMENT_ID/exec?page=kiosk&slug=bank-demo
```

Jika URL dimulai dengan `file:///Users/.../Index.html`, itu hanya preview lokal dan tidak akan menyimpan data ke Google Sheets.

## Rekomendasi Perangkat

Untuk penggunaan nyata:

- `kiosk`: tablet, laptop touchscreen, atau komputer di pintu masuk.
- `operator`: laptop/PC petugas loket.
- `monitor`: TV besar atau monitor ruang tunggu.
- `admin`: laptop/PC pengelola.

## Catatan Monitor Jarak Jauh

Halaman `monitor` dibuat dengan kontras tinggi:

- background indigo/navy gelap,
- nomor antrean sangat besar,
- warna putih dan cyan terang,
- daftar antrean dibatasi agar tidak terlalu kecil,
- layout dibuat jelas untuk TV ruang tunggu.

Palet UI terbaru:

```text
utama: indigo/navy
aksen: cyan terang
peringatan/reset: merah
teks utama: slate gelap atau putih pada monitor
```

## Catatan Teknis

Google Apps Script tidak menyediakan WebSocket server seperti Node.js. Karena itu, halaman monitor memakai polling ringan setiap beberapa detik.

Nomor antrean tetap aman dari nomor ganda karena proses pembuatan tiket dan pemanggilan antrean menggunakan `LockService`.

Nomor antrean memakai sequence per tanggal. Jadi nomor hari ini bisa `A-001`, `A-002`, dan saat besok dibuka lagi akan mulai dari `A-001` tanpa menghapus data antrean kemarin.

Halaman operator dan monitor hanya menampilkan antrean sesuai tanggal hari ini. Antrean menunggu atau nomor yang sedang dipanggil dari tanggal kemarin tidak ditampilkan lagi saat hari berganti.

Data antrean tersimpan di Google Sheets pada sheet `Queues`. Jika listrik mati, nomor yang sudah berhasil tersimpan tidak hilang. Saat aplikasi dibuka ulang, halaman operator dan monitor membaca ulang data dari Google Sheets.

Suara panggilan memakai Web Speech API dari browser. Aplikasi akan memilih voice Indonesia (`id-ID`) jika tersedia. Jika suara masih terdengar beraksen asing, tambahkan/aktifkan voice Bahasa Indonesia di sistem operasi atau browser yang dipakai pada komputer monitor.

UI memakai teknologi yang masih aman untuk Google Apps Script:

- Tailwind CSS CDN untuk styling modern tanpa build step.
- Google Fonts Inter untuk tipografi modern.
- JavaScript vanilla agar tetap ringan dan mudah dipush lewat `clasp`.
- Mock data lokal agar `Index.html` tetap bisa dipreview lewat `file://`.
- Loading overlay untuk proses data seperti ambil nomor, panggil antrean, reset, dan diagnostic.

## Troubleshooting

### Nomor antrean tidak tercatat di Google Sheets

Penyebab paling umum adalah aplikasi dibuka dari file lokal:

```text
file:///Users/.../Index.html
```

Mode tersebut hanya preview UI dan memakai mock data browser. Data tidak dikirim ke Apps Script dan tidak masuk ke Google Sheets.

Solusi:

1. Deploy aplikasi sebagai Web App.
2. Buka URL Web App yang berakhiran `/exec`.
3. Tambahkan parameter halaman, misalnya:

```text
https://script.google.com/macros/s/DEPLOYMENT_ID/exec?page=kiosk&slug=bank-demo
```

4. Ambil nomor dari halaman tersebut.
5. Cek sheet `Queues` di Google Sheets.

Jika masih belum tercatat, pastikan deployment memakai versi terbaru:

```text
Deploy -> Manage deployments -> Edit -> Version: New version -> Deploy
```

### Cek koneksi Google Sheets dan permission

Buka halaman diagnostic:

```text
WEB_APP_URL?page=diagnostic&slug=bank-demo
```

Halaman ini akan mengecek:

- Spreadsheet ID tersedia atau dibuat otomatis.
- Sheet `Tenants`, `Services`, `Counters`, dan `Queues` bisa dibaca.
- Apps Script bisa menulis test row ke sheet `Diagnostics`.
- Link langsung ke Google Sheet database.

## Push Dengan Clasp

Project ini sudah memakai `.clasp.json`.

Untuk push ke Apps Script:

```bash
clasp push -f
```

File yang dipush:

- `appsscript.json`
- `*.gs`
- `Index.html`

File dokumentasi seperti `README.md` dan `CONTEXT.md` hanya untuk lokal.
