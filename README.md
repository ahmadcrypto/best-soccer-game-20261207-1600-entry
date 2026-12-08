# Sepak Bola Kampung

[![make.fun](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)
[![make.fun rank](https://make.fun/badge/best-soccer-game-20261207-1600/ahmadcrypto/best-soccer-game-20261207-1600-entry/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)
[![make.fun reward](https://make.fun/badge/best-soccer-game-20261207-1600/ahmadcrypto/best-soccer-game-20261207-1600-entry/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)

**Sepak Bola Kampung** — 5 lawan 5 di lapangan kampung saat senja. Kampung Senja
(hijau) melawan Kampung Pagi (oranye) dalam satu pertandingan 3 menit: rebut bola,
serang gawang kanan, dan menangkan pertandingan sebelum peluit akhir berbunyi.

## Cara main

- **WASD / tombol panah** — gerakkan pemain yang dikontrol (lingkaran putih, panah di atas kepala)
- **Spasi / klik mouse** — tendang ke arah gawang lawan (arahkan dengan mouse)
- **P** — jeda · **R** — main lagi setelah full time

Pemain terdekat dengan bola otomatis jadi pemain yang kamu kontrol. Rekan setim
bergerak mendukung, lawan mengejar dan merebut bola, dan kiper menjaga gawang.

## Yang ada di game

- Lapangan kampung lengkap: garis, lingkaran tengah, kotak penalti, dua gawang berjaring
- Dua tim 5 pemain dengan nama dan warna sendiri, plus penonton di pinggir lapangan
- Papan skor dan jam pertandingan yang terus berjalan, layar gol "GOOOL!", dan layar
  full time dengan hasil menang / seri / kalah dan tombol main lagi
- Suara tendangan, gol, dan peluit (WebAudio, tanpa file audio)

## Menjalankan

```sh
node serve.ts   # lalu buka http://localhost:8080
```

Atau langsung dari berkas: buka `game/index.html` di desktop Chrome.

## Struktur

- `main.ts` — menyalin `game/` dan `screenshots/` ke `/output`, menulis `dossier.json`
- `game/index.html` — halaman game
- `game/src/config.js` — semua angka dan warna
- `game/src/random.js` — RNG berbiji (seeded) untuk pertandingan yang bisa diulang
- `game/src/world.js` — simulasi pertandingan: pemain, bola, gol, jam
- `game/src/render.js` — gambar lapangan senja, pemain, HUD, dan semua layar
- `game/src/input.js` — keyboard dan mouse
- `game/src/sound.js` — suara sintetis WebAudio
- `game/src/shots.js` — adegan screenshot (`?shot=start|play|end`)
- `game/src/main.js` — boot dan loop utama
- `vendor/makefun-game.ts` — pustaka make.fun dari kit, tanpa diubah

Lisensi: MIT.
