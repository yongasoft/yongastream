<p align="center">
  <a href="README.md"><img src="logo/dugme-en.svg" alt="English" height="28"></a>
  <a href="README.tr.md"><img src="logo/dugme-tr.svg" alt="Türkçe" height="28"></a>
  <a href="README.de.md"><img src="logo/dugme-de.svg" alt="Deutsch" height="28"></a>
  <a href="README.es.md"><img src="logo/dugme-es.svg" alt="Español" height="28"></a>
  <a href="README.fr.md"><img src="logo/dugme-fr.svg" alt="Français" height="28"></a>
  <a href="README.pt-br.md"><img src="logo/dugme-pt-br.svg" alt="Português" height="28"></a>
  <a href="README.ru.md"><img src="logo/dugme-ru.svg" alt="Русский" height="28"></a>
  <a href="README.id.md"><img src="logo/dugme-id-secili.svg" alt="Indonesia" height="28"></a>
  <a href="README.ja.md"><img src="logo/dugme-ja.svg" alt="日本語" height="28"></a>
</p>

<p align="center">
  <img src="logo/yonga-logo.svg" alt="yongastream" width="120">
</p>

# yongastream

**Mengubah ponsel atau tablet Anda menjadi remote kontrol untuk PC.** Tekan satu tombol di ponsel: makro berjalan di komputer Anda, program terbuka, volume berubah. Kalau Anda live streaming, hubungkan juga OBS Studio: adegan berganti, mikrofon dimatikan, layar jeda terbuka, kamera tampil layar penuh. Streamer dengan satu monitor bisa menjalankan semuanya dari ponsel tanpa meninggalkan game.

**OBS tidak wajib.** Tombol, makro, audio, dan kontrol jendela berfungsi tanpanya; menghubungkan OBS menambahkan fitur siaran.

<p align="center">
  <a href="https://github.com/yongasoft/yongastream/releases/latest"><img src="logo/indir-id.svg" alt="Unduh untuk Windows" height="64"></a>
</p>

<p align="center">
  <img src="logo/ekran/id-phone.png" alt="Panel tombol di ponsel" width="190">
  <img src="logo/ekran/id-pc.png" alt="Panel-panel di PC" width="640">
</p>

- **Tanpa akun yongastream, tanpa cloud.** Data Anda tetap ada di komputer Anda sendiri, dan ponsel terhubung lewat Wi-Fi rumah Anda. Internet dipakai untuk fitur yang Anda aktifkan: akun Twitch, Multistream, tautan; sehari sekali program juga memeriksa versi baru, dan ini bisa Anda matikan ([semua koneksi](PRIVACY.md) (English)).
- **Tidak perlu memasang apa pun di ponsel.** Program terbuka di browser ponsel; Anda bisa menambahkannya ke layar utama.
- **Tanpa emulasi tombol:** perintah OBS lewat fitur WebSocket milik OBS sendiri, jadi tetap berfungsi saat game ada di depan.
- **Siapa pun bisa membaca kodenya.** Anda (atau orang yang Anda percaya) bisa memeriksa apa yang dilakukannya. Lisensi ada di bawah.

> **Status: beta terbuka pertama.** Program ini baru sedikit diuji dengan setup OBS, ponsel, dan akun yang sebenarnya. Cobalah sekali sebelum siaran penting. **Kami menunggu masukan Anda:** [Issues](../../issues) atau contact@yongasoft.com. Untuk sekarang **hanya Windows**.

| Bahasa | Terjemahan |
|---|---|
| **Turki** | Bahasa asli |
| Lainnya | Terjemahan AI |

---

## Apa yang bisa dilakukan

