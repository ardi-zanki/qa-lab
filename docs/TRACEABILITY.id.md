# Matriks traceability

[English](TRACEABILITY.md) | **Bahasa Indonesia**

Matriks ini menghubungkan kebutuhan di [spesifikasi](REQUIREMENTS.id.md), skenario di
[rencana pengujian](TEST-PLAN.id.md),
dan tes otomatis yang memeriksanya. ID skenario (`QA-xx`) dipakai sebagai
awalan nama tes Playwright, jadi `npx playwright test --grep "QA-05"` menjalankan
semua tes untuk skenario itu.

`npm run check:trace` memeriksa bahwa matriks ini tetap sinkron: setiap ID di
rencana pengujian punya minimal satu tes Playwright, satu baris di tabel ini, dan
satu rujukan dari spesifikasi kebutuhan. Tidak boleh ada tes atau rujukan dengan
ID yang tidak ada di rencana. Skrip itu juga memeriksa bahwa
versi Inggris dan Indonesia setiap dokumen memuat ID yang sama. CI menjalankan
pemeriksaan itu sebelum tes.

| ID | Skenario | Tes API (`tests/approval.api.spec.ts`) | Tes UI (`tests/approval.web.spec.ts`) | Postman |
| --- | --- | --- | --- | --- |
| QA-01 | Alur normal: kode valid menyetujui permintaan | valid code approves a request and persists the timestamp | approves a request and shows the saved state after reload | Approve with the correct standard code |
| QA-02 | Kode salah ditolak, status tetap pending | rejects a wrong six-digit code without changing the request | shows an error for a wrong code and lets the user retry | Reject incorrect code |
| QA-03 | Pemulihan setelah kode salah | | shows an error for a wrong code and lets the user retry | |
| QA-04 | Format kode salah ditolak | rejects truncated and numeric codes | | Reject a numeric code |
| QA-05 | Kode berawalan nol diterima | a leading zero remains part of a valid approval code | approves a document whose code starts with zero | Accept a valid code with a leading zero |
| QA-06 | Persetujuan ulang tidak menimpa data | duplicate approval preserves the original timestamp | | Reject duplicate approval |
| QA-07 | Dua tab: tab yang basi menyinkronkan diri | | refreshes a stale approval in a second tab without changing the timestamp; synchronizes two tabs after simultaneous approval attempts | |
| QA-08 | Judul 80 karakter pada layar 390 px | | validates an overlong title and wraps an 80-character title on a narrow screen | |
| QA-09 | Validasi judul di UI | | validates an overlong title and wraps an 80-character title on a narrow screen | |
| QA-10 | Validasi kode di UI | | shows an error for a wrong code and lets the user retry | |
| QA-11 | JSON rusak dan fixture tidak didukung | rejects malformed JSON and unsupported fixtures | | |
| QA-12 | ID dan rute tidak dikenal | returns not found for unknown requests and routes | | |
| QA-13 | Batas panjang judul | accepts titles at the minimum and maximum lengths; rejects empty, whitespace-only, and overlong titles | blocks empty and whitespace-only titles in the form; creates a request with a one-character title | |
| QA-14 | Dua persetujuan bersamaan | allows only one of two simultaneous approvals | synchronizes two tabs after simultaneous approval attempts | |
| QA-15 | Batas percobaan dan kunci 429 | locks a request after three wrong codes and unlocks it after the lock period; counts only wrong codes of valid format, and only for the same request; starts counting from zero again after a lock ends; an already approved request reports 409, not 429 | shows a lock message after three wrong codes and recovers when the lock ends | |
| QA-16 | Metode HTTP tidak sesuai (405) | answers 405 with an Allow header when the method does not match the route | | |
| QA-17 | Content-Type selain JSON (415) | accepts only application/json request bodies | | |
| QA-18 | Body lebih dari 1024 byte (413) | rejects request bodies larger than 1024 bytes | | |

Sel kosong berarti skenario itu tidak diperiksa di lapisan tersebut. Contohnya QA-03
sengaja hanya diuji di UI, karena yang diperiksa adalah pesan kesalahan yang hilang.

## Tes perbandingan e2e

Sebagian skenario juga ditulis dengan e2e: [API](../tests-e2e/api.e2e.ts), [locator](../tests-e2e/locator.e2e.ts), [hybrid](../tests-e2e/hybrid.e2e.ts), [AI](../tests-e2e/ai.e2e.ts). File API mencakup lima skenario yang sama
dengan koleksi Postman. Tiga file lainnya membandingkan tiga cara menggerakkan UI (lihat
[perbandingan](E2E-COMPARISON.id.md)). Tidak satu pun menggantikan tes Playwright di atas. CI
menjalankan semuanya kecuali AI murni. `npm run check:trace` memeriksa bahwa ID di tabel ini
cocok dengan nama tes.

| ID | Skenario | API | Locator | Hybrid | AI |
| --- | --- | --- | --- | --- | --- |
| QA-01 | Kode valid menyetujui permintaan | ya | ya | ya | ya |
| QA-02 | Kode salah membiarkan status pending | ya | ya | ya | ya |
| QA-04 | Format kode salah ditolak | ya | | | |
| QA-05 | Kode berawalan nol diterima | ya | ya | ya | ya |
| QA-06 | Persetujuan ulang tidak menimpa data | ya | | | |
