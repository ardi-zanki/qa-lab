# Document Approval QA Lab

[English](README.md) | **Bahasa Indonesia**

[![QA checks](https://github.com/ardi-zanki/qa-lab/actions/workflows/qa.yml/badge.svg?branch=main)](https://github.com/ardi-zanki/qa-lab/actions/workflows/qa.yml)

Proyek portofolio QA untuk alur persetujuan dokumen dengan kode enam digit.
Data dan kode hanya fixture sintetis. Aplikasi ini tidak mengelola dokumen nyata,
memverifikasi identitas, atau membuat tanda tangan elektronik.

**Ringkasan hasil** ([laporan ringkasan hasil tes](docs/TEST-SUMMARY.id.md)):

- 18 skenario tes, semuanya diotomasi dengan Playwright: 25 tes API dan browser, semua lulus.
- 22 dari 22 assertion Postman lulus lewat Newman.
- [Exploratory testing](docs/EXPLORATORY-001.id.md) menghasilkan 9 temuan: 4 sudah diperbaiki
  dan dijaga tes, 5 temuan keparahan rendah masih terbuka.
- 1 bug yang sengaja ditanam ([BUG-001](docs/BUG-001.id.md)) direproduksi, dilacak sampai akar
  masalahnya, dan diuji ulang.

**Teknologi:** Node.js 26 (`node:sqlite`), SQLite, HTML, CSS, JavaScript,
Playwright Test (TypeScript), Postman, dan GitHub Actions.

![Tampilan awal aplikasi Document Approval QA Lab dengan formulir pembuatan permintaan](docs/images/app-preview.png)

![Tampilan aplikasi dengan permintaan Purchase request berstatus Approved dan waktu persetujuan WIB](docs/images/approved-state.png)

## Perbandingan cara tes dengan AI

Selain Playwright, tiga skenario ditulis dengan [e2e](https://e2e.com/) dalam tiga cara: locator,
hybrid (locator dan AI), dan AI murni. Hasil pengukuran kestabilan, deteksi bug, ketahanan
terhadap perubahan UI, dan biaya ada di [dokumen perbandingan](docs/E2E-COMPARISON.id.md).

## Studi kasus kode 042731

1. **Risiko.** Kode yang valid harus bisa menyetujui permintaan. Kode yang salah harus membiarkan status tetap `pending`.
2. **Bug.** Pada mode legacy, `042731` ditolak dengan `422 INCORRECT_CODE` dan permintaan tetap `pending`.
3. **Bukti.** Trace browser memperlihatkan bahwa UI mengirim kode sebagai teks dan menerima `422`. Tes API langsung menghasilkan respons yang sama sehingga masalah bisa dilokalisasi ke server.
4. **Perbaikan.** Server membandingkan kode sebagai teks enam digit agar nol di depan tetap dipertahankan.
5. **Regresi.** Jalankan `npm test` untuk memeriksa kode valid dan tidak valid, status setelah reload, persetujuan ulang, sinkronisasi status di dua tab, serta judul panjang di layar sempit. `npm run test:bug` menjalankan dua tes reproduksi yang sengaja gagal di mode legacy.

![Playwright Trace Viewer menampilkan request persetujuan kode 042731 dan respons HTTP 422 pada mode legacy](docs/images/leading-zero-trace.png)

Lihat [laporan BUG-001](docs/BUG-001.id.md) dan [rencana pengujian](docs/TEST-PLAN.id.md) untuk langkah reproduksi dan hasil yang diharapkan.

## Menjalankan proyek

Siapkan Node.js 26 atau lebih baru. Jalankan perintah berikut dari folder proyek.

```sh
npm ci
npx playwright install chromium
npm start
```

Buka [aplikasi lokal](http://127.0.0.1:4173/). Isi judul, pilih **Standard code**
(`123456`) atau **Code with leading zero** (`042731`), lalu buat dan setujui
permintaan. Aplikasi menyimpan data demo di `var/approval.sqlite`.

### Pengujian manual dan Postman

Perilaku yang diharapkan ada di [spesifikasi kebutuhan](docs/REQUIREMENTS.id.md).
Hasil eksplorasi di luar skenario terstruktur ada di [catatan sesi exploratory](docs/EXPLORATORY-001.id.md),
dan hasil satu siklus pengujian ada di [laporan ringkasan hasil tes](docs/TEST-SUMMARY.id.md).
Ikuti [matriks pengujian](docs/TEST-PLAN.id.md) (dipetakan ke tes otomatis di
[matriks traceability](docs/TRACEABILITY.id.md)) dan
[kontrak API](docs/API.id.md). Saat aplikasi berjalan, impor
[koleksi Postman](postman/Document-Approval-QA.postman_collection.json).
Jalankan koleksi dari awal sampai akhir di **Collection Runner**, atau jalankan
`npm run test:postman` untuk menjalankannya lewat Newman di command line. CI memakai
perintah yang sama dan mengunggah laporan JUnit. Variabel
`baseUrl` sudah menunjuk ke aplikasi lokal. Setiap run membuat dua record baru
dan menggunakan ID dari respons create.

Untuk melihat data yang tersimpan di SQLite, jalankan kueri berikut dari folder
proyek. Cocokkan ID dengan respons `POST /api/requests`.

```sh
sqlite3 -header -column var/approval.sqlite \
  'SELECT id, fixture, status, approved_at FROM approval_requests ORDER BY id;'
```

### Playwright dan investigasi bug

```sh
npm test
npm run report
```

Playwright menyalakan server sendiri dan memakai database sementara di memori.
Jalankan skenario regresi pada versi yang sengaja bermasalah dengan perintah
berikut. Dua tes diharapkan gagal dengan HTTP `422` saat mengharapkan `200`.

```sh
npm run test:bug
npm run report -- playwright-report-legacy
```

Buka **Trace** pada tes browser yang gagal dan ikuti langkah investigasi di
[laporan BUG-001](docs/BUG-001.id.md). Untuk mereproduksi secara manual, hentikan
server manual yang sedang berjalan dan jalankan
`APPROVAL_LEGACY_BUG=1 npm start` (macOS/Linux). Buat permintaan baru sebelum
membandingkan kedua mode.

## GitHub Actions

Lihat [hasil run GitHub Actions](https://github.com/ardi-zanki/qa-lab/actions/workflows/qa.yml).
[Workflow QA](.github/workflows/qa.yml) menjalankan tes API dan browser pada
push, pull request, atau pemicu manual. Unduh artefak `playwright-report`
dari halaman run untuk memeriksa hasil tes. Untuk kegagalan browser, laporan
menyertakan trace. Mode bug dijalankan terpisah dari workflow regresi normal.

## Referensi

- [Playwright di GitHub Actions](https://playwright.dev/docs/ci)
- [Postman Collection Runner](https://learning.postman.com/docs/tests-and-scripts/running-collections/intro-to-collection-runs)
