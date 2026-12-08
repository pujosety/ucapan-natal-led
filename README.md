# Aplikasi Ucapan Natal untuk Layar LED

Aplikasi web interaktif untuk acara Natal dengan layar LED/Videotron:

- **`/led`** — Tampilan layar besar LED (Idle **3D Swivel Loop Logo** + **QR Code** & kalimat ajakan di sampingnya, serta rotasi ucapan beragam template dengan QR Code tetap di pojok kiri bawah).
- **`/submit`** — Halaman mobile web untuk pengunjung yang memindai QR Code (upload + crop foto, nama, ucapan Natal, pilih template, *live preview*).
- **`/admin`** — Panel moderasi, pengurutan prioritas, *scheduling* waktu tayang, kustomisasi tema/branding/logo 3D/durasi, serta kontrol live layar LED.

## Menjalankan Secara Lokal

```bash
npm install
npm run build
npm start
```

Server berjalan di `http://localhost:3000`.

## Deploy ke Wasmer Edge

Konfigurasi sudah tersedia pada `wasmer.toml` dan `app.yaml`.

```bash
npm run build
wasmer login
wasmer deploy --build-remote
```

> **Catatan:** Pada Wasmer Edge, WebSocket fallback ke *HTTP polling* otomatis setiap 3 detik jika proxy edge membatasi koneksi WebSocket.
