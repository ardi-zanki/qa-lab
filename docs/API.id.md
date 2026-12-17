# Kontrak API Persetujuan

[English](API.md) | **Bahasa Indonesia**

Aplikasi berjalan di localhost dan menggunakan data fiktif. Kode persetujuan
merupakan fixture tetap untuk pengujian. Lab ini memodelkan aturan bisnis; aplikasi
tidak menyediakan verifikasi identitas atau autentikasi produksi.

Metode yang diizinkan: `POST /api/requests`, `GET /api/requests/:id`, dan
`POST /api/requests/:id/approve`. Aset halaman hanya menerima `GET`. Body
permintaan `POST` harus berupa JSON dengan `Content-Type: application/json` dan
berukuran paling banyak 1024 byte. Pemeriksaan `Content-Type` dan ukuran
dilakukan sebelum JSON dibaca.

Semua respons API menggunakan JSON. Bentuk respons kesalahan:
`{"error":{"code":"ERROR_CODE","message":"Pesan yang mudah dipahami."}}`.

| Permintaan | Input | Respons berhasil |
| --- | --- | --- |
| `POST /api/requests` | `{"title":"Sample document","fixture":"standard"}`. Judul wajib berisi 1–80 karakter setelah spasi di awal/akhir dihapus. Fixture harus `standard` atau `leading-zero`. | `201` dengan permintaan berstatus `pending` |
| `GET /api/requests/:id` | ID dari respons pembuatan | `200` dengan status terkini dan waktu persetujuan |
| `POST /api/requests/:id/approve` | `{"code":"123456"}`. Kode harus berupa string enam digit ASCII. | `200` dengan status `approved` dan waktu persetujuan UTC |

Fixture standard menggunakan `123456`; fixture leading-zero menggunakan `042731`.
Bandingkan kode sebagai teks. Nol di depan adalah digit yang valid dan menjadi
bagian dari kode.

Respons permintaan berisi `id` (integer), `title`, `fixture`, `status`
(`pending` atau `approved`), dan `approvedAt` (waktu ISO UTC atau `null`).

| Status | Kode kesalahan | Kondisi |
| --- | --- | --- |
| 400 | `INVALID_JSON` | Body permintaan bukan JSON yang valid |
| 400 | `INVALID_REQUEST` | Judul atau fixture tidak valid |
| 400 | `INVALID_CODE_FORMAT` | Kode tidak ada, bertipe angka, atau tidak memenuhi aturan enam digit |
| 404 | `NOT_FOUND` | Permintaan atau rute tidak ditemukan |
| 405 | `METHOD_NOT_ALLOWED` | Metode HTTP tidak sesuai dengan rute. Header `Allow` berisi metode yang diizinkan. |
| 409 | `ALREADY_APPROVED` | Kode dengan format valid dikirim untuk permintaan yang sudah disetujui |
| 413 | `PAYLOAD_TOO_LARGE` | Body permintaan lebih dari 1024 byte |
| 415 | `UNSUPPORTED_MEDIA_TYPE` | `Content-Type` bukan `application/json` (parameter seperti `charset` diperbolehkan) |
| 422 | `INCORRECT_CODE` | Kode berformat valid tidak cocok dengan permintaan yang masih pending |
| 429 | `TOO_MANY_ATTEMPTS` | Permintaan terkunci setelah tiga kode salah berturut-turut. Respons membawa header `Retry-After` (detik). |

Batas percobaan: setiap kode berformat valid yang salah (`422`) dihitung untuk
permintaan itu. Pada kode salah ketiga, permintaan terkunci selama 60 detik
(`APPROVAL_LOCK_MS`, dalam milidetik, mengubah durasi ini). Selama terkunci,
semua kiriman kode, termasuk kode yang benar, menghasilkan `429` dan tidak
menambah hitungan maupun memperpanjang kunci. Setelah kunci berakhir, hitungan
dimulai dari nol. Kode berformat salah (`400`) tidak dihitung. Kunci berlaku per
permintaan, dan permintaan yang sudah disetujui tetap menghasilkan `409`.

Persetujuan yang ditolak tidak mengubah status maupun waktu. Pengiriman ulang
tidak mengubah waktu persetujuan asli. Proses persetujuan memperbarui kedua field
dalam satu pernyataan SQLite.
