# Basement B1 3D Studio — Model Cutaway Arsitektur & Ekspor GLB

Visualisasi 3D arsitektur interaktif dan generator file **`.GLB` (Binary glTF 2.0)** untuk desain **Basement B1 (Parkiran Full Bangunan — 23,0 m × 29,1 m)** dalam kondisi kosong/tanpa kendaraan, dibangun secara presisi sesuai mockup potongan arsitektur (*3D cutaway*).

![Tampak Isometrik Cutaway Basement B1](docs/screenshots/01-cutaway-isometrik.png)

---

## Spesifikasi Arsitektur Basement B1

Seluruh proporsi, elevasi, dan tata letak ruang mengikuti ukuran teknis berikut:

| Komponen / Zona | Dimensi / Elevasi | Detail Teknis |
| :--- | :--- | :--- |
| **Lebar Bangunan (Sumbu X)** | `23,0 m` | Lebar dalam bersih `22,2 m` dengan dinding penahan beton tebal `0,40 m` |
| **Panjang Bangunan (Sumbu Z)** | `29,1 m` | Panjang dalam bersih `28,3 m` termasuk area sirkulasi belakang & inti vertikal |
| **Elevasi Lantai & Plafon** | `Y = -4,00 m` / Plafon `3,60 m` | Pelat pondasi rakit beton tebal `0,65 m` di atas lapisan tanah berlapis |
| **Ramp Kendaraan (Sisi Barat)** | `~15,0 m × 5,0 m` | Tanjakan keluar-masuk beton beralur anti-slip, apron aspal atas 2 jalur + trotoar ubin, serta portal terowongan bahaya |
| **Shaft Lift** | `2,7 m × 2,9 m` | Inti beton berongga dengan rel pemandu, pintu ganda *brushed stainless steel*, indikator lantai `B1 ▲`, panel tombol panggil, dan garis batas kuning |
| **Tangga Darurat** | `3,7 m × 6,7 m` | Tangga beton 2 *flight* (*dog-leg*) menuju elevasi tanah `+4,00 m`, *nosing* anti-slip, pegangan baja tubular, pintu tahan api + kaca intip, papan `EXIT`, dan zona larangan parkir arsir kuning |
| **Struktur & Parkir** | 4 Kolom Utama (`2×2`) · 14 Slot Parkir | Kolom beton `0,68 m × 0,68 m` dengan pelindung sudut & pita bahaya hitam-kuning, *wheel stop* karet 3D di setiap slot, marka garis & nomor parkir, 2 polisi tidur (*speed bump*), dan *zebra cross* |
| **Sistem MEP & Pencahayaan** | Jalur Dinding Barat & Utara | Ducting HVAC galvanis berflensa + kisi diffuser + *trapeze hanger*, pipa *fire sprinkler* merah + cabang + kotak hidran dinding, *cable tray* listrik, cermin cembung lalu lintas, dan lampu LED linear gantung |

---

## Tangkapan Layar Detail Setiap Sisi

### 1. Ramp Kendaraan Sisi Barat & Portal Akses Keluar
Menampilkan apron aspal bagian atas dengan marka dua panah arah, trotoar ubin samping, jalur tanjakan beton beralur anti-slip sepanjang ~15 m, dinding penahan beton ekspos (*board-formed concrete*), serta portal akses ramp dengan balok peringatan dan pilar sudut hitam-kuning.

![Detail Ramp Kendaraan Sisi Barat](docs/screenshots/02-ramp-barat.png)

### 2. Shaft Lift, Jalur MEP & Area Sirkulasi
Menampilkan inti Shaft Lift (`2,7 m × 2,9 m`) dengan pintu ganda *stainless steel*, penunjuk lantai `B1 ▲`, tombol panggil lift, batas kuning area lobi lift, *zebra cross* pejalan kaki, dua polisi tidur hitam-kuning, serta jalur ducting HVAC galvanis dan pipa *fire sprinkler* merah yang melingkari area atas lift.

