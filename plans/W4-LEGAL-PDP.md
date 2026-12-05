# W4-LEGAL-PDP — Task ① legal PDP (`/privasi` + `/syarat`)

> dibuat 3 Des 2026 · status: **SELESAI — PRODUKSI 3 Des 2026 (tag
> legal-pdp-production-v1 → e3f19cc)** · ceiling
> ≤16 Des · lane serial ①→④ (ACC lane all-GLM 3 Des) · tag pola #75
> **`legal-pdp-production-v1`**. ACC mencakup 4 penyempurnaan: (a) AI fallback =
> "penyedia layanan AI pihak ketiga" (proses teks di pihak ketiga); (b) klausul
> peran penjual atas data pribadi pelanggan yang diinput, Gerailo = platform;
> (c) "Hasil AI selalu dikonfirmasi manusia sebelum disimpan" + hak keberatan
> atas pemrosesan otomatis; (d) tampil "Berlaku sejak 3 Desember 2026" +
> "Terakhir diperbarui: 3 Desember 2026". Kontak = "Kontak perlindungan data:
> WhatsApp {NOMOR_WA_BISNIS} (tim Gerailo; respons ≤1×24 jam pada hari kerja)"
> — nomor diisi founder (konstanta `KONTAK_WA_NOMOR`); produksi menunggu nomor.
> Penyelenggara cukup "Gerailo" untuk pilot. **Backlog launch (≤19 Des, putusan
> founder)**: bentuk hukum penyelenggara (PT/CV/perseorangan + alamat) dicantum
> di kedua dokumen.

## 1. Ringkasan & scope