- **Panel tombol:** ganti adegan, bisukan/aktifkan suara, tampilkan/sembunyikan sumber, aktifkan filter, pilih transisi, mulai/hentikan siaran, rekaman, replay, kamera virtual, mode studio, tangkapan layar. Tombol penting bisa dibuat "tahan untuk menekan" atau diberi hitung mundur.
- **Mode jeda dan kamera layar penuh:** satu tombol untuk adegan jeda dengan mikrofon dibisukan; kamera tampil layar penuh dengan transisi memudar yang halus.
- **Layar siaran:** layar segera mulai, jeda, dan jeda singkat (hitung mundur, bunyi bel), banner media sosial. Ditambahkan ke OBS dengan satu klik dan diperbarui langsung. Semuanya hadir dengan desain siap pakai; Anda bisa menggantinya dengan gambar Anda sendiri.
- **Akun Twitch (opsional; akun YouTube segera hadir):** chat di ponsel dan komputer; follow, subscribe, bits, dan raid; jumlah penonton; pratinjau siaran Anda sendiri. Program hanya membaca, tidak pernah menulis di chat Anda. Diuji dengan akun sungguhan (13.12.2026), tetapi sejauh ini baru sedikit.
- **Alert di siaran:** layar singkat dengan gambar, nama, dan suara saat seseorang follow, subscribe, memberi hadiah subscribe, mengirim bits, atau raid. Alamat internet dalam pesan penonton disaring; Anda bisa menambahkan kata yang ingin disembunyikan.
- **Perintah chat (eksperimental):** penonton mengetik `!nama` dan makro pilihan Anda berjalan; Anda menentukan siapa yang boleh memakainya dan seberapa sering. Sejauh ini baru sedikit diuji di siaran sungguhan; kalau Anda mencobanya, beri tahu kami.
- **Multistream (eksperimental):** mengirim satu siaran dari OBS ke beberapa platform tanpa mengenkode ulang. Setiap platform punya aturan sendiri tentang siaran di tempat lain pada waktu yang sama; periksa dulu sebelum Anda mengaktifkannya.
- **Banner info, bilah progres, penghitung, dan daftar** di siaran, dikendalikan dari ponsel.
- **Foto dan klip:** satu tombol mengambil foto atau klip dari momen siaran.
- **Penanda edit:** saat merekam, taruh penanda seperti "potong di sini" atau "perbaiki suara"; penanda disimpan di samping rekaman sebagai file yang juga bisa dibuka program editing Anda (Premiere dan Final Cut).
- **Efek suara:** putar suara seperti tepuk tangan, bel, atau klakson dengan satu tombol.
- **Makro (Windows):** pintasan keyboard, makro multi-langkah, tombol media, buka program/file/folder/situs, teks siap pakai; volume dan mikrofon PC, ganti output audio, volume per program; roda dan slider; tombol yang berubah sendiri sesuai program yang ada di depan.
- **Touchpad, keyboard, dan jendela:** pakai ponsel sebagai touchpad atau keyboard, lihat program yang terbuka dan bawa ke depan.
- **Otomatisasi:** daftar langkah yang berjalan berurutan, dari sebuah tombol atau sendiri saat sesuatu terjadi.
- **OBS dari ponsel:** isi adegan, menambah sumber dan mengubah pengaturannya, volume, perangkat audio, filter (tahan tombol selama 1 detik). Adegan baru dari tata letak siap pakai; mixer audio untuk OBS dan Voicemeeter.
- **Indikator:** kesehatan siaran (bitrate, frame yang hilang), PC (CPU, FPS, disk), jam, timer jeda.
- **Beberapa perangkat:** ponsel, tablet, dan PC terhubung sekaligus dan semuanya menampilkan status yang sama. Setiap perangkat bisa punya tata letak dan halaman sendiri, serta peran (hanya memicu, halaman terkunci, …).
- **Panel (di PC):** seret, ubah ukuran, beri warna dan ikon pada tombol di dalam bingkai yang ukurannya persis sama dengan tiap perangkat.

## Apa fungsi tiap halaman

Menu kiri program punya **5 judul dan 22 halaman**. Ikonnya sama dengan yang ada di program.

| Judul | Halaman di bawahnya |
|---|---|
| <img src="logo/menu/canli.svg" alt="" width="28"> **Siaran** | 1. OBS · 2. Mixer · 3. Chat · 4. Layar · 5. Indikator · 6. Platform · 7. Perintah chat |
| <img src="logo/menu/birlestir.svg" alt="" width="28"> **Fungsi** | 1. Makro · 2. Program · 3. Efek suara · 4. Otomatisasi |
| <img src="logo/menu/kartlar.svg" alt="" width="28"> **Pustaka** | 1. Tombol saya sendiri · 2. Kategori · 3. Templat tombol · 4. Tombol siap pakai |
| <img src="logo/menu/tablet.svg" alt="" width="28"> **Panel** | 1. Panel · 2. Halaman menurut program · 3. Perangkat |
| <img src="logo/menu/ayar.svg" alt="" width="28"> **Pengaturan** | 1. Umum · 2. Koneksi · 3. Panduan · 4. Debug |

### <img src="logo/menu/canli.svg" alt="" width="24"> Siaran

Di sinilah Anda menjalankan siaran langsung Anda.

| | Halaman | Yang Anda lakukan di sini |
|---|---|---|
| <img src="logo/menu/katman.svg" alt="" width="28"> | **1. OBS** | Ganti adegan; tambah, sembunyikan, dan atur ulang urutan sumber. Buat adegan baru dari tata letak siap pakai. |
| <img src="logo/menu/mikser.svg" alt="" width="28"> | **2. Mixer** | Lihat audio di OBS secara langsung, kecilkan atau bisukan. Kalau Voicemeeter terpasang, Anda juga mengendalikannya di sini. |
| <img src="logo/menu/sohbet.svg" alt="" width="28"> | **3. Chat** | Baca chat siaran Anda. Tampil selama akun Twitch Anda terhubung. |
| <img src="logo/menu/ekran.svg" alt="" width="28"> | **4. Layar** | Siapkan layar segera mulai, jeda, dan jeda singkat, banner sosial, dan teks berjalan, lalu kirim ke OBS. |
| <img src="logo/menu/seviye.svg" alt="" width="28"> | **5. Indikator** | Atur penghitung, daftar, banner info, dan bilah progres yang tampil di siaran. |
| <img src="logo/menu/site.svg" alt="" width="28"> | **6. Platform** | Hubungkan akun Twitch Anda, atur alert follow dan subscribe, aktifkan Multistream. |
| <img src="logo/menu/fotograf.svg" alt="" width="28"> | **7. Perintah chat** (eksperimental) | Pilih apa yang terjadi saat penonton mengetik perintah seperti `!foto`. |

### <img src="logo/menu/birlestir.svg" alt="" width="24"> Fungsi