![Detail Shaft Lift dan Jalur MEP](docs/screenshots/03-lift-mep.png)

### 3. Tangga Darurat & Potongan Lapisan Tanah
Menampilkan potongan terbuka ruang Tangga Darurat (`3,7 m × 6,7 m`) lengkap dengan anak tangga beton dua lantai (*lower flight*, *mid-landing*, dan *upper flight*), *railing* baja, pintu darurat tahan api dengan *panic bar* dan papan `EXIT` menyala, zona bebas parkir berarsir kuning di depan pintu, serta potongan stratifikasi lapisan tanah geologis.

![Detail Tangga Darurat dan Potongan Tanah](docs/screenshots/04-tangga-darurat.png)

---

## Fitur Aplikasi 3D & Ekspor `.GLB`

- **Ekspor Langsung ke `.GLB` (Binary glTF 2.0)**: Klik tombol **Unduh .GLB** di pojok kanan atas untuk mengekspor seluruh model 3D (`basement-b1-23x29m-full.glb` atau `basement-b1-23x29m-struktur.glb` saat lapisan tanah disembunyikan) dengan seluruh tekstur prosedural tertanam otomatis di dalam file biner.
- **Inspeksi 360° & 7 Preset Sudut Kamera**: Orbit, pan, dan zoom bebas atau berpindah cepat antar sudut *Mockup*, *Ramp*, *Lift & MEP*, *Tangga*, *Interior*, *Belakang*, dan *Denah (Tampak Atas)*.
- **Kontrol Lapisan (*Layer Toggles*)**: Nyalakan atau matikan lapisan **Tanah**, **MEP**, **Lampu**, dan **Anotasi Dimensi 3D** untuk memeriksa struktur luar dinding penahan beton maupun detail utilitas.
- **Mode Pencahayaan Studio & Interior**: Beralih antara pencahayaan studio terang (seperti mockup) atau mode interior redup untuk melihat efek lampu basement.
- **Perbandingan Referensi Mockup**: Panel pratinjau opsional untuk membandingkan model 3D secara langsung dengan gambar mockup asli.
- **Mode Zen (`H`)**: Tekan tombol `Sembunyikan Kontrol` atau tombol `H` di keyboard untuk menyembunyikan panel bawah agar tampilan 3D penuh tanpa halangan.

---

## Menjalankan Proyek Secara Lokal

```bash
# 1. Instal dependensi
npm install

# 2. Jalankan server pengembangan (port 3000)
npm run dev

# 3. Jalankan pengujian unit spesifikasi arsitektur
npx tsx --test src/scene/basementSpecs.test.ts

# 4. Build produksi
npm run build
```

---

## Struktur Proyek

```text
├── docs/
│   └── screenshots/               # Tangkapan layar dokumentasi model 3D
├── public/assets/aistudio/        # Gambar referensi mockup asli
├── src/
│   ├── components/
│   │   ├── BasementViewport.tsx   # Renderer Three.js, pencahayaan PBR, orbit & anotasi 3D
│   │   ├── ControlDock.tsx        # Panel kontrol bawah yang dapat dilipat
│   │   └── ReferenceModal.tsx     # Panel perbandingan gambar mockup referensi
│   ├── scene/
│   │   ├── basementSpecs.ts       # Dimensi arsitektur, kurva ramp, tangga & preset kamera
│   │   ├── basementSpecs.test.ts  # Unit test validasi ukuran & bebas tabrakan
│   │   ├── buildBasementModel.ts  # Generator geometri 3D komposit per lapisan
│   │   ├── exportGlb.ts           # Eksportir biner GLTFExporter (.glb)
│   │   └── textures.ts            # Generator tekstur PBR prosedural (tanah, beton, marka)
│   └── App.tsx                    # Antarmuka utama studio 3D & ekspor GLB
└── README.md
```
