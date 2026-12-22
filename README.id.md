# Document Approval QA Lab

[English](README.md) | **Bahasa Indonesia**

[![QA checks](https://github.com/ardi-zanki/qa-lab/actions/workflows/qa.yml/badge.svg?branch=main)](https://github.com/ardi-zanki/qa-lab/actions/workflows/qa.yml)

Proyek portofolio QA untuk alur persetujuan dokumen dengan kode enam digit.
Data dan kode hanya fixture sintetis. Aplikasi ini tidak mengelola dokumen nyata,
memverifikasi identitas, atau membuat tanda tangan elektronik.
Aplikasinya sengaja kecil supaya fokusnya ada pada pekerjaan testing: analisis risiko,
desain tes, otomasi API dan browser, investigasi defect, dan perbandingan terukur dengan
testing berbasis AI.

**Ringkasan hasil** ([laporan ringkasan hasil tes](docs/TEST-SUMMARY.id.md)):

- 18 skenario tes, semuanya diotomasi dengan Playwright: 26 tes API dan browser, semua lulus.
- 22 dari 22 assertion Postman lulus lewat Newman.
- [Tes locator, hybrid, dan AI dibandingkan](docs/E2E-COMPARISON.id.md) pada tiga skenario:
  tiap cara lulus 30 dari 30 run berulang dan menangkap bug yang ditanam.
- [Exploratory testing](docs/EXPLORATORY-001.id.md) menghasilkan 9 temuan: 4 sudah diperbaiki
  dan dijaga tes, 5 temuan keparahan rendah masih terbuka.
- 1 bug yang sengaja ditanam ([BUG-001](docs/BUG-001.id.md)) direproduksi, dilacak sampai akar
  masalahnya, dan diuji ulang.

**Teknologi:** Node.js 26 (`node:sqlite`), SQLite, HTML, CSS, JavaScript,
Playwright Test (TypeScript), e2e, Postman, dan GitHub Actions.

![Tampilan awal aplikasi Document Approval QA Lab dengan formulir pembuatan permintaan](docs/images/app-preview.png)

![Tampilan aplikasi dengan permintaan Purchase request berstatus Approved dan waktu persetujuan WIB](docs/images/approved-state.png)

## Yang ditunjukkan proyek ini

| Kemampuan | Bukti |
| --- | --- |
| Analisis kebutuhan | [User story dan acceptance criteria](docs/REQUIREMENTS.id.md), tiap kriteria dipetakan ke skenario tes |
| Desain tes berbasis risiko | [Rencana pengujian](docs/TEST-PLAN.id.md) berisi 18 skenario (normal, negatif, pemulihan, edge case, replay, dua tab, layout, batas nilai, konkurensi, batas percobaan, kontrak HTTP) dan [matriks traceability](docs/TRACEABILITY.id.md) yang menghubungkan tiap ID `QA-xx` ke tes otomatis |
| API testing | [Kontrak API](docs/API.id.md), tes API Playwright, [tes API e2e](tests-e2e/api.e2e.ts), dan [koleksi Postman](postman/Document-Approval-QA.postman_collection.json) dengan assertion pada status, kode error, dan data tersimpan |
| Otomasi UI | Tes browser Playwright untuk alur persetujuan, validasi form, konflik dua tab, dan layout 390 px |
| Pelaporan tes | [Laporan ringkasan hasil tes](docs/TEST-SUMMARY.id.md): hasil per suite, cakupan per user story, defect, risiko tersisa, dan keterbatasan |
| Exploratory testing | [Catatan sesi EXPLORATORY-001](docs/EXPLORATORY-001.id.md): charter, waktu, dan sembilan temuan beserta keparahannya, termasuk tidak adanya batas percobaan kode (diperbaiki, QA-15) dan tiga temuan kontrak API (diperbaiki, QA-16 sampai QA-18) |
| Investigasi defect | [BUG-001](docs/BUG-001.id.md): kode berawalan nol ditolak. Laporannya memakai trace Playwright untuk memisahkan masalah UI dari masalah server |
| Testing berbantuan AI | [Perbandingan tes locator, hybrid, dan AI](docs/E2E-COMPARISON.id.md) dengan e2e: kestabilan, deteksi bug, ketahanan terhadap perubahan UI, dan biaya |
| CI | GitHub Actions menjalankan cek tipe dan traceability, suite Playwright, koleksi Postman (lewat Newman), serta tes e2e API, locator, dan hybrid putar ulang pada setiap push |

## Studi kasus kode 042731

1. **Risiko.** Kode yang valid harus bisa menyetujui permintaan. Kode yang salah harus membiarkan status tetap `pending`.
2. **Bug.** Pada mode legacy, `042731` ditolak dengan `422 INCORRECT_CODE` dan permintaan tetap `pending`.
3. **Bukti.** Trace browser memperlihatkan bahwa UI mengirim kode sebagai teks dan menerima `422`. Tes API langsung menghasilkan respons yang sama sehingga masalah bisa dilokalisasi ke server.
4. **Perbaikan.** Server membandingkan kode sebagai teks enam digit agar nol di depan tetap dipertahankan.
5. **Regresi.** Jalankan `npm test` untuk memeriksa kode valid dan tidak valid, status setelah reload, persetujuan ulang, sinkronisasi status di dua tab, serta judul panjang di layar sempit. `npm run test:bug` menjalankan dua tes reproduksi yang sengaja gagal di mode legacy.

![Playwright Trace Viewer menampilkan request persetujuan kode 042731 dan respons HTTP 422 pada mode legacy](docs/images/leading-zero-trace.png)

Isi request pada trace yang sama, dengan nol di depan masih utuh:

![Panel Network pada trace menampilkan isi request dengan kode "042731" sebagai teks](docs/images/leading-zero-payload.png)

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

### e2e: locator, hybrid, dan AI

```sh
npm run test:e2e      # API, locator, dan hybrid putar ulang, tanpa model
npm run test:e2e:ai   # AI murni, perlu login Claude Code dan memakai kuotanya
```

Cara kerja, hasil pengukuran, dan cara merekam ulang ada di
[dokumen perbandingan](docs/E2E-COMPARISON.id.md).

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
[Workflow QA](.github/workflows/qa.yml) menjalankan cek tipe dan traceability, tes
Playwright, koleksi Postman, serta tes e2e tanpa model pada push, pull request, atau pemicu
manual. Unduh artefak `playwright-report`
dari halaman run untuk memeriksa hasil tes. Untuk kegagalan browser, laporan
menyertakan trace. Mode bug dijalankan terpisah dari workflow regresi normal.

## Struktur folder

| Path | Isi |
| --- | --- |
| `app/` | Server HTTP Node dan tampilan browser |
| `tests/` | Spec API dan browser Playwright dalam TypeScript, beserta tipe API. Ini suite regresi utama |
| `tests-e2e/`, `e2e.config.ts` | Tes yang ditulis dengan alat e2e: lima skenario API, serta tiga skenario UI dalam tiga cara (locator, hybrid, AI) untuk [perbandingan](docs/E2E-COMPARISON.id.md); rekaman untuk putar ulang ada di `.e2e/cache/` |
| `postman/` | Koleksi Postman |
| `scripts/` | Pemeriksa traceability dan penjalan koleksi lewat Newman |
| `docs/` | Kebutuhan, rencana pengujian, traceability, catatan exploratory, laporan hasil tes, perbandingan cara tes, kontrak API, laporan bug, tangkapan layar |
| `.github/workflows/qa.yml` | Pipeline CI |

Setiap dokumen di `docs/` tersedia dalam bahasa Inggris dan Indonesia (`*.id.md`). Aplikasi,
kode tes, dan nama tes berbahasa Inggris.

## Referensi

- [Playwright di GitHub Actions](https://playwright.dev/docs/ci)
- [Postman Collection Runner](https://learning.postman.com/docs/tests-and-scripts/running-collections/intro-to-collection-runs)
- [e2e](https://e2e.com/docs)

## Lisensi

MIT. Lihat [LICENSE](LICENSE).