Di sinilah Anda menyiapkan apa yang akan dilakukan tombol-tombol Anda.

| | Halaman | Yang Anda lakukan di sini |
|---|---|---|
| <img src="logo/menu/birlestir.svg" alt="" width="28"> | **1. Makro** | Susun sebuah aksi dari langkah-langkah: tombol keyboard, membuka program, suara, teks. Roda dan slider juga ada di sini. |
| <img src="logo/menu/program.svg" alt="" width="28"> | **2. Program** | Tambahkan program, ubah pintasannya menjadi tombol, atur roda khusus untuknya. |
| <img src="logo/menu/nota.svg" alt="" width="28"> | **3. Efek suara** | Putar suara seperti tepuk tangan, bel, atau klakson dengan satu tombol. |
| <img src="logo/menu/degnek.svg" alt="" width="28"> | **4. Otomatisasi** | Susun beberapa aksi berurutan; aksi itu berjalan dari sebuah tombol atau sendiri saat sesuatu terjadi. |

### <img src="logo/menu/kartlar.svg" alt="" width="24"> Pustaka

Di sinilah Anda menyimpan tombol-tombol Anda.

| | Halaman | Yang Anda lakukan di sini |
|---|---|---|
| <img src="logo/menu/yildiz.svg" alt="" width="28"> | **1. Tombol saya sendiri** | Simpan tombol yang Anda buat dan pakai lagi di panel lain. |
| <img src="logo/menu/klasor.svg" alt="" width="28"> | **2. Kategori** | Kelompokkan tombol-tombol Anda ke dalam grup. |
| <img src="logo/menu/kopyala.svg" alt="" width="28"> | **3. Templat tombol** | Simpan tampilan tombol yang Anda suka. |
| <img src="logo/menu/katman.svg" alt="" width="28"> | **4. Tombol siap pakai** | Ubah semua yang ada di OBS menjadi tombol dengan satu tekanan. |

### <img src="logo/menu/tablet.svg" alt="" width="24"> Panel

Di sinilah Anda menentukan apa yang ditampilkan ponsel Anda.

| | Halaman | Yang Anda lakukan di sini |
|---|---|---|
| <img src="logo/menu/tablet.svg" alt="" width="28"> | **1. Panel** | Seret tombol ke dalam bingkai seukuran ponsel Anda, susun, lalu kirim ke ponsel. |
| <img src="logo/menu/gecis.svg" alt="" width="28"> | **2. Halaman menurut program** | Ganti halaman di ponsel sesuai program yang ada di depan di PC. |
| <img src="logo/menu/telefon.svg" alt="" width="28"> | **3. Perangkat** | Hubungkan ponsel dengan kode QR, pilih izinnya dan apa yang ditampilkan. |

### <img src="logo/menu/ayar.svg" alt="" width="24"> Pengaturan

Pengaturan program itu sendiri.

| | Halaman | Yang Anda lakukan di sini |
|---|---|---|
| <img src="logo/menu/ayar.svg" alt="" width="28"> | **1. Umum** | Koneksi OBS, tampilan, bahasa, cadangan, reset, Bot uji, dan Laporkan masalah. |
| <img src="logo/menu/program.svg" alt="" width="28"> | **2. Koneksi** | Tempat untuk layanan selain akun platform; kosong di versi ini. |
| <img src="logo/menu/rehber.svg" alt="" width="28"> | **3. Panduan** | Temukan penjelasan dan demonstrasi langkah demi langkah untuk setiap fitur. |
| <img src="logo/menu/bocek.svg" alt="" width="28"> | **4. Debug** | Lihat perintah terbaru, error, dan performa siaran. |

<img src="logo/menu/zil.svg" alt="" width="24"> **Lonceng** di bagian bawah menu menampilkan notifikasi dan kabar versi baru.

### Yang tidak dilakukannya

- Program tidak menulis di chat Anda atau memposting apa pun dari akun Anda; program hanya membaca.
- Program tidak menyuruh Anda memasang aplikasi di ponsel atau mendaftar ke apa pun.
- Program tidak mengirim data Anda kepada kami.
- Program tidak memperbarui dirinya sendiri; program memberi tahu tentang versi baru dan Anda yang memasangnya.
- Untuk saat ini chat dan alert **hanya berfungsi dengan Twitch**. Akun YouTube segera hadir; Kick sudah direncanakan, tetapi belum tersedia.
- Program tidak dimaksudkan untuk dipakai lewat internet, dari luar jaringan rumah Anda.

## Cara memakainya di ponsel

Di ponsel, seluruh layar dipakai untuk tombol-tombol Anda; tidak ada menu yang memakan tempat. Anda menuju ke mana pun dari **bilah tipis di bagian paling bawah**.

### 1. Bilah tipis di bagian bawah

<table><tr><td width="400"><img src="logo/ekran/id-tel-cubuk.png" alt="Bilah di bagian bawah layar, diperbesar" width="380"></td><td>

Bilah ini punya tiga bagian:

- **(1) Kiri:** ketuk untuk pergi ke **panel sebelumnya**.
- **(2) Tengah:** ketuk untuk membuka **Pusat panel**.
- **(3) Kanan:** ketuk untuk pergi ke **panel berikutnya**.

