# Spesifikasi kebutuhan

[English](REQUIREMENTS.md) | **Bahasa Indonesia**

Dokumen ini menjelaskan perilaku yang diharapkan dari lab persetujuan dokumen
dalam bentuk user story dan acceptance criteria (AC). Setiap AC dipetakan ke
skenario di [rencana pengujian](TEST-PLAN.id.md), dan skenario itu dipetakan ke tes
otomatis di [matriks traceability](TRACEABILITY.id.md). Rinciannya ada di
[kontrak API](API.id.md).

Aplikasi memakai data fiktif. Kode persetujuan adalah fixture tetap untuk
pengujian dan bukan mekanisme autentikasi.

## US-01 Membuat permintaan persetujuan

Sebagai pembuat permintaan, saya ingin membuat permintaan dengan judul dokumen
agar dokumen itu menunggu persetujuan.

| AC | Kriteria | Skenario |
| --- | --- | --- |
| AC-01.1 | Permintaan baru berstatus `pending` dan `approvedAt` bernilai `null`. | QA-01 |
| AC-01.2 | Judul harus berisi 1–80 karakter setelah spasi di awal dan akhir dihapus. Judul 1 dan 80 karakter diterima. | QA-13 |
| AC-01.3 | Judul kosong, hanya spasi, atau lebih dari 80 karakter ditolak dengan `400 INVALID_REQUEST`. | QA-13 |
| AC-01.4 | UI menahan pengiriman judul yang tidak valid tanpa memanggil API. Peringatan muncul setelah submit dan teks yang diketik tetap utuh. | QA-09, QA-13 |
| AC-01.5 | Fixture hanya boleh `standard` atau `leading-zero`. Nilai lain ditolak dan tidak membuat permintaan. | QA-11 |

## US-02 Menyetujui dengan kode enam digit

Sebagai penyetuju, saya ingin menyetujui permintaan dengan kode enam digit agar
dokumen berstatus disetujui.

| AC | Kriteria | Skenario |
| --- | --- | --- |
| AC-02.1 | Kode yang benar mengubah status menjadi `approved` dan mengisi `approvedAt` dengan waktu UTC. | QA-01 |
| AC-02.2 | Status dan waktu persetujuan tetap sama setelah `GET` atau memuat ulang halaman. | QA-01 |
| AC-02.3 | Kode dibandingkan sebagai teks. Nol di depan adalah bagian dari kode, jadi `042731` valid. | QA-05 |
| AC-02.4 | Setelah disetujui, UI menampilkan `Approved`, waktu dalam WIB, dan menyembunyikan formulir persetujuan. | QA-01, QA-07 |

## US-03 Menolak kode yang salah

Sebagai pemilik dokumen, saya ingin kode yang salah ditolak tanpa mengubah
dokumen agar dokumen tidak disetujui secara keliru.

| AC | Kriteria | Skenario |
| --- | --- | --- |
| AC-03.1 | Kode berformat valid tetapi salah menghasilkan `422 INCORRECT_CODE`. Status tetap `pending` dan `approvedAt` tetap `null`. | QA-02 |
| AC-03.2 | Kode yang bukan string enam digit ASCII (angka, lima atau tujuh digit, huruf, digit full-width, newline di akhir) menghasilkan `400 INVALID_CODE_FORMAT` dan tidak mengubah data. | QA-04, QA-10 |
| AC-03.3 | Setelah penolakan, pengguna bisa mengirim kode yang benar pada permintaan yang sama. Pesan kesalahan hilang setelah berhasil. | QA-03 |
| AC-03.4 | UI menampilkan `Last attempt: Failed` untuk pengiriman terakhir yang ditolak. Penanda ini tidak mengubah status dokumen dan tidak disimpan setelah halaman dimuat ulang. | QA-02, QA-10 |

## US-04 Persetujuan hanya terjadi sekali

Sebagai auditor, saya ingin satu permintaan hanya disetujui satu kali agar waktu
persetujuan asli tidak berubah.

