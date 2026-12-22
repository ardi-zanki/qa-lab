# Perbandingan tes locator, hybrid, dan AI

[English](E2E-COMPARISON.md) | **Bahasa Indonesia**

Tiga skenario yang sama dari [rencana pengujian](TEST-PLAN.id.md) (QA-01, QA-02, QA-05),
ditulis dengan tiga cara memakai [e2e](https://e2e.com/) dan diukur pada build yang sama.
Playwright tetap menjadi suite regresi utama proyek ini; ini eksperimen di sampingnya.

| Cara | Aksi | Verifikasi | Model | File |
| --- | --- | --- | --- | --- |
| 1. Locator | locator | `expect` | tidak ada | [locator.e2e.ts](../tests-e2e/locator.e2e.ts) |
| 2. Hybrid | locator untuk persiapan, `agent.act` untuk menyetujui | `expect` | run pertama, lalu diputar ulang | [hybrid.e2e.ts](../tests-e2e/hybrid.e2e.ts) |
| 3. AI | `agent.act` | `agent.assert` | setiap run | [ai.e2e.ts](../tests-e2e/ai.e2e.ts) |

## Lingkungan

Diukur pada 22 Desember 2026: macOS, Node.js 26.15.1, e2e 0.26.1, `@e2e-dev/acp` 0.1.5 dengan
`@agentclientprotocol/claude-agent-acp` 0.119.0, alias model `sonnet` lewat login Claude Code,
satu worker, database di memori.

## Hasil

### Kestabilan, setiap skenario sepuluh kali

| Cara | Lulus | Total waktu | Panggilan model | Biaya menurut e2e |
| --- | --- | --- | --- | --- |
| Locator | 30/30 | 9 detik | 0 | $0 |
| Hybrid, diputar ulang (`--strict-cache`) | 30/30 | 16 detik | 0 | $0 |
| AI (`--no-cache`) | 30/30 | 8 menit 57 detik | 90 | $1.63 (3,8 juta token, 93% dari cache) |

Biaya adalah perkiraan yang dicetak e2e. Dengan login langganan, pemakaian ini memotong kuota
paket, bukan ditagih per run.

Merekam suite hybrid pertama kali butuh 30 detik, 3 panggilan model, dan $0.09.

### Deteksi BUG-001 (`APPROVAL_LEGACY_BUG=1`)

| Cara | Run QA-05 yang lulus | Bentuk laporan kegagalan |
| --- | --- | --- |
| Locator | 0/1 | `ASSERTION_FAILED` pada status |
| Hybrid, putar ulang dengan `--strict-cache` | 0/1 | `REPLAY_STALE` (keadaan akhir tidak cocok) |
| Hybrid, putar ulang dengan ambil alih agen | 0/1 | `agent.act failed`, disertai penjelasan agen |
| Hybrid, langsung | 0/5 | `agent.act failed` |
| AI, langsung | 0/5 | `agent.act failed` |

Tidak ada run yang lulus. Menurut laporannya, agen memasukkan kode yang diberikan, melihat
penolakan, lalu berhenti; agen tidak pindah ke fixture lain atau mencoba kode lain.

Pada cara 2 dan 3, kegagalan muncul dari `agent.act`, sehingga `agent.assert` tidak pernah
dijalankan. Juri AI diuji terpisah dengan probe sementara: saat permintaan masih pending, ia
diminta membenarkan bahwa statusnya `Approved`. Klaim itu ditolak 5 dari 5 kali.

### Mengubah teks tombol

"Approve document" diganti menjadi "Confirm approval", tanpa perubahan perilaku.

| Cara | Hasil | Waktu |
| --- | --- | --- |
| Locator | 0/3, `LOCATOR_NOT_FOUND` | 17 detik |
| Hybrid dengan `--strict-cache` | 0/3, `REPLAY_STALE` (target tidak ditemukan) | 45 detik |
| Hybrid, agen boleh ambil alih | 3/3, lalu 3/3 diputar ulang dengan rekaman baru | 68 detik, lalu 3 detik |
| AI | 3/3 | 57 detik |

## Kesimpulan saya

- **Locator menjadi penjaga rilis.** Cepat, gratis, dan pesan gagalnya menunjuk ke penyebab.
- **Hybrid dengan `--strict-cache` berperilaku seperti tes locator di CI.** Bug sungguhan dan
  ganti nama yang tidak berbahaya sama-sama muncul sebagai `REPLAY_STALE`, jadi tetap harus
  diperiksa manusia untuk membedakannya.
- **Ambil alih agen praktis tetapi perlu direview.** Agen menyerap ganti nama itu tanpa
  diminta. Satu-satunya jejaknya adalah file yang berubah di `.e2e/cache/`, jadi review seperti
  kode.
- **Tes AI murni bertahan saat teks berubah tetapi paling mahal.** Lebih cocok untuk smoke
  check dan eksplorasi daripada penjaga setiap commit.
- **Agen bisa menghabiskan jatah percobaan.** Pada satu run ambil alih, agen menekan tombol
  setuju dua kali setelah ditolak. Aplikasi ini mengunci permintaan setelah tiga kode salah
  (QA-15), jadi percobaan ulang agen bisa mengubah keadaan yang sedang diuji.

## Keterbatasan eksperimen

- Satu aplikasi kecil dengan label jelas, dan kode demo tertulis di layar. Keduanya
  memudahkan agen.
- Satu model, satu komputer, satu hari. Sepuluh pengulangan tidak menunjukkan kestabilan
  jangka panjang.
- Deteksi bug dijalankan sekali untuk baris locator dan putar ulang, lima kali untuk baris
  langsung.
- Hanya satu jenis perubahan UI yang dicoba.
- Probe juri memakai satu klaim yang jelas-jelas salah. Ini tidak membuktikan apa pun untuk
  kesalahan halus, misalnya waktu persetujuan yang salah.
- Satu panggilan `agent.act` memakan 190 detik, padahal panggilan serupa 6 sampai 11 detik.
  Penyebabnya tidak diselidiki.
- e2e belum mencapai versi 1.0, dan API-nya bisa berubah antar rilis minor.

## Cara menjalankan

```sh
npm ci
npx playwright install chromium
npm run test:e2e                          # tes API, cara 1 dan 2 (putar ulang), tanpa model
npm run test:e2e:ai                       # cara 3, perlu login Claude Code
npm run test:e2e:record                   # rekam ulang cara 2 setelah UI berubah
APPROVAL_LEGACY_BUG=1 npm run test:e2e    # diharapkan: tiga tes QA-05 gagal
```

Script npm mematikan telemetri e2e. CI hanya menjalankan `npm run test:e2e`, sehingga tidak
memerlukan kredensial model.