Warna bagian kiri dan kanan adalah warna panel yang akan Anda tuju. Garis kecil di tengah menunjukkan OBS: hijau berarti terhubung, merah berarti tidak terhubung.

Anda juga bisa berpindah panel tanpa menyentuh bilah, dengan menggeser layar ke kiri atau kanan.

</td></tr></table>

### 2. Pusat panel

Ini adalah menu utama program di ponsel. **Untuk membukanya, ketuk bagian tengah bilah satu kali.**

<table><tr><td width="290"><img src="logo/ekran/id-tel-merkez.png" alt="Pusat panel" width="270"></td><td>

- **(1) Panel:** semua halaman tombol Anda ada di sini. Ketuk salah satu untuk membukanya. Tahan dan seret untuk mengubah urutannya.
- **(2) Panel terakhir:** menampilkan panel Anda sebagai gambar kecil (lihat 4).
- **(3) Bagian:**
  - **Makro:** tombol-tombol makro Anda
  - **Layar:** layar mulai dan jeda yang Anda tampilkan di siaran
  - **OBS:** adegan-adegan Anda dan isinya
  - **Mixer:** tingkat volume
  - **Pengaturan:** pengaturan program dan ponsel ini
  - **Chat:** tampil di sini kalau akun siaran Anda terhubung
- **(4) Muat ulang:** memuat halaman lagi kalau ada yang macet di layar.

**Untuk menutupnya,** tarik ke bawah, ketuk area kosong, atau tekan tombol kembali di ponsel. Tombol kembali juga membawa Anda dari sebuah bagian kembali ke tombol-tombol Anda.

</td></tr></table>

### 3. Kalau panel Anda banyak: tahan dan geser

<table><tr><td width="290"><img src="logo/ekran/id-tel-cubuk-tut.png" alt="Menahan bagian tengah bilah dan menggeser" width="270"></td><td>

1. **Tahan bagian tengah** bilah. Warna panel-panel Anda berbaris di bilah **(2)**.
2. Tanpa mengangkat jari Anda, **geser ke kiri atau kanan**. Gambar kecil dan nama panel yang dipilih muncul di atas jari Anda **(1)**.
3. **Lepaskan** di panel yang Anda mau; panel itu terbuka.

</td></tr></table>

### 4. Panel terakhir

<table><tr><td width="290"><img src="logo/ekran/id-tel-son-paneller.png" alt="Panel terakhir" width="270"></td><td>

Cara kerjanya seperti layar "aplikasi terbaru" di ponsel Anda. Pusat panel → **Panel terakhir**.

- **Ketuk** sebuah kartu **(1):** Anda pindah ke panel itu.
- **Sentak** kartu **ke atas:** panel disembunyikan di ponsel ini. Panel tidak dihapus; kembalikan dengan **Urungkan** di bagian bawah atau dari Pusat panel.

</td></tr></table>

### 5. Tombol: ketuk atau tahan

<table><tr><td width="290"><img src="logo/ekran/id-tel-dugme.png" alt="Tombol dengan gir kecil di sudutnya" width="270"></td><td width="290"><img src="logo/ekran/id-tel-dugme-ayar.png" alt="Pengaturan yang terbuka saat Anda menahan tombol mikrofon" width="270"></td></tr></table>

- **Ketuk:** tombol menjalankan tugasnya. Ketuk mikrofon dan suaranya dibisukan; ketuk lagi dan menyala kembali.
- **Tahan tombol yang punya gir kecil di sudutnya (1) selama 1 detik:** pengaturannya terbuka (gambar di kanan). Ubah volumenya lalu tekan **Konfirmasi dan kirim**.
- **Tombol bertanda "TAHAN"** dilindungi dari tekanan tidak sengaja; Anda harus menahannya agar berfungsi.

Apa yang ditampilkan ponsel bergantung pada izin yang Anda berikan kepada perangkat itu di PC. Semuanya sama di tablet, hanya layarnya lebih lebar.

## Persyaratan

- Windows 10 atau 11
- PC dan ponsel di **Wi-Fi rumah yang sama**; di Windows, profil jaringannya harus "Pribadi" ("Private").
- Opsional, untuk fitur siaran: OBS Studio 30 atau lebih baru (fitur WebSocket sudah bawaan)
- **Program ini juga berfungsi tanpa internet.** Tombol, makro, audio, dan kontrol OBS berjalan melalui Wi-Fi rumah Anda. **Untuk apa internet diperlukan?** Untuk terhubung ke platform streaming (siaran, chat, alert), untuk tombol yang membuka situs web, dan untuk kabar versi baru. Untuk saat ini chat dan alert hanya tersedia untuk Twitch; YouTube segera hadir, Kick sudah direncanakan.

Panel terbuka di browser perangkat lain pada jaringan yang sama. Agar tombol berfungsi, sertifikat dipasang sekali di perangkat:

| Perangkat | Sertifikat | Tambahkan ke layar utama | Diuji |
|---|---|---|---|
| Ponsel / tablet Android | Pasang sekali | Ya | Ya |
| iPhone / iPad | Pasang sekali | Ya | Belum; kalau Anda mencobanya, beri tahu kami |
| Mac atau komputer lain | Pasang sekali | Tidak perlu | Belum; kalau Anda mencobanya, beri tahu kami |

## Instalasi

