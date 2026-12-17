# EXPLORATORY-001 Ketahanan API dan input pada alur persetujuan

[English](EXPLORATORY-001.md) | **Bahasa Indonesia**

Catatan sesi exploratory testing. Skenario terstruktur di [rencana pengujian](TEST-PLAN.id.md)
memeriksa perilaku yang sudah diperkirakan. Sesi ini mencari hal yang belum
diperkirakan.

## Charter

> **Jelajahi** API dan UI persetujuan dokumen
> **dengan** input yang tidak lazim (metode HTTP, Content-Type, ukuran body, ID, judul
> Unicode, kode berulang) dan interaksi tidak biasa (klik ganda, tombol Enter, parameter URL rusak)
> **untuk menemukan** perilaku yang tidak ada di spesifikasi, risiko keamanan dasar,
> dan pesan yang menyesatkan.

## Detail sesi

| Item | Nilai |
| --- | --- |
| Tanggal | 17 Desember 2026 |
| Waktu | 08:30:13 sampai 08:30:48 WIB |
| Durasi aktual | Sekitar 35 detik waktu eksekusi, ditambah penyusunan catatan ini |
| Build | commit `8f9aed1`, mode fixed, database memori, port 4176 |
| Lingkungan | macOS, Node.js 24.24.0, Chromium dari Playwright 1.66.0 |
| Alat | `curl` untuk probe API, satu skrip Playwright sekali pakai untuk probe UI |
| Pendekatan | Probe berurutan, dibagi tiga kelompok: API (25 request), body besar dan 501 percobaan kode, UI (13 skenario) |

Sesi ini sengaja pendek dan seluruhnya berbasis skrip. Sesi ini bukan pengganti
eksplorasi manual yang lebih panjang (lihat bagian *Belum dicakup*).

## Temuan

Kolom *Langkah dan bukti* menggambarkan perilaku pada commit `8f9aed1`, yaitu saat sesi
berlangsung. Kolom *Status* menunjukkan perbaikan sesudahnya.

Tingkat keparahan: **Tinggi** (risiko pada tujuan utama aplikasi), **Sedang**
(perilaku API yang menyimpang dari praktik umum atau berisiko operasional),
**Rendah** (kenyamanan, pesan, atau konsistensi).

| ID | Keparahan | Temuan | Langkah dan bukti | Status |
| --- | --- | --- | --- | --- |
| EXP-01 | Tinggi | Tidak ada batas percobaan kode. Kode enam digit hanya punya satu juta kemungkinan, jadi bisa ditebak dengan brute force. | Kirim 500 kode salah berurutan ke permintaan yang sama: semuanya `422`. Lalu kirim kode benar: `200`, permintaan disetujui. | Diperbaiki: QA-15 |
| EXP-02 | Sedang | `Content-Type` tidak diperiksa. | `POST /api/requests` dengan `text/plain` dan tanpa header sama sekali: keduanya `201`. Body bentuk form (`title=D&fixture=standard`) menghasilkan `400 INVALID_JSON`, bukan `415`. | Diperbaiki: QA-17 |
| EXP-03 | Sedang | Tidak ada batas ukuran body. Server membaca seluruh body ke memori sebelum memvalidasi. | Body 50 MB berisi judul panjang: respons `400` baru muncul setelah body dibaca dan di-parse. Setelah itu memori proses server (RSS) mencapai sekitar 270 MB. | Diperbaiki: QA-18 |
| EXP-04 | Rendah | Metode HTTP yang salah menghasilkan `404 NOT_FOUND` dengan pesan "Request not found.", bukan `405` dengan header `Allow`. | `DELETE /api/requests/1`, `PUT /api/requests/1`, `GET /api/requests/1/approve`, `POST /` dan `HEAD /` semuanya `404`. | Diperbaiki: QA-16 |
| EXP-05 | Rendah | Panjang judul dihitung dalam unit UTF-16, bukan karakter yang terlihat. Pesan "80 characters" menyesatkan untuk emoji. | Judul 41 emoji ditolak (`400` di API, pesan batas 80 karakter di UI). Judul 40 emoji diterima. | Terbuka |
| EXP-06 | Rendah | UI memangkas spasi pada judul tetapi tidak pada kode. Kode yang ditempel dengan spasi ditolak. | Isi `" 123456"` atau `"123456 "`: UI menampilkan "Enter exactly six digits (0-9)." Judul `"   spaced   "` tersimpan sebagai `spaced`. | Terbuka |
| EXP-07 | Rendah | Satu sumber daya punya lebih dari satu URL. | `GET /api/requests/001` mengembalikan permintaan 1. `GET /api/requests/1/` (garis miring di akhir) menghasilkan `404`. | Terbuka |
| EXP-08 | Rendah | Kegagalan jaringan menampilkan teks mentah browser. | Putus koneksi saat Create request: UI menampilkan "Failed to fetch". | Terbuka |
| EXP-09 | Rendah | Parameter `?request=` yang tidak valid diperlakukan tidak konsisten. | `abc`, `1.5`, dan `-1` diabaikan tanpa pesan. `0` dan `999999` menampilkan "Request not found." | Terbuka |

## Yang berperilaku benar

- **XSS.** Judul `<img src=x onerror=alert(1)>` ditampilkan sebagai teks. Tidak ada
  elemen `img` yang disisipkan dan tidak ada dialog yang muncul.
- **Klik ganda.** Klik ganda pada **Approve document** hanya mengirim satu request.
  Tombol dinonaktifkan selama request berjalan.
- **Mass assignment.** Field tambahan seperti `status: "approved"` dan `approvedAt` di body
  create diabaikan. Permintaan tetap `pending`.
- **Tipe data.** Judul berupa angka, body `null`, dan body array menghasilkan
  `400 INVALID_REQUEST`. Kode `null` dan body `null` pada approve menghasilkan
  `400 INVALID_CODE_FORMAT`.
- **ID ekstrem.** ID dengan 20 digit dan `9007199254740993` menghasilkan `404`, bukan `500`.
- **Tombol Enter.** Menekan Enter mengirim form pembuatan dan form persetujuan.

## Belum dicakup

- Eksplorasi manual dengan mata manusia: kesan visual, alur yang membingungkan, teks yang ambigu.
- Aksesibilitas (pembaca layar, navigasi keyboard penuh, kontras).
- Browser selain Chromium dan perangkat nyata.
- Perilaku saat database file dipakai bersama dua proses, atau saat disk penuh.
- Pengujian performa dan beban.

## Tindak lanjut

EXP-01 sampai EXP-04 diubah menjadi skenario terstruktur supaya tidak bergantung pada
sesi ini lagi, lalu diperbaiki dan diuji ulang: EXP-01 menjadi QA-15, EXP-04 menjadi
QA-16, EXP-02 menjadi QA-17, dan EXP-03 menjadi QA-18. EXP-05 sampai EXP-09
adalah keputusan produk atau perbaikan kecil. Semuanya dicatat di sini dan sengaja tidak
diubah dalam sesi ini.
