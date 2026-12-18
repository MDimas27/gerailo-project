# Suite Basi Refresh — 8 Suite Smoke (Test-Only Lane) — 18 Des 2026

Refresh 8 suite Playwright staging yang basi agar kembali menjadi regresi nyata
terhadap implementasi terbaru (G8f-2/G8h/G8i/Slice A/M1 Auth/M1 Extended/Landing v4/F-DEV1),
**tanpa mengubah satu baris pun kode aplikasi/DB/desain**.

- Status: **SELESAI STAGING — REVIEW MERGE** (`review.json` CEK1–CEK10)
- Bundle staging terverifikasi HTTP (T1 & T10): **`index-BE65o9jS.js`**
  (bukan hash produksi `index-tqXa-2p9.js`; app code tidak berubah sepanjang lane)
- Plan: `plans/W4-SUITE-BASI-REFRESH.md` (ACC PREP + ACC GATE PLAN founder 18 Des 2026)
- Staging-only; **tidak ada production deploy/tag**; Go-Publish tetap gate Track D terpisah.

## Hasil final (serial `--workers=1`, `SMOKE_DESKTOP=1`, sesi fresh)

| Suite | RED T1 (spec lama) | Perubahan refresh (T2–T9) | GREEN T10 |
|---|---|---|---|
| `order-stitch-smoke` | gagal baris 163: menunggu teks `Pesanan dikonfirmasi` (G8h) | tunggu toast live `Order dikonfirmasi.` + badge `data-g8h="d2-badge-langkah"` + `ol > li` = 5 tahap | **15/15** |
| `legal-smoke` | gagal baris 105: `locator("footer")` di `/toko/:slug` (G8i) | **OPSI i**: trust section `Kenapa Berbelanja di ...` + sticky CTA `Chat Toko via WA` + absence footer; CEK1/2/4/5 tetap | **5/5** |
| `ui-quickwins-smoke` | gagal baris 130: exact `Profil toko` | heading `Profil usaha` + `Identitas toko`; HeaderToko 4 layar + guard mojibake tetap | **5/5** |
| `profil-smoke` | gagal baris 141: `Profil usaha & katalog` | dua form terpisah: `Simpan profil usaha` → `Data usaha tersimpan.`; `Simpan identitas toko` → `Identitas toko tersimpan`; guard logo/fallback/validasi/negatif/boundary/G7/restore tetap | **14/14** |
| `qris-smoke` | gagal baris 113: `input[type=file]` pertama = upload logo | scope input QRIS `accept="image/jpeg,image/png"`; upload/buyer/lightbox/nonaktif 404/hapus 404/negatif/G7 tetap | **13/13** |
| `launch-gate-smoke` | gagal baris 57: heading `Dari chat WhatsApp` | Landing v4 OPSI B → register M1 Auth (consent gate zod → OTP 6 kotak) → `/onboarding-cepat` → link `Lewati dulu` → `/onboarding` legacy → `/` → Trial; tunggu GET `/rest/v1/businesses` setelah `Simpan dan lanjut`; pdpr+TRIAL+cleanup tetap | **13/13** |
| `m8-sisa-smoke` | gagal baris 172: exact `Kirim pesanan` | panel D3 `Kelola Status Pesanan`: `Kurir Pengiriman` + `Nomor Resi / Kode` + CTA `Lanjut ke: Kirim`; assert REST `kurir_nama`/`nomor_resi`; PDF/resi lacak/WA tanpa PII tetap | **6/6** |
| `g8f2-sweep` | Tahap A PASS; Tahap B gagal baris 318: CTA katalog kelas lama | Tahap B: CTA `a:has-text("Pesan via WA")`, strip `bg-[#edf4ff]/70` (oklab /0.7), chip kurir `rounded-full bg-secondary-container`, order DIKIRIM ber-kurir, `/auth/login` di konteks anon; Tahap A + guard bundle GS0/GS0b tetap; **`g8f2-sweep-tahap-c.spec.ts` tidak disentuh** | **41/41** |

**Total GREEN final = 112 check lulus, 0 fail** vs bundle staging `index-BE65o9jS.js`.

Regresi aman (serial, sesi fresh, read-only):
- `scripts/probe-guard-publik-m1x.mjs` → **10/10 PASS** (`staging/regresi-guard/`)
- `scripts/smoke-tahap-c-ringan.mjs` → **18/18 PASS** (`staging/regresi-ringan/`)

## Struktur folder evidence

```
docs/evidence/suite-basi-refresh/
├── README.md                      (file ini)
├── RED-BASELINE.md                (ringkasan kegagalan nyata T1)
├── review.json                    (MERGE CEK1–CEK10)
├── staging/
│   ├── hasil-staging.json         (CI runs T1–T9/T10, bundle, Worker, rollback, angka kanonik)
│   ├── regresi-guard/             (probe-guard-publik-m1x 10/10)
│   └── regresi-ringan/            (smoke-tahap-c-ringan 18/18)
└── <suite>/                       (order-stitch, legal, ui-quickwins, profil, qris,
    ├── red-run/                   launch-gate, m8-sisa, g8f2-sweep)
    ├── green-run/
    ├── screenshots/               (HP 390×844 + desktop 1366×900, viewport, data TEST-UI)
    └── retest-results.json        (format kanonik stamp/shotDir/results[])
```