1. **Unduh hanya dari halaman ini.** Ambil `yongastream-kurulum-x.y.z.exe` terbaru dari [halaman rilis terbaru](https://github.com/yongasoft/yongastream/releases/latest) lalu jalankan.
2. **Windows mungkin menampilkan "Windows protected your PC / Unknown publisher".** Program ini belum ditandatangani kode (penandatanganan adalah proses berbayar tersendiri). Pilih **More info → Run anyway**.
   - Kalau Anda tidak percaya, Anda bisa membaca kodenya dan membangunnya sendiri (lihat "Pengembangan"). Halaman rilis menampilkan checksum file (SHA-256) dan commit tempat file itu dibangun.
3. Halaman pertama installer menjelaskan apa yang dilakukan dan tidak dilakukan program ini. Tolong dibaca.

## Penggunaan pertama

1. **Hubungkan ponsel:** pindai kode QR di Panel → Perangkat dengan kamera ponsel. Lalu **pasang sertifikat keamanan di ponsel satu kali** (langkahnya ada di layar). Setelah itu panel bisa dipakai di browser atau dari layar utama. **Tanpa sertifikat, panel hanya menampilkan status dan tombol tidak berfungsi;** alasannya ada di bawah, di bagian tentang apa yang melindungi Anda. Jika sebelumnya Anda memilih lanjut tanpa enkripsi: pasang sertifikatnya, cabut akses ponsel di Panel → Perangkat, lalu pasangkan lagi.
2. **Kalau Anda memakai OBS, hubungkan (opsional):** tutup OBS lalu tekan *Hubungkan OBS* saat pertama kali memulai atau di Pengaturan → Umum. Program menulis ke file pengaturan WebSocket OBS: program mengaktifkan WebSocket dan, kalau belum ada kata sandi, membuat kata sandi acak (kata sandi yang sudah ada dibiarkan); lalu program membuka OBS dan terhubung. Untuk melakukannya sendiri: OBS → Tools → WebSocket Server Settings → *Enable WebSocket server*. Anda tidak perlu menyalin kata sandinya: yongastream membacanya dari pengaturan OBS sendiri.
3. **Buat tombol OBS:** di Pustaka → Tombol siap pakai, *Ambil dari OBS* mengubah semua yang ada di OBS menjadi tombol siap pakai.

4. **Kalau Anda mau chat dan alert, hubungkan akun Anda (opsional):** Siaran → Platform → *Hubungkan akun*. Anda masuk di halaman milik platform itu sendiri; kata sandi Anda tidak pernah sampai ke program. **Akun YouTube belum bisa dihubungkan di versi ini; segera hadir** (barisnya bertuliskan *Segera hadir*). Anda tetap bisa mengirim siaran Anda ke YouTube dengan Multistream.

### Memakai komputer lain sebagai panel

Laptop yang tidak terpakai juga bisa dijadikan panel; tidak ada yang dipasang di sana, cukup browser. Untuk saat ini langkahnya sedikit lebih banyak daripada ponsel; kami berencana mempermudahnya nanti. Ini belum diuji di komputer kedua yang sebenarnya; kalau Anda mencobanya, tulis kepada kami.

1. Kedua komputer harus berada di jaringan rumah yang sama. Cari alamat IP **komputer tempat yongastream dipasang**. Salah satu cara ini sudah cukup:
   - **Dengan ponsel (paling mudah):** pindai kode QR di Panel → Perangkat dengan ponsel. Lihat alamat di bagian atas halaman yang terbuka: angka bertitik sebelum titik dua (`:`) adalah alamat IP. Tidak ada lagi yang perlu dilakukan di ponsel.
   - **Di pengaturan Windows:** Settings → Network & internet → Wi-Fi (atau Ethernet jika memakai kabel) → properti koneksi Anda → *IPv4 address*.
   - **Dengan perintah:** ketik `cmd` di menu Start, tekan Enter, lalu ketik `ipconfig` di jendela yang terbuka. Lihat baris *IPv4 Address*.

   Di jaringan rumah, alamatnya biasanya diawali `192.168.`. Jika muncul lebih dari satu, pakai yang ada di bawah Wi-Fi atau Ethernet, bukan milik VPN. Alamat bisa berubah seiring waktu; jika tidak bisa terhubung lagi, periksa kembali.

2. Di browser komputer lain, ketik alamat ini dengan alamat IP Anda sendiri: `http://ALAMAT-IP:8787/kurulum.html`
3. Pasang sertifikat satu kali dengan mengikuti langkah di halaman yang terbuka (langkah untuk Windows dan Mac ditulis terpisah). Tanpa sertifikat, tombol tidak berfungsi.
4. Saat panel terbuka, ketik kode 8 huruf yang tertulis di Panel → Perangkat pada komputer tempat yongastream dipasang, lalu izinkan koneksinya di sana.
5. **Anda sudah terhubung.** Panel bekerja seperti di ponsel: Anda mengeklik tombol dan tugasnya dikerjakan di komputer tempat yongastream dipasang. Di komputer itu Anda memilih tombol mana yang tampil, di Panel → Panel. Simpan halaman ini sebagai bookmark di browser; lain kali cukup buka bookmark itu, tanpa mengulang langkah-langkah ini.

Bantuan lain sudah ada di dalam program: **Pengaturan → Panduan**.

<p align="center">
  <img src="logo/ekran/id-guide.png" alt="Panduan" width="640">
</p>

## Keamanan dan transparansi

Program ini membangun jembatan antara ponsel dan komputer Anda. Sebelum mempercayai program seperti itu, Anda berhak tahu apa yang dilakukannya. Di bawah ini kami tuliskan apa adanya: apa yang kami lakukan, apa yang tidak kami lakukan, dan apa yang tidak kami ketahui.

### Bagaimana program ini ditulis

Saya bukan pengembang perangkat lunak. Ide, desain, dan cara kerja program ini berasal dari saya; seluruh kodenya ditulis oleh Claude Code, sebuah alat AI. Tugas saya adalah memutuskan apa yang dibuat, meneliti standar keamanan dan meminta agar standar itu diterapkan, serta menguji hasilnya.

Cerita lengkapnya, dengan nada yang sedikit lebih santai: [Bagaimana program ini lahir](WHY.id.md).

Yang dilakukan untuk keamanan: saat Anda membuka aplikasi dari pintasan di layar utama, koneksi antara ponsel dan komputer Anda terenkripsi, perangkat yang terhubung tanpa enkripsi hanya bisa melihat, hanya perangkat yang Anda setujui yang bisa terhubung, tombol dan makro tidak punya baris perintah bebas, dan program melewati pemeriksaan keamanan otomatis.

Meski begitu, tidak ada program yang 100% aman, dan saya tidak bisa menjamin bahwa program ini aman. Itulah sebabnya siapa pun bisa membaca kodenya dan memeriksanya. Kalau Anda menemukan masalah, tulis ke contact@yongasoft.com; saya akan memperbaikinya secepat mungkin dan menerbitkan perbaikannya di rilis baru.

Saya tidak menerima perubahan kode dari luar. Alasannya keamanan: saya tidak ingin ada situasi di mana saya tidak bisa memastikan siapa menambahkan apa ke dalam kode.

### Di mana data Anda berada

- **Pengaturan dan sign-in Anda tetap ada di komputer Anda sendiri.** Tidak ada akun yongastream. Tidak ada data yang datang kepada kami; tanpa pelacakan, tanpa statistik, tanpa iklan.
- **Tanpa akun yang terhubung, program tidak membuat koneksi internet dalam pengukuran kami** (10.12.2026): program berjalan selama 6 menit di setup uji dan koneksi semua prosesnya dicatat; semuanya menuju komputer ini dan jaringan rumah. Pemeriksaan versi baru harian ditambahkan setelah itu. Koneksi dengan akun, Multistream, atau ponsel belum diukur. Anda bisa menjalankan pengukuran yang sama sendiri: `npm run ag-olcumu`.
- **Yang memakai internet adalah apa yang Anda aktifkan:** **akun Twitch** yang terhubung (selama terhubung, program berbicara dengan Twitch), **pratinjau siaran**, **Multistream** (siaran Anda dikirim ke alamat yang Anda ketik), dan tautan, yang terbuka di browser Anda sendiri. Mesin tempat program ini dibangun (Electron) juga melakukan beberapa hal sendiri.
- **Daftar lengkapnya, beserta cara mematikan masing-masing:** [PRIVACY.md](PRIVACY.md) (English). Pemberitahuan versi baru: paling banyak sekali sehari program bertanya ke GitHub apakah ada versi yang lebih baru. Tidak ada data tentang Anda yang dikirim (GitHub melihat alamat IP Anda), tidak ada yang diunduh atau dipasang, dan Anda bisa mematikannya di Pengaturan → Umum → Tentang.
- Ponsel Anda terhubung ke program lewat jaringan rumah Anda (Wi-Fi), bukan lewat internet.

### Apa yang melindungi Anda

- **Hanya perangkat yang Anda setujui yang bisa terhubung.** Anda memasangkan ponsel sekali, sambil duduk di depan komputer; kode pemasangan hanya berlaku sekali.
- **Saat Anda membuka aplikasi dari pintasan di layar utama, koneksinya terenkripsi.** Hal yang sama berlaku di browser ponsel yang sudah memiliki sertifikat. Perangkat yang terhubung tanpa enkripsi hanya bisa melihat, tidak bisa melakukan apa pun. Koneksi terenkripsi memakai versi enkripsi terbaru (TLS 1.3); versi yang lebih lama ditolak. Pertukaran kunci memakai metode yang juga dirancang untuk tahan terhadap komputer kuantum di masa depan.
- **Mengapa kami meminta sertifikat?** Tanpa sertifikat, ponsel dan komputer berkomunikasi tanpa enkripsi di jaringan rumah Anda. Orang di Wi-Fi yang sama bisa membaca komunikasi itu, menyalin identitas ponsel Anda, dan menekan tombol menggantikan Anda: mengakhiri siaran atau menjalankan makro di komputer Anda. Karena itu ponsel tanpa sertifikat hanya boleh melihat. Itu pun, orang di jaringan yang sama masih bisa membaca apa yang ditampilkan panel. Sertifikat hanya berlaku antara ponsel Anda dan komputer ini, pada alamat jaringan rumah; sertifikat tidak memengaruhi koneksi lain di ponsel, dan bisa Anda hapus kapan saja.
- **Tombol dan makro hanya melakukan aksi yang sudah didefinisikan.** Makro tidak punya baris perintah bebas; jalur program dan file hanya ditentukan di komputer. **Catatan:** memakai ponsel sebagai keyboard atau touchpad sama seperti duduk di depan komputer; ponsel dengan keyboard yang aktif juga bisa menjalankan program dan perintah. Keyboard selalu aktif untuk perangkat Pemilik, berfungsi di perangkat Normal hanya kalau Anda mengizinkannya di komputer, dan tidak pernah berfungsi di perangkat Terkunci. Touchpad (mouse) juga aktif untuk perangkat Normal; jadikan perangkat yang tidak Anda percaya sebagai Terkunci: di sana touchpad hanya berfungsi kalau Anda menaruhnya di halaman terkunci perangkat itu. Berikan peran Pemilik dan izin keyboard hanya kepada perangkat Anda sendiri.
- **Setiap perangkat punya tingkat izin.** Anda bisa mengizinkan sebuah perangkat hanya menekan tombol, atau menguncinya ke satu halaman.
- **Kata sandi Anda disimpan terenkripsi.** Kunci siaran, sign-in platform, dan kata sandi OBS yang Anda ketik sendiri disimpan di komputer Anda dengan AES-256, di balik perlindungan bawaan Windows; kalau disalin ke komputer lain, file-nya tidak bisa dibuka. Kalau program membaca kata sandi OBS dari OBS, program tidak menyimpan salinannya; kata sandi tetap di file pengaturan OBS sendiri. Tidak satu pun dari ini dikirim ke ponsel.

### Bagaimana kami memeriksanya

- **Audit keamanan:** pemeriksaan otomatis dijalankan pada salinan program (apakah enkripsi lemah ditolak, apakah perangkat yang belum dipasangkan bisa masuk, apakah perangkat tanpa izin bisa mengubah pengaturan, apakah kata sandi terbaca di disk). Terakhir dijalankan (16.12.2026): 489 lulus, 0 gagal, 2 dilewati. Satu pemeriksaan yang tidak berkaitan dengan keamanan (jendela peringatan "program tidak bisa dimulai" yang tetap berada di atas) kadang gagal; pada putaran sebelum ini juga gagal, dan penyebabnya belum ditemukan.
- **Uji serangan:** skenario yang bertindak seperti orang berniat jahat (menebak kode, berpura-pura menjadi perangkat lain, menaikkan izinnya sendiri). Terakhir dijalankan (16.12.2026): 58 skenario, semua 901 pemeriksaan lulus, 0 gagal.
- **Tinjauan terpisah:** perubahan yang menyentuh keamanan dibaca ulang oleh sesi AI terpisah yang tidak menulisnya, untuk mencari celah.
- Alat-alat ini diterbitkan bersama kodenya; Anda bisa menjalankannya di komputer Anda sendiri dan melihat hasil yang sama (`npm run guvenlik-denetim`, `npm run saldiri-denemesi`).

### Yang tidak kami lakukan, dan celah yang diketahui

- **Tidak ada perusahaan keamanan independen yang mengaudit program ini.** Kami menulis pemeriksaan di atas dan kami sendiri yang menjalankannya.
- Twitch sudah diuji dengan akun sungguhan (13.12.2026), tetapi baru sedikit; fitur-fitur terbaru juga baru sedikit diuji dengan OBS dan ponsel sungguhan.
- Program belum diuji terhadap penyerang sungguhan; pengujiannya adalah skenario yang bisa kami pikirkan.
- Beberapa browser ponsel memilih enkripsi 128-bit, bukan 256-bit; saat ini program tidak bisa mencegahnya. 128-bit umum dipakai sekarang dan belum terpecahkan, tetapi target kami adalah 256.
- Koneksi belum diukur di iPhone.
- Program ini masih dalam pengembangan (beta). Cobalah sekali sebelum siaran penting.

### Yang bisa Anda lakukan

- Pakai program di jaringan rumah Anda sendiri; jangan pakai di Wi-Fi umum atau bersama (kafe, asrama, hotel).
- Berikan izin penuh hanya kepada perangkat Anda sendiri.
- Di program, Panel → Perangkat → Perangkat terpasang menunjukkan apakah koneksinya terenkripsi; tombol *Laporan keamanan* di sana menuliskan perlindungan dan pemeriksaan yang dilakukan saat itu ke sebuah file.
- Jangan pakai makro di game atau program yang bisa membuat akun Anda diblokir. Apa yang Anda lakukan dengan program ini menjadi tanggung jawab Anda.

### Detail teknis

- Program membuka dua port di PC Anda: **8787** dan **8788**. Aturan firewall Windows yang ditambahkan installer hanya mengizinkannya di jaringan pribadi (rumah). **Jangan membuka port di router Anda.**
- Sertifikat khusus untuk PC Anda dibuat untuk jaringan rumah; sertifikat ini hanya berlaku untuk alamat jaringan rumah.
- Pengaturan disimpan di `%APPDATA%\yongastream`.
- Semua detail teknis (metode yang dipakai, apa disimpan di mana, model ancaman): [SECURITY-DETAILS.md](SECURITY-DETAILS.md) (English).

### Kalau Anda menemukan masalah

- **Kalau Anda menemukan celah keamanan, tolong jangan memostingnya secara publik.** Laporkan secara pribadi dulu: contact@yongasoft.com (detail: [SECURITY.md](SECURITY.md) (English)). Perbaikannya diumumkan saat dirilis.
- Perbaikan masuk ke rilis terbaru; selalu pakai rilis terbaru.
- Saya tidak bisa menjanjikan waktu balasan; saya hanya satu orang. Saya menjawab secepat mungkin.

## Laporan bug

- **Laporan bug sangat diterima:** pakai halaman [Issues](../../issues). *Apa yang saya lakukan, apa yang terjadi* dan keluaran **Salin log** dari program sudah cukup. Tolong jangan menempelkan kunci siaran, kata sandi, atau data pribadi.
- **Kontribusi kode tidak diterima** (alasannya ada di atas). Pull request akan ditutup; ide diterima sebagai issue.

## Batasan yang diketahui

- Hanya Windows.
- Kalau alamat jaringan rumah (IP) PC Anda berubah, Anda mungkin perlu memindai kode QR lagi. Memberi PC IP tetap di router Anda menghindari hal ini.
- Setelah pembaruan, layar yongastream di OBS menyegarkan dirinya sendiri saat penyimpanan pertama (sesaat tampak kosong). Jangan memperbarui saat siaran.
- Kalau PC masuk mode tidur, program ikut berhenti.

## Pengembangan (membaca atau membangun kode sendiri)

Kode memakai nama-nama dalam bahasa Turki (file, variabel). Folder:

- `sunucu/`: server di PC Anda (koneksi OBS, koneksi ponsel, pemasangan, sertifikat, peran)
- `arayuz/`: panel, editor, pengaturan; `arayuz/turkmorfizm/` adalah mesin visual, `arayuz/dil/` file-file bahasa
- `mevcut/`: layar siaran yang ditambahkan ke OBS sebagai browser source
- `masaustu/`: program Windows (Electron)
- `araclar/`: alat audit dan uji (audit keamanan, uji serangan, pengukuran jaringan, …)

Anda butuh [Node.js](https://nodejs.org) 22.12 atau lebih baru: `npm install`, lalu `npm run program`.

Di salinan yang Anda bangun sendiri, Twitch menampilkan "belum siap" dan YouTube "Segera hadir": registrasi aplikasi kami tidak ada di repositori. Untuk memakainya, daftarkan aplikasi Anda sendiri, taruh file-nya di `sunucu/baglantilar/`, dan mulai ulang program:

- **Twitch:** daftarkan sebuah aplikasi di [konsol pengembang Twitch](https://dev.twitch.tv/console/apps) dan pilih **Public** sebagai tipe klien. Tulis `{"client_id": "…"}` ke `twitch-kimlik.json`. Tidak perlu client secret.
- **YouTube:** buat proyek di [Google Cloud](https://console.cloud.google.com), aktifkan **YouTube Data API v3**, isi layar persetujuan OAuth, dan tambahkan akun Anda sebagai pengguna uji. Lalu buat klien OAuth bertipe **TVs and Limited Input devices**, unduh file JSON-nya, dan simpan sebagai `youtube-kimlik.json`.

Jangan bagikan kedua file ini atau menambahkannya ke repositori. `npm run paketle` tidak memasukkan file YouTube ke dalam paket.

## Lisensi

**Siapa pun bisa membaca kodenya; penggunaan komersial dan penjualan tidak diizinkan.** [PolyForm Noncommercial 1.0.0](https://polyformproject.org/licenses/noncommercial/1.0.0) ditambah YongaSoft Additional Terms. Teks lengkap: [LICENSE](LICENSE) (English). Ini bukan lisensi "open source" dalam arti biasa: haknya dibatasi seperti di bawah.

- Anda boleh membaca, mengunduh, menjalankan, dan mengubah kodenya untuk diri Anda sendiri.
- Anda boleh memakainya untuk siaran Anda sendiri, meskipun channel Anda menghasilkan uang.
- Anda tidak boleh menjual atau menyewakannya, atau memasukkannya ke produk atau layanan berbayar.
- Anda boleh membagikannya secara gratis, bersama seluruh file LICENSE. Kalau Anda membagikan versi yang diubah: berikan juga kode sumbernya secara gratis, pakai nama yang berbeda, jangan pakai logo yongastream atau ikon aplikasinya, dan nyatakan dengan jelas bahwa itu bukan versi resmi.
- Nama "yongastream", "Yonga", dan "YongaSoft" serta logonya tidak boleh dipakai tanpa izin; catatan yang jujur seperti "berdasarkan yongastream" tidak masalah.
- Untuk penggunaan lain: contact@yongasoft.com

Lisensi pihak ketiga: [THIRD-PARTY-LICENSES.md](THIRD-PARTY-LICENSES.md).

Program ini tidak berafiliasi dengan atau didukung oleh Kick, Twitch, YouTube, OBS Project, atau perusahaan lain mana pun; nama-nama mereka muncul hanya untuk menjelaskan kompatibilitas.

## Penafian

Program disediakan apa adanya. Tombol-tombolnya mengendalikan siaran asli Anda; gunakan dengan risiko sendiri.

---

Kontak: contact@yongasoft.com · Pemilik: YongaSoft
