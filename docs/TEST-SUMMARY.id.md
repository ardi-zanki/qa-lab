# Laporan ringkasan hasil tes

[English](TEST-SUMMARY.md) | **Bahasa Indonesia**

Laporan ini merangkum satu siklus pengujian pada build tertentu. Angkanya berasal dari
run nyata pada tanggal dan build di bawah, bukan dari template.

| Item | Nilai |
| --- | --- |
| Tanggal | 22 Desember 2026, 10:30 WIB |
| Build | Kode aplikasi dari commit `4013812`, branch `main`, dengan tes Playwright yang diperbarui pada siklus ini (lihat *Pemeriksaan efektivitas tes*) |
| Lingkungan | macOS, Node.js 26.15.1, Chromium dari Playwright 1.66.1, TypeScript 7.1.2, Newman 6.2.3, e2e 0.26.1 |
| CI | Run GitHub Actions pada `4013812`, sebelum tes diperbarui, lulus: `typecheck`, `check:trace`, `npm test`, `npm run test:postman`, dan `npm run test:e2e` ([run](https://github.com/ardi-zanki/qa-lab/actions/runs/50961553665)). Angka di bawah berasal dari run lokal dan mencakup tes yang diperbarui. |
| Mode aplikasi | Fixed (utama) dan legacy (hanya untuk reproduksi BUG-001) |
| Database | SQLite di memori, masa kunci 1,5 detik (`APPROVAL_LOCK_MS`) pada run Playwright |

## Kesimpulan

Lulus untuk tujuan lab ini. Seluruh 18 skenario di [rencana pengujian](TEST-PLAN.id.md)
memiliki tes otomatis Playwright dan lulus pada mode fixed. Tidak ada defect terbuka dengan
keparahan Tinggi atau Sedang. Tersisa lima temuan keparahan Rendah (EXP-05 sampai
EXP-09) yang sengaja tidak diperbaiki, lihat bagian *Defect dan temuan*.

## Hasil per suite

| Suite | Perintah | Total | Lulus | Gagal | Durasi |
| --- | --- | --- | --- | --- | --- |
| Playwright API | `npm test` | 17 | 17 | 0 | bagian dari run di bawah |
| Playwright UI (Chromium) | `npm test` | 9 | 9 | 0 | bagian dari run di bawah |
| **Playwright total, mode fixed** | `npm test` | **26** | **26** | **0** | 6,8 detik |
| Postman (Newman) | `npm run test:postman` | 11 request, 22 assertion | 22 | 0 | 0,17 detik |
| e2e, API, locator, dan hybrid putar ulang | `npm run test:e2e` | 11 | 11 | 0 | 3,5 detik |
| Playwright, mode legacy, hanya reproduksi | `npm run test:bug` | 2 (hanya `@leading-zero`) | 0 | 2 (diharapkan) | sekitar 2 detik |
| Playwright, mode legacy, suite penuh | `npx playwright test --config playwright.legacy.config.ts` | 26 | 24 | 2 (diharapkan) | 9,2 detik |
| e2e, mode legacy | `APPROVAL_LEGACY_BUG=1 npm run test:e2e` | 11 | 8 | 3 (diharapkan) | 26 detik |
| Pemeriksaan tipe (TypeScript) | `npm run typecheck` | Spec dan config | tanpa error | 0 | 0,5 detik |
| Konsistensi dokumen | `npm run check:trace` | 18 skenario | 18 | 0 | kurang dari 1 detik |

- Tidak ada tes yang gagal di luar dugaan atau dilewati. Seluruh suite Playwright juga
  dijalankan dengan `--repeat-each 3`: 78 dari 78 lulus. Run berulang dan run legacy
  dijalankan paralel dengan suite lain, jadi durasinya lebih lama daripada jika dijalankan sendiri.
- 26 tes Playwright yang sama dijalankan pada kedua mode aplikasi. Dua kegagalan di mode legacy
  adalah dua tes `@leading-zero` (QA-05, API dan UI). Itu hasil yang diharapkan: tes tersebut
  mereproduksi BUG-001 dan lulus pada mode fixed. Tiga kegagalan e2e di mode legacy juga QA-05
  (API, locator, hybrid).
- Suite e2e AI murni (`npm run test:e2e:ai`) memanggil model, sehingga tidak termasuk siklus ini
  maupun CI. Hasil pengukurannya ada di [dokumen perbandingan](E2E-COMPARISON.id.md).

## Cakupan terhadap kebutuhan

Rincian per skenario ada di [matriks traceability](TRACEABILITY.id.md).

| User story | Skenario | Hasil |
| --- | --- | --- |
| US-01 Membuat permintaan | QA-01, QA-09, QA-11, QA-13 | Lulus |
| US-02 Menyetujui dengan kode | QA-01, QA-05, QA-07 | Lulus |
| US-03 Menolak kode salah | QA-02, QA-03, QA-04, QA-10 | Lulus |
| US-04 Persetujuan hanya sekali | QA-06, QA-07, QA-14 | Lulus |
| US-05 Tampilan layar sempit | QA-08 | Lulus |
| US-06 Respons kesalahan API | QA-11, QA-12, QA-16, QA-17, QA-18 | Lulus |
| US-07 Batas tebakan kode | QA-15 | Lulus |

Cakupan per lapisan: 18 dari 18 skenario punya tes Playwright. Lima di antaranya (QA-01, QA-02,
QA-04, QA-05, QA-06) juga diperiksa di koleksi Postman. Tiga belas dari 18 skenario punya tes API
langsung, dan sebelas punya tes UI. Kelima skenario itu juga ditulis dengan e2e,
dan QA-01, QA-02, serta QA-05 juga ditulis di sana untuk UI.

## Pemeriksaan efektivitas tes

Tes yang lulus belum membuktikan bahwa tes itu akan menangkap bug. Pada siklus ini lima bug
kecil dimasukkan satu per satu ke salinan sementara aplikasi, lalu suite Playwright dijalankan
terhadap masing-masing. Empat di antaranya lolos dari 25 tes sebelumnya, padahal perilakunya
sudah tertulis di rencana pengujian atau kontrak API. Tes kemudian dilengkapi dan pemeriksaan
diulang.

| Bug yang dimasukkan | Skenario | Sebelum | Sesudah |
| --- | --- | --- | --- |
| Formulir mengirim judul yang hanya berisi spasi ke API | QA-13 | Lolos | Tertangkap |
| Formulir mengirim judul 81 karakter ke API sambil menampilkan peringatan | QA-09 | Lolos | Tertangkap |
| Formulir mengirim kode enam karakter yang berisi huruf ke API | QA-10 | Lolos | Tertangkap |
| Hitungan kode salah tidak kembali ke nol setelah kunci berakhir | QA-15 | Lolos | Tertangkap |
| Permintaan terkunci setelah empat kode salah, bukan tiga (kontrol) | QA-15 | Tertangkap | Tertangkap |

Ini pemeriksaan manual terhadap lima bug pilihan, bukan mutation testing penuh. `check:trace`
hanya membandingkan ID, jadi tidak bisa menemukan celah seperti ini.

## Defect dan temuan

| ID | Keparahan | Ringkasan | Status |
| --- | --- | --- | --- |
| BUG-001 | Tinggi | Kode valid berawalan nol ditolak pada mode legacy. Cacat ini sengaja ditanam untuk latihan investigasi. | Diperbaiki. Retest lulus, dan mode legacy masih mereproduksinya |
| EXP-01 | Tinggi | Tidak ada batas percobaan kode | Diperbaiki (QA-15) |
| EXP-02 | Sedang | `Content-Type` tidak diperiksa | Diperbaiki (QA-17) |
| EXP-03 | Sedang | Tidak ada batas ukuran body | Diperbaiki (QA-18) |
| EXP-04 | Rendah | Metode HTTP salah menghasilkan 404, bukan 405 | Diperbaiki (QA-16) |
| EXP-05 | Rendah | Panjang judul dihitung dalam unit UTF-16 | Terbuka |
| EXP-06 | Rendah | Spasi di sekitar kode tidak dipangkas di UI | Terbuka |
| EXP-07 | Rendah | `/api/requests/001` dan `/api/requests/1` menunjuk ke sumber daya yang sama | Terbuka |
| EXP-08 | Rendah | Kegagalan jaringan menampilkan teks mentah browser | Terbuka |
| EXP-09 | Rendah | Parameter `?request=` tidak valid diperlakukan tidak konsisten | Terbuka |

Detail EXP-01 sampai EXP-09 ada di [EXPLORATORY-001](EXPLORATORY-001.id.md), dan BUG-001 di
[laporan bug](BUG-001.id.md).

## Risiko dan keterbatasan

- **Satu browser.** UI hanya diuji di Chromium. Firefox, WebKit, dan perangkat nyata belum dicakup.
- **Tanpa aksesibilitas dan performa.** Tidak ada pemeriksaan pembaca layar, kontras, atau beban.
- **Masa kunci default belum dijalankan otomatis.** Tes memakai masa kunci 1,5 detik agar cepat.
  Nilai default 60 detik dicek manual pada build ini: permintaan terkunci menghasilkan `429`
  dengan `Retry-After: 60`.
- **Tes konkurensi bersifat regresi.** Kode server membaca dan memperbarui status secara
  sinkron dalam satu proses Node.js, jadi tes QA-14 menjaga perilaku yang benar tetapi tidak
  membuktikan keamanan di bawah banyak proses atau database bersama.
- **Tanpa autentikasi.** Kode persetujuan adalah fixture tetap yang bahkan ditampilkan di UI.
  Lab ini menguji aturan bisnis, bukan keamanan produksi.
- **Sesi exploratory singkat dan berbasis skrip.** Eksplorasi manual yang lebih panjang
  kemungkinan menemukan hal lain.
- **Langkah e2e yang direkam bergantung pada UI.** Kontrol yang diganti namanya membuat
  `npm run test:e2e` gagal sampai suite hybrid direkam ulang.
- **Peringatan audit pada dependensi dev.** Newman 6.2.3 membawa 20 peringatan `npm audit`
  pada dependensi transitifnya (termasuk satu critical). `npm audit --omit=dev` menghasilkan
  0 temuan. Alat ini hanya menjalankan koleksi milik sendiri terhadap `127.0.0.1`.

## Cara mengulang

```sh
npm ci
npx playwright install chromium
npm run check:trace
npm test
npm run test:postman
npm run test:e2e
npm run test:bug     # dua tes @leading-zero di mode legacy: keduanya gagal, sesuai harapan
npx playwright test --config playwright.legacy.config.ts   # suite penuh di mode legacy: 24 lulus, 2 gagal
```