| AC | Kriteria | Skenario |
| --- | --- | --- |
| AC-04.1 | Mengirim kode valid ke permintaan yang sudah disetujui menghasilkan `409 ALREADY_APPROVED`. Waktu persetujuan asli tidak berubah. | QA-06 |
| AC-04.2 | Jika dua persetujuan valid datang bersamaan, tepat satu berhasil (`200`) dan satu ditolak (`409`). | QA-14 |
| AC-04.3 | Tab yang menampilkan data basi mengambil ulang status setelah menerima `409` dan menampilkan waktu persetujuan asli. | QA-07 |

## US-05 Tampilan tetap terbaca

Sebagai pengguna di layar kecil, saya ingin judul panjang tetap terbaca agar
halaman tidak bisa digulir ke samping.

| AC | Kriteria | Skenario |
| --- | --- | --- |
| AC-05.1 | Pada lebar 390 px, judul 80 karakter tanpa spasi membungkus dan halaman tidak memiliki scroll horizontal. | QA-08 |

## US-06 Respons kesalahan API yang konsisten

Sebagai konsumen API, saya ingin setiap kesalahan memakai bentuk dan kode yang
sama agar klien bisa menanganinya secara otomatis.

| AC | Kriteria | Skenario |
| --- | --- | --- |
| AC-06.1 | Semua kesalahan memakai bentuk `{"error":{"code","message"}}`. | QA-11, QA-12 |
| AC-06.2 | Body JSON yang rusak menghasilkan `400 INVALID_JSON` dan tidak mengubah data. | QA-11 |
| AC-06.3 | ID permintaan yang tidak ada dan rute API yang tidak dikenal menghasilkan `404 NOT_FOUND`. | QA-12 |
| AC-06.4 | Metode HTTP yang tidak sesuai dengan rute menghasilkan `405 METHOD_NOT_ALLOWED` dengan header `Allow`, dan tidak mengubah data. | QA-16 |
| AC-06.5 | Body permintaan yang bukan `application/json` menghasilkan `415 UNSUPPORTED_MEDIA_TYPE`. | QA-17 |
| AC-06.6 | Body permintaan lebih dari 1024 byte menghasilkan `413 PAYLOAD_TOO_LARGE`. Body tepat 1024 byte diterima. | QA-18 |

## US-07 Membatasi tebakan kode

Sebagai pemilik dokumen, saya ingin jumlah tebakan kode dibatasi agar kode enam
digit tidak bisa ditebak dengan mencoba satu per satu.

| AC | Kriteria | Skenario |
| --- | --- | --- |
| AC-07.1 | Setelah tiga kode salah berturut-turut pada satu permintaan, permintaan itu terkunci selama 60 detik. Kode salah ketiga masih menghasilkan `422`. | QA-15 |
| AC-07.2 | Selama terkunci, setiap kiriman kode, termasuk kode yang benar, menghasilkan `429 TOO_MANY_ATTEMPTS` dengan header `Retry-After`. Status tetap `pending`, dan kiriman itu tidak memperpanjang kunci. | QA-15 |
| AC-07.3 | Setelah kunci berakhir, kode yang benar menyetujui permintaan, dan hitungan kode salah dimulai lagi dari nol. | QA-15 |
| AC-07.4 | Kode berformat salah (`400`) tidak dihitung. Kunci hanya berlaku untuk permintaan yang bersangkutan, dan permintaan yang sudah disetujui tetap menghasilkan `409`. | QA-15 |
| AC-07.5 | UI menampilkan pesan kunci beserta sisa waktu dan `Last attempt: Failed`, tanpa mengubah status dokumen. | QA-15 |

## Di luar cakupan

Autentikasi dan otorisasi, verifikasi identitas, tanda tangan elektronik,
dokumen sungguhan, dan akses banyak pengguna tidak dimodelkan. Lab ini hanya
menguji aturan bisnis persetujuan dengan kode.