Catatan: `ui-quickwins/red-run|green-run/CEK2-orders.png` fullPage 390×79.715 px (5,2 MB)
tidak diarsipkan (repo hygiene); hasil CEK2 tetap di `retest-results.json` + log.
`order-stitch/red-run|green-run/after/*.png` adalah screenshot bawaan spec (1280×800/HP).
`m8-sisa/green-run/kuitansi.pdf` (144 KB) + `sisa-cek1-print.png` adalah bukti PDF/print.

## Cara reproduksi (staging)

```powershell
node scripts/smoke-sesi.mjs --env .env.staging --out "$env:TEMP\sesi.json"
# env yang dibutuhkan (dari .env.staging + temp): SMOKE_SERVICE_ROLE, SMOKE_LOGO_PNG,
# SMOKE_QRIS_PNG (icon-192), SMOKE_QRIS_TXT (teks), SMOKE_TXT, SMOKE_STATE
# (docs/evidence/ui-stitch-order/before/state.json), SMOKE_SESSION_JSON (isi file sesi),
# SMOKE_DESKTOP=1, SMOKE_EXPECT_BUNDLE=index-BE65o9jS.js, SMOKE_EVIDENCE=<dir>.
pnpm exec playwright test tests/<suite>.spec.ts --workers=1 --reporter=line
```

Runner temp yang dipakai T1–T10 (tidak di-commit): `run-suite-basi-red.mjs` di folder temp OS.

## Deviasi & temuan non-blokir (jujur)

1. **T7 race legacy onboarding (G8f-2 T11)**: `createBusiness.onSuccess` memanggil
   `setStep(2)` sebelum `await invalidateQueries("businesses")`; otomasi sangat cepat
   membaca `businesses.data=[]` → `stepError "Tidak ada usaha terdaftar"` (terbukti T7
   run pertama: 0 produk, hang 15 mnt menunggu tombol `Lewati dulu`). Mitigasi test:
   tunggu respons GET `/rest/v1/businesses` setelah klik `Simpan dan lanjut` + settle 300 ms.
   **Aplikasi tidak diubah** (flow manusia normal tidak terdampak); dicatat backlog kecil.
2. **Concurrency CI**: push beruntun T2→T3→T4 membatalkan run commit sebelumnya
   (`cancel-in-progress`). Run T2 & T3 di-rerun berurutan sampai 4/4 hijau; commit
   berikutnya menunggu CI head hijau sebelum push.
3. **`g8f2-sweep`**: judul test dirapikan (bukan lagi "RED vs pra-sweep"); `afterAll`
   menulis `retest-results.json` kanonik (sebelumnya `hasil-red.json`).
4. **`retest-results.json` kanonik** untuk `order-stitch`, `legal`, `launch-gate`
   (spec aslinya menulis `hasil-smoke.json`) dan `m8-sisa` (format lama) dibangun dari
   hasil run asli tanpa mengubah nilai; file asli tetap disimpan.
5. **T1 qris baseline** sempat menulis file uji ke input logo (selector lama
   `input[type=file]` pertama); T5 profil CEK4 menghapus logo → fallback inisial, sehingga
   fixture staging bersih; T6 mengunci selector QRIS via `accept`.
6. **Jurnal/order uji staging permanen #99** tidak dihapus (termasuk order DIKIRIM
   `ORD-20261218-002` dari m8-sisa). Data uji `launch-gate` (subscriptions + auth user
   `test-launch-*@test.local`) dibersihkan L6 dan diverifikasi; user uji gagal T7 run
   pertama (`test-launch-mxt11tcl@test.local`) dibersihkan manual (cascade 200) dan
   diverifikasi tidak ada.
7. **`m8-sisa` teks_wa** memuat tautan `/t/<token>` staging (sintetis) — mengikuti
   perilaku spec existing dan preseden evidence `m8/sisa`; bukan secret/JWT. Scan
   evidence baru: 0 JWT/secret.
8. **Screenshot** `screenshots/`: 28 PNG (14 halaman × HP 390×844 + desktop 1366×900)
   = 1,64 MB, data uji TEST-UI, masking telepon buyer.

## Batasan

- Staging-only; **tanpa production deploy/tag**; verify manual founder HP tidak diperlukan
  (ACC PREP Q4 — desktop viewport 390×844 + agent-assist evidence).
- Suite hijau lain (`g8f2-sweep-tahap-c`, `katalog-smoke`, `g8-smoke`,
  `katalog-pelacakan`, 4 suite m8, beranda, pengaturan, dll.) tidak disentuh.
- `pwa-smoke` tetap butuh CDP perangkat (bukan basi).
