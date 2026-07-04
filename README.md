# Music Player Widget

Widget music player desktop bergaya iPod Nano untuk Windows — layar transparan yang mengambang langsung di desktop, dengan click wheel untuk kontrol play/pause/next/prev.

## Fitur

- Putar file audio lokal (mp3, wav, flac, m4a, ogg) beserta cover art dari tag ID3.
- Putar link YouTube (video tunggal atau playlist) — audio-only, thumbnail video dipakai sebagai cover art.
- Putar link Spotify (track atau playlist) tanpa perlu akun Premium atau login: link Spotify hanya dipakai untuk mengambil metadata (judul, artis, cover art) lewat Spotify Web API, lalu audio-nya dicari & di-stream dari YouTube — mirip cara kerja bot musik Discord.
- Widget transparan, frameless, always-on-top, bisa di-drag, dan bisa di-minimize ke taskbar.
- Control Panel terpisah untuk paste link, browse file lokal, kelola antrian lagu, dan setting kredensial Spotify.

## Prasyarat

- Windows 10/11
- [Node.js](https://nodejs.org/) (versi LTS terbaru)
- Koneksi internet saat pertama kali dijalankan (untuk auto-download binary `yt-dlp.exe`)

## Menjalankan (mode development)

```
npm install
npm start
```

Ini akan membuka dua window: widget (layar kecil transparan) dan Control Panel.

## Build installer

```
npm run dist
```

Installer NSIS (`.exe`) akan dihasilkan di folder `dist/`.

## Setup Spotify (opsional)

Fitur link Spotify butuh Client ID & Client Secret gratis dari akun Spotify kamu sendiri (tidak perlu Premium):

1. Buka [developer.spotify.com/dashboard](https://developer.spotify.com/dashboard), login, klik **Create app**.
2. Isi **App name** dan **App description** bebas. Untuk **Redirect URI**, isi `http://127.0.0.1:8888/callback` (wajib diisi Spotify tapi tidak pernah dipakai aplikasi ini). Centang **Web API** di bagian API yang dipakai.
3. Setelah dibuat, buka **Settings** app tersebut untuk melihat **Client ID**, dan klik **View client secret** untuk **Client Secret**.
4. Buka Control Panel widget → bagian **Spotify settings** → masukkan Client ID & Client Secret → **Save settings**.

Catatan: link playlist Spotify yang bersifat *private* atau playlist algoritmik bawaan Spotify (Discover Weekly, Daily Mix, Release Radar, dll) tidak bisa diakses lewat API pihak ketiga — pastikan playlist berstatus *public*, atau gunakan link track satuan / link YouTube sebagai alternatif.

## Catatan

- Saat ini hanya dikonfigurasi untuk Windows (fitur window transparan & build installer NSIS).
- Tidak ada lisensi open-source pada proyek ini — seluruh hak cipta dipegang penulis.