Halaman publik Bahasa Indonesia tanpa login. Route `/privasi` & `/syarat` **sudah
terdaftar** di `main.tsx` tetapi `routes/legal.tsx` = placeholder ("Dokumen lengkap
akan tayang sebelum peluncuran"). Scope:

1. Konten penuh `/privasi` — data yang benar-benar diproses, pihak ketiga nyata,
   hak subjek data UU PDP No. 27/2022, kanal kontak pemilik data.
2. Konten penuh `/syarat` — status pilot konsisten keputusan billing ④
   (belum diputuskan → ditulis netral "fase pilot, akses via tim Gerailo"),
   TANPA janji SLA/fitur yang belum ada.
3. Link footer buyer `/toko/:slug` → "Privasi" · "Syarat".
4. Link halaman Pengaturan (bagian Profil usaha) → "Privasi" · "Syarat".
5. Cross-link antara kedua halaman legal.

Di luar scope (TOLAK): dokumen bahasa lain, PDF unduh, cookie banner, DPO formal,
CEK antrian proses data — catat backlog bila diminta.

## 2. Lane & kepemilikan berkas (satu penulis, serial)

| Berkas | Perubahan |
|---|---|
| `apps/web/src/lib/legal-konten.ts` (BARU) | Sumber konten legal satu tempat: `TANGGAL_BERLAKU`, `KONTAK_KONTROL_DATA`, `KONTEN_PRIVASI`, `KONTEN_SYARAT` |
| `apps/web/src/routes/legal.tsx` | `LegalPage` merender konten dari modul per route; NotFound tetap |
| `apps/web/src/main.tsx` | Route pass `route="privasi"|"syarat"` |
| `apps/web/src/routes/katalog-toko.tsx` | footer + 2 link |
| `apps/web/src/routes/settings.tsx` | tautan kecil di area bawah halaman |
| `apps/web/src/lib/legal-konten.test.ts` (BARU) | unit test konten (guard) |
| `tests/legal-smoke.spec.ts` (BARU) | smoke 5 CEK |

Tanpa DB/RPC/RLS/Worker — murni app web. Nol migrasi.

## 3. Golden test (dibekukan; RED dulu)

Vitest `legal-konten.test.ts` — 10 assertion:
- privasi ≥12 bagian terisi; memuat "UU PDP No. 27/2022", "Supabase",
  "Cloudflare", "WhatsApp", "PostHog"; 4 hak kunci (akses/perbaikan/
  penghapusan/penarikan persetujuan); TANPA placeholder lama.
- syarat ≥12 bagian; memuat "pilot" & pembayaran manual & "tidak" + "dana";
  guard: TIDAK mengandung "SLA" / "garansi uptime".
- `KONTAK_KONTROL_DATA` bukan placeholder (ada `@`/nomor WA) → merah sampai
  ACC kontak founder.
- `TANGGAL_BERLAKU` format `d MMMM yyyy` (Indonesia).

Smoke `tests/legal-smoke.spec.ts` — 5 CEK (desktop default, CDP HP via env):
- CEK1 `/privasi` 200 + heading + "UU PDP No. 27/2022" + TANPA placeholder.
- CEK2 `/syarat` 200 + heading + "pilot" + TANPA placeholder.
- CEK3 footer buyer `/toko/{slug}`: link "Privasi" & "Syarat"
  (slug via sesi owner, set+restore bila kosong — pola katalog-smoke).
- CEK4 `/settings` memuat tautan "Privasi" & "Syarat" (login localStorage #40).
- CEK5 cross-link privasi↔syarat.

Bukti MERAH disimpan `docs/evidence/legal/red-bukti.txt` sebelum implementasi.

## 4. DRAFT KONTEN — Kebijakan Privasi (ACC founder)

Kontak pemilik data: **[DITENTUKAN FOUNDER — diisi ACC]**; berlaku: **3 Des 2026**.

1. **Tentang kebijakan ini** — menjelaskan data yang diproses aplikasi Gerailo
   untuk penjual UMKM dan pengunjung halaman publik; berlaku sejak 3 Des 2026.
2. **Siapa yang bertanggung jawab** — Gerailo mengelola aplikasi; pemilik akun
   (penjual) bertanggung jawab atas data usaha & pelanggan usahanya sendiri;
   pertanyaan data → kontak di bawah.
3. **Data yang diproses** (daftar jujur) — akun: email login (kode OTP/magic
   link); profil usaha: nama, jenis usaha, metode bayar, deskripsi, logo;
   identitas toko publik: nama toko, kontak/WhatsApp, alamat singkat, deskripsi,
   logo; produk: nama, kategori, varian, harga/promo, harga pokok (internal),
   foto (maks 3); pesanan: nomor, isi, ongkir, status, catatan; pembayaran
   manual: catatan & bukti transfer (foto) yang diunggah pembeli; pelanggan:
   nama & nomor telepon; keuangan internal: jurnal & laporan; pengaturan
   katalog: slug & status aktif; data teknis: log & statistik.
4. **Data yang TIDAK diproses/ditampilkan** — platform tidak menerima,
   menyimpan, atau mengalirkan dana pembeli (pembayaran langsung ke
   rekening/QRIS penjual); harga pokok & angka stok tidak pernah tampil di
   halaman publik; halaman pembeli tidak menampilkan nomor telepon/alamat penuh
   (ditulis samar).
5. **Dasar pemrosesan** — persetujuan (daftar akun, unggah foto, aktifkan
   katalog); pelaksanaan perjanjian layanan (menjalankan pesanan); kepentingan
   yang sah (keamanan, perbaikan layanan).
6. **Berbagi dengan pihak ketiga** — Supabase (penyimpanan & autentikasi);
   Cloudflare (infrastruktur aplikasi & jaringan); WhatsApp/Meta (pembeli
   menghubungi penjual melalui WhatsApp — isi percakapan berada di WhatsApp,
   bukan di Gerailo); penyedia model AI (teks pesanan dikirim hanya ketika
   penjual memakai bantuan AI di Smart Paste); PostHog (statistik anonim
   kunjungan katalog — bila fitur statistik diaktifkan); Sentry (log galat —
   bila diaktifkan). Masing-masing hanya menerima data yang diperlukan.
7. **Halaman publik & pembeli** — katalog toko menampilkan nama toko, produk,
   foto, harga, dan kontak yang penjual isi; pembeli dapat melaporkan
   pembayaran (catatan + foto bukti) yang dilihat penjual untuk dikonfirmasi;
   halaman transaksi diakses lewat tautan acak yang hanya diketahui pihak
   terkait.
8. **Penyimpanan & keamanan** — data dikirim terenkripsi (HTTPS); data tiap
   usaha diisolasi (akses dibatasi per usaha di basis data); foto disimpan di
   penyimpanan berkas dengan akses terbatas; halaman pembeli memakai token
   acak; ada pembatasan laju untuk mencegah penyalahgunaan.
9. **Berapa lama data disimpan** — selama akun aktif; catatan jurnal keuangan
   bersifat permanen (koreksi hanya lewat entri koreksi/reversi, sesuai kaidah
   akuntansi); permintaan penghapusan akun diproses: data usaha & foto
   publik dihapus, catatan pembukuan dipertahankan sepanjang diwajibkan.
10. **Hak subjek data (UU PDP No. 27/2022)** — akses & salinan data; perbaikan;
    penghapusan; membatasi pemrosesan; menarik persetujuan; keberatan; hak atas
    keputusan otomatis (Gerailo tidak membuat keputusan hukum otomatis
    tentangmu); akses data secara umum (portabilitas). Hubungi kontak di atas;
    diproses dalam waktu yang wajar.
11. **Cookie & penyimpanan lokal** — sesi login & preferensi disimpan di
    penyimpanan browser; tidak ada iklan/tracker pihak ketiga selain statistik
    pada butir 6.
12. **Anak di bawah umur** — layanan ditujukan pemilik usaha yang cakap secara
    hukum (bukan untuk anak-anak sebagai pemilik akun).
13. **Perubahan kebijakan** — diumumkan di aplikasi; tanggal berlaku
    diperbarui; lanjut menggunakan = setuju versi terbaru.
14. **Kontak pemilik data** — {KONTAK_FOUNDER}; topik: pertanyaan, permintaan
    hak subjek data, keluhan.

## 5. DRAFT KONTEN — Syarat Layanan (ACC founder)

1. **Tentang syarat ini** — memakai Gerailo berarti menerima syarat ini;
   berlaku sejak 3 Des 2026.
2. **Definisi** — Gerailo; penjual; pembeli; katalog publik; halaman transaksi
   ber-token.
3. **Status layanan: fase pilot** — akses terbatas dan diaktifkan oleh tim
   Gerailo; fitur dapat berubah dan diumumkan di aplikasi; biaya & paket
   berlaku sesuai pengumuman resmi di aplikasi; selama fase pilot layanan
   disediakan sebagaimana adanya tanpa jaminan ketersediaan tertentu.
   *(konsisten keputusan billing ④ — belum ada paket/janji berbayar; TANPA SLA.)*
4. **Akun & keamanan** — penjual menjaga akses ke email & perangkatnya; satu
   akun = satu pemilik usaha; jangan berbagi akun; laporkan dugaan akses tak
   sah segera.
5. **Tanggung jawab penjual** — akurasi harga/stok/katalog; pengendali data atas
   data usaha & pelanggannya (lihat Kebijakan Privasi); memenuhi kewajiban
   hukum usaha (perizinan, pajak); konten yang diunggah = milik & tanggung
   jawab penjual.
6. **Pesanan & pembayaran** — pembayaran dilakukan langsung antara pembeli dan
   penjual (transfer ke rekening/QRIS milik penjual, atau COD); Gerailo tidak
   menerima, menyimpan, atau mengalirkan dana; konfirmasi pembayaran dilakukan
   oleh penjual; Gerailo bukan penjamin atau perantara dana.
7. **Katalog publik** — hanya produk aktif yang penjual pilih; dilarang
   menayangkan barang/jasa melanggar hukum; bila ada pelanggaran, Gerailo dapat
   menonaktifkan katalog/akun (pemberitahuan dulu bila memungkinkan).
8. **Kuota & batas layanan** — kuota pemakaian berlaku sesuai pengaturan pada
   fase pilot dan dapat berubah dengan pemberitahuan di aplikasi.
9. **Ketersediaan** — layanan disediakan sebagaimana adanya pada fase pilot;
   pemeliharaan/kegagalan infrastruktur dapat membuat layanan sementara tidak
   tersedia; kami usahakan pemulihan segera.
10. **Pengakhiran** — penjual dapat berhenti kapan saja; data usaha dapat
    diekspor (laporan CSV) sebelum berhenti; penghapusan data mengikuti
    Kebijakan Privasi.
11. **Pembatasan tanggung jawab** — Gerailo tidak bertanggung jawab atas
    kerugian tidak langsung; tanggung jawab total dibatasi pada biaya layanan
    yang telah dibayar untuk periode berjalan (bila mulai ada biaya).
12. **Hukum & penyelesaian sengketa** — hukum Indonesia; sengketa diselesaikan
    dengan musyawarah terlebih dahulu.
13. **Perubahan syarat** — diumumkan di aplikasi sebelum berlaku; lanjut
    menggunakan = menerima versi terbaru.
14. **Kontak & tautan** — {KONTAK_FOUNDER}; Kebijakan Privasi: `/privasi`.

## 6. Pertanyaan gate untuk ACC founder

1. **ACC draft konten** Privasi (14 butir) & Syarat (14 butir) — atau revisi?
2. **Kontak pemilik data** untuk ditulis di kedua halaman (email/WA) —
   saya tidak mengarang kontak. Suggestion: WA bisnis founder.
3. Nama penyelenggara cukup "Gerailo" (tanpa badan hukum formal selama pilot)?
4. Tanggal berlaku dokumen = 3 Desember 2026?

## 7. DoD

- [x] RED Vitest + RED smoke terbukti MERAH (commit `056704d`/`93ba66e`) →
      implement → HIJAU: Vitest **321** (306→321; unit legal 15), smoke legal
      **5/5 PASSED 11,1 dtk** + regresi katalog **22/22 PASSED 25,9 dtk**
      (staging, bundle `index-BXuREcYX.js`, CI `47040325810` @ `a6fdc26`).
- [x] Footer buyer + Pengaturan + cross-link terpasang.
- [ ] CI staging 4/4 ✅ (run `47040325810` success) → ACC produksi (konten sudah
      di-ACC) → `production.yml` → smoke produksi → **tag
      `legal-pdp-production-v1` sebelum docs penutup** (pola #75) —
      **MENUNGGU nomor WA bisnis founder** (kontak final; konstanta
      `KONTAK_WA_NOMOR` siap diganti).
- [x] Evidence `docs/evidence/legal/` (RED + staging); AGENTS/LESSONS/ROADMAP
      setelah produksi.
- Backlog launch (≤19 Des, putusan founder): bentuk hukum penyelenggara
  (PT/CV/perseorangan + alamat) dicantum di kedua dokumen.

## 8. Risiko & rollback

| Risiko | Mitigasi |
|---|---|
| Konten legal salah claim | Dikunci ke realitas sistem (tanpa SLA/dana); ACC founder pada draft |
| Regresi footer/katalog | Regresi katalog-smoke 22 CEK dijalankan pasca-implement |
| Kontak dipertanyakan publik | Kontak = WA founder; mudah diperbarui (satu konstanta) |
| Rollback | Tag produksi terakhir `pwa-update-production-v1` → Worker `25e85f1d-…`; tanpa migrasi → rollback murni deploy Worker |

## Review penutup (5 Des 2026) — verdict MERGE

- DoD terbukti: task `[x]`, golden test hijau, smoke staging+produksi, evidence.
- Deviasi dicatat: tag/penutup docs dibuat setelah deploy pada fix domain (#75
  dicatat di REVIEW F1); batas Cloudflare pada navigasi HP = lingkungan (ACC
  founder 5 Des), bukan blocker.
- Bukti: `docs/evidence/` terkait + `docs/evidence/domain-app-gerailo/retest-results.json`;
  kanonik pgTAP **Files=22, Tests=658**, Vitest **349**.
