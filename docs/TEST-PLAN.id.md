# Rencana pengujian persetujuan dokumen

[English](TEST-PLAN.md) | **Bahasa Indonesia**

Risiko utama adalah permintaan disetujui dengan kode yang salah atau permintaan
valid tertahan. Untuk memeriksanya, validasi respons dan status yang tersimpan
setelah setiap hasil penting. Buat record baru untuk setiap skenario, kecuali
kasus retry dan replay yang memang memakai record yang sama.

| ID | Jenis | Langkah atau input | Hasil yang diharapkan |
| --- | --- | --- | --- |
| QA-01 | Normal | Buat fixture standard dan kirim kode `"123456"` | Create `201`, approve `200`, status `approved`, timestamp UTC terisi. Status tetap sama setelah GET atau reload. |
| QA-02 | Negatif | Buat fixture standard dan kirim `"999999"`. Lewat API, kirim juga ke tiap fixture kode valid milik fixture yang lain. | `422 INCORRECT_CODE`. GET tetap `pending` dengan `approvedAt: null`. UI menampilkan pesan kesalahan dan `Last attempt: Failed`. |
| QA-03 | Pemulihan | Setelah QA-02, kirim `"123456"` pada record yang sama | `200`, status berubah menjadi `approved`, pesan kesalahan hilang dari UI. |
| QA-04 | Negatif | Kirim kode numerik `42731` atau teks lima digit `"42731"` ke fixture leading-zero | `400 INVALID_CODE_FORMAT`. Status dan timestamp tetap sama. |
| QA-05 | Edge case | Kirim teks `"042731"` ke fixture leading-zero | `200`, status `approved`. Uji yang sama menemukan `422` di mode legacy. |
| QA-06 | Replay | Setelah QA-01, ulangi pengiriman kode yang sama | `409 ALREADY_APPROVED`. Timestamp persetujuan asli tetap sama. |
| QA-07 | Dua tab | Buka permintaan pending di dua tab. Setujui di tab pertama, lalu kirim kode valid dari tab kedua. | API menolak persetujuan ulang dengan `409 ALREADY_APPROVED`. Tab kedua mengambil ulang status, menampilkan `Approved` dan timestamp asli, lalu menyembunyikan formulir persetujuan. |
| QA-08 | Layout | Pada viewport 390 px, buat permintaan dengan judul 80 karakter tanpa spasi. | Judul membungkus dan halaman dapat dibaca tanpa scroll horizontal. |
| QA-09 | Validasi UI | Ketik judul 81 karakter lalu tekan Create request. | Peringatan baru muncul setelah submit, seluruh teks tetap di input, tidak ada request API, dan batas 80 karakter dijelaskan. |
| QA-10 | Validasi UI | Pada permintaan pending, ketik kode 7 digit atau berisi huruf. | Tidak ada peringatan saat mengetik. Setelah submit, teks tetap utuh, peringatan format muncul, `Last attempt: Failed` terlihat, dan status dokumen tetap `Pending`. |
| QA-11 | Kontrak API | Kirim JSON rusak pada endpoint create/approve dan fixture yang tidak didukung pada endpoint create. | JSON rusak menghasilkan `400 INVALID_JSON`; fixture tidak didukung menghasilkan `400 INVALID_REQUEST`. Tidak ada permintaan yang dibuat atau disetujui. |
| QA-12 | Kontrak API | Ambil ID permintaan yang tidak ada dan akses rute API yang tidak dikenal. | Kedua permintaan menghasilkan `404 NOT_FOUND`. |
| QA-13 | Batas nilai | Buat permintaan dengan judul 1 karakter dan 80 karakter, serta judul 80 karakter yang diapit spasi. Coba judul kosong, hanya spasi, dan 81 karakter, lewat API dan UI. | Judul 1 dan 80 karakter menghasilkan `201`, dan spasi di sekitar judul tidak ikut tersimpan. Judul kosong, hanya spasi, atau 81 karakter menghasilkan `400 INVALID_REQUEST` di API, dan UI menahan pengiriman tanpa request API. |
| QA-14 | Konkurensi | Kirim dua persetujuan valid bersamaan ke permintaan yang sama, lewat API dan dua tab browser. | Tepat satu respons `200` dan satu `409 ALREADY_APPROVED`. Kedua tab menampilkan waktu persetujuan yang sama. |
| QA-15 | Batas percobaan | Kirim tiga kode salah (`999999`), lalu kode yang benar, pada permintaan yang sama. Tunggu masa kunci berakhir lalu kirim kode benar lagi. Pada permintaan terkunci lain, kirim dua kode salah setelah kunci berakhir, lalu kode yang benar. Ulangi dengan kode berformat salah, permintaan lain, dan permintaan yang sudah disetujui. | Kode salah pertama sampai ketiga `422`. Kiriman berikutnya, termasuk kode benar, `429 TOO_MANY_ATTEMPTS` dengan `Retry-After` dan status tetap `pending`. UI menampilkan pesan kunci dan `Last attempt: Failed`. Setelah kunci berakhir kode benar menghasilkan `200`, dan dua kode salah baru menghasilkan `422` tanpa mengunci permintaan lagi. Kode berformat salah tidak dihitung, permintaan lain tidak terkunci, dan permintaan yang sudah disetujui tetap `409`. |
| QA-16 | Kontrak API | Kirim `DELETE`, `PUT`, `PATCH`, atau `POST` ke `/api/requests/:id`, `GET` atau `DELETE` ke `/approve`, `GET` atau `DELETE` ke `/api/requests`, `POST` dan `HEAD` ke `/`. | Semuanya `405 METHOD_NOT_ALLOWED` dengan header `Allow` yang benar. Data permintaan tidak berubah. |
| QA-17 | Kontrak API | Kirim body JSON yang valid dengan `Content-Type` `text/plain`, form-urlencoded, `octet-stream`, `text/json`, dan `application/jsonx`, ke create dan approve. Kirim juga `Application/JSON; charset=utf-8`. | Tipe lain menghasilkan `415 UNSUPPORTED_MEDIA_TYPE` dan tidak mengubah data. Tipe JSON dengan parameter `charset` diterima. |
| QA-18 | Batas nilai | Kirim body tepat 1024 byte, 1025 byte, dan 1 MiB ke create, serta body lebih dari 1024 byte ke approve. | 1024 byte diterima (`201`). Lebih dari itu `413 PAYLOAD_TOO_LARGE` dan tidak mengubah data. Server tetap melayani request berikutnya. |

