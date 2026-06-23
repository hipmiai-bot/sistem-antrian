# Context: Q-Vibe Sistem Antrean

Dokumen ini berisi konteks proyek agar pengembangan berikutnya mudah dilanjutkan.

## Ringkasan

Q-Vibe adalah sistem antrean berbasis Google Apps Script. Targetnya adalah aplikasi antrean seperti bank yang mudah dipasang tanpa server tambahan.

Stack:

- Google Apps Script sebagai backend.
- HTML, Tailwind CSS CDN, Google Fonts, dan JavaScript vanilla untuk frontend.
- Google Sheets sebagai database.
- Web Speech API browser untuk suara panggilan.
- `LockService` untuk menghindari nomor antrean ganda.
- Jika user ingin memakai spreadsheet tertentu, isi `CONFIG.manualSpreadsheetId` di `00_Config.gs`.

## File Penting

| File | Fungsi |
| --- | --- |
| `Code.gs` | Entry file kecil, hanya penanda bahwa logic sudah dipecah. |
| `00_Config.gs` | Konfigurasi global dan header sheet. |
| `01_WebApp.gs` | Entry point Web App `doGet`. |
| `02_Setup.gs` | Setup database demo Google Sheets. |
| `03_PublicApi.gs` | Fungsi publik yang dipanggil frontend via `google.script.run`. |
| `04_QueueService.gs` | Logic state antrean, monitor, dekorasi queue, dan close queue. |
| `05_SheetRepository.gs` | Helper akses Google Sheets dan query data tenant/service/counter/queue. |
| `06_Utils.gs` | Helper tanggal, boolean, dan teks suara panggilan. |
| `Index.html` | Semua UI aplikasi: kiosk, operator, monitor, admin. |
| `appsscript.json` | Manifest Apps Script. |
| `.clasp.json` | Target Apps Script project untuk push dengan clasp. |
| `.claspignore` | Mengatur file yang dikirim ke Apps Script. |
| `README.md` | Panduan penggunaan dan deployment. |

## Apps Script Project

Script ID:

```text
1KMU2Le2C5vxFibsDyS7Pt4IlYfAlv8L_DgYWX8Ip-fRUJMaszcWw6H95
```

Push command:

```bash
clasp push -f
```

## Parameter Halaman

Semua halaman memakai file `Index.html` yang sama. Halaman dipilih dari parameter URL:

```text
page=kiosk
page=operator
page=monitor
page=admin
```

Tenant dipilih dari parameter:

```text
slug=bank-demo
```

## Alur Operasional

1. Pengunjung membuka `page=kiosk`.
2. Pengunjung memilih layanan.
3. Backend menjalankan `createTicket`.
4. Nomor antrean dibuat berdasarkan prefix layanan dan sequence hari ini.
5. Sequence memakai key tenant + layanan + tanggal, sehingga hari baru otomatis mulai lagi dari `A-001`.
6. State monitor/operator hanya memakai data tanggal hari ini, sehingga antrean menunggu dan panggilan aktif kemarin tidak muncul lagi.
7. Petugas membuka `page=operator`.
8. Sistem memakai satu layanan dan satu loket default: `Teller` di `Loket 1`.
9. Petugas menjalankan `operatorNext`.
10. Nomor berubah dari `WAITING` menjadi `CALLING`.
11. Monitor membuka `page=monitor` dan polling `getMonitorState`.
12. Monitor menampilkan nomor aktif dan membacakan panggilan.
13. Petugas menjalankan `operatorFinish`.

Jika listrik mati atau browser tertutup saat ada nomor berstatus `CALLING`, halaman operator akan restore nomor aktif dari `monitor.activeCalls[0]` saat dibuka ulang.

## Model Data Sheet

### Tenants

Menyimpan data organisasi/tenant.

Kolom:

```text
id, companyName, slug, timezone, logoUrl, primaryColor, accentColor, voiceTemplate, createdAt
```

### Services

Menyimpan kategori layanan.

Kolom:

```text
id, tenantId, prefix, displayName, isActive, createdAt
```

### Counters

Menyimpan data loket.

Kolom:

```text
id, tenantId, counterLabel, counterNumber, isActive, createdAt
```

### Queues

Menyimpan transaksi antrean.

Kolom:

```text
id, tenantId, serviceId, queueNumber, sequence, status, counterId, createdAt, calledAt, servedAt, skippedAt, dateKey
```

Status antrean:

```text
WAITING
CALLING
SERVED
SKIPPED
```

## Fungsi Backend Utama

| Fungsi | Keterangan |
| --- | --- |
| `doGet(e)` | Render Web App. `page` dan `slug` dibaca di frontend dari URL. |
| `setupDemoData()` | Membuat database demo di Google Sheets. |
| `getBootstrap(slug)` | Mengambil tenant, layanan, loket, dan state monitor awal. |
| `createTicket(slug, serviceId)` | Membuat nomor antrean baru. |
| `operatorNext(slug, counterId, serviceId)` | Memanggil antrean berikutnya. |
| `operatorRecall(slug, queueId, counterId)` | Mengulang panggilan nomor aktif. |
| `operatorFinish(slug, queueId)` | Menandai antrean selesai. |
| `getMonitorState(slug)` | Mengambil data monitor terbaru. |
| `resetToday(slug)` | Menghapus antrean hari ini untuk tenant tersebut. |

## Catatan UI

Fokus UI saat ini:

- UI memakai Tailwind CSS CDN agar tetap modern tanpa proses build.
- File tetap bisa langsung dipush ke Google Apps Script karena semua ada di `Index.html`.
- Versi awal dibuat sederhana: satu layanan `Teller` dan satu loket `Loket 1`.
- Halaman monitor harus jelas dari jarak jauh.
- Nomor antrean dibuat sangat besar.
- Warna monitor memakai kontras tinggi: indigo/navy gelap, putih, dan cyan terang.
- Kiosk memakai tombol besar agar mudah disentuh.
- Operator dibuat sederhana agar petugas cepat bekerja.
- Saat dibuka lewat `file://`, frontend memakai mock data lokal karena `google.script.run` hanya tersedia di Web App Apps Script.

## Batasan Google Apps Script

Google Apps Script tidak cocok untuk realtime WebSocket. Untuk monitor, sistem memakai polling:

```text
monitor: 2.5 detik
admin: 5 detik
```

Untuk kebutuhan skala besar atau realtime penuh, versi berikutnya bisa dipindahkan ke Node.js + database + WebSocket.

## Hal Yang Perlu Diingat

- Setelah `clasp push -f`, deployment Web App lama bisa belum otomatis memakai kode terbaru.
- Jika user masih melihat tampilan lama, buat deployment version baru:

```text
Deploy -> Manage deployments -> Edit -> Version: New version -> Deploy
```

- Jika `SPREADSHEET_ID` belum ada, aplikasi sekarang membuat database otomatis.
- Jika `CONFIG.manualSpreadsheetId` diisi, aplikasi memakai spreadsheet tersebut dan memastikan schema sheet tersedia.
- Dokumentasi lokal tidak ikut dipush ke Apps Script karena `.claspignore`.
- Untuk dipakai orang lain: pengguna biasa cukup diberi link Web App; instansi lain sebaiknya copy project dan pakai Google Sheet sendiri.

## Catatan Bug Penting: Objek `monitor` Hilang di Operator/Monitor (14 Juni 2026)

### Gejala

- Halaman operator/monitor selalu menampilkan "Antrean Menunggu = 0" dan totals kosong `{}`, padahal halaman diagnostic menunjukkan datanya ADA (mis. 6 WAITING hari ini) dan sheet `Queues` jelas berisi baris WAITING.
- `tenant`, `services`, `counters` tampil normal (nama tenant, dropdown Loket/Teller muncul), tapi hanya bagian antrean yang kosong.

### Akar Masalah

`google.script.run` punya aturan serialisasi ketat: jika objek balasan server mengandung properti yang tidak bisa diserialisasi, properti itu **dibuang diam-diam TANPA error** (call tetap "sukses").

`buildMonitorState_` dulu mengembalikan objek `monitor` yang dibangun dari baris mentah Google Sheet, sehingga membawa nilai yang tidak aman diserialisasi:

- Nilai bertipe `Date` asli (kolom `createdAt`, `calledAt`, `updatedAt`).
- Properti internal `_rowNumber`.
- Referensi objek `tenant` mentah.

Akibatnya `getBootstrap`/`getMonitorState` mengirim balasan, tapi properti `monitor` dibuang di tengah jalan. Di browser `state.monitor` jadi kosong, dan UI memakai fallback `{ waiting: [], totals: {} }` → antrean selalu 0.

### Cara Fix

Di `04_QueueService.gs`, pastikan `buildMonitorState_` mengembalikan objek yang 100% JSON-safe:

1. Rakit objek state hanya dari primitif (`String(...)`, `Number(...)`), termasuk di `decorateQueue_` dan objek `tenant` yang dikecilkan ke field penting saja.
2. Lewatkan seluruh objek melalui `JSON.parse(JSON.stringify(state))` sebelum di-return. Ini mengubah Date jadi string ISO dan membuang nilai non-serializable, dalam satu langkah.

```js
const state = { /* tenant, dateKey, activeCalls, waiting, totals, monitorVideos, monitorSettings, updatedAt */ };
return JSON.parse(JSON.stringify(state)); // wajib: jamin aman untuk google.script.run
```

### Cara Diagnosa Cepat (untuk bug serupa di masa depan)

- Jangan menebak lewat redeploy berulang. Pasang probe di `.then(data => ...)` frontend untuk melihat APA yang benar-benar diterima browser, mis. `Object.keys(data)` dan `!!data.monitor`.
- Kalau sebuah properti objek "hilang" padahal server mengembalikannya, hampir pasti masalah serialisasi `google.script.run` (Date, objek mentah, fungsi, undefined, referensi melingkar).
- Aturan umum: SEMUA fungsi yang dipanggil via `google.script.run` harus mengembalikan objek primitif murni. Saat ragu, bungkus dengan `JSON.parse(JSON.stringify(...))`.

### Catatan Deployment Saat Debugging

- URL `/exec` terkunci ke satu deployment version. `clasp push -f` TIDAK otomatis memperbarui URL `/exec` yang sudah ada.
- Untuk memperbarui URL `/exec` yang SAMA tanpa membuat URL baru: `clasp deploy -i <DEPLOYMENT_ID> -d "deskripsi"`.
- `clasp deploy` tanpa `-i` membuat deployment + URL BARU (bisa menumpuk banyak deployment — hindari).
- URL `/dev` (HEAD) selalu memakai kode terbaru hasil push, tapi hanya bisa dibuka oleh pemilik script yang sedang login.