QA-01 dan QA-03 membuktikan alur utama dan pemulihan di browser. QA-02 dan
QA-04 membedakan kode yang salah dari format yang salah. QA-05 membuktikan
bahwa nol adalah bagian dari identitas kode. QA-06 memastikan pengiriman ulang
tidak menimpa data persetujuan. QA-07 memeriksa pemulihan UI setelah konflik.
QA-08 melindungi layout ketika judul memenuhi panjang maksimum. QA-09 dan
QA-10 memeriksa kapan peringatan muncul, nilai yang dipertahankan, dan pemisahan
status dokumen dari hasil percobaan persetujuan. QA-11 dan QA-12 memeriksa
respons untuk input JSON, fixture, ID, dan rute API yang tidak valid.
QA-13 menguji batas panjang judul di kedua sisi batas. QA-14 memastikan hanya satu
persetujuan yang menang ketika dua permintaan datang bersamaan. QA-15 memastikan
kode enam digit tidak bisa ditebak tanpa batas, dan bahwa kunci tidak bocor ke
permintaan lain maupun menghitung kesalahan format. QA-16 sampai QA-18 berasal dari
temuan [EXPLORATORY-001](EXPLORATORY-001.id.md) dan menjaga kontrak HTTP: metode,
tipe konten, dan ukuran body. Tes memakai masa kunci
1,5 detik (`APPROVAL_LOCK_MS`) supaya tidak menunggu 60 detik.

QA-01, QA-02, dan QA-05 juga ditulis dengan e2e dalam tiga cara, lihat
[dokumen perbandingan](E2E-COMPARISON.id.md).

Setiap ID di atas dipakai sebagai awalan nama tes Playwright, misalnya
`[QA-05]`. Pemetaan lengkap ke tes otomatis dan koleksi Postman ada di
[matriks traceability](TRACEABILITY.id.md).

`Last attempt: Failed` adalah umpan balik UI untuk pengiriman terakhir yang
ditolak. Status ini tidak mengubah status dokumen (`pending` atau `approved`)
dan tidak disimpan sebagai riwayat setelah halaman dimuat ulang.
