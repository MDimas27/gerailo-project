# Verify Manual Founder - GAP Visual Kritis (3 route) -> SEBELUM production gate T7

> **Status: VERIFY DEVICE (AGENT-ASSISTED VIA RAW CDP) SELESAI 17 DES - V1-V9 OK; V10
> SEBAGIAN (temuan pra-ada F-DEV1 console 400 `reports-daily.tsx:107-111`);
> MENUNGGU KEPUTUSAN + "ACC production T7" FOUNDER.** Production deploy (`production.yml`)
> dan tag `gap-visual-kritis-production-v1` **DILARANG** sebelum founder memberikan
> **"ACC production T7"** eksplisit (pola #75).
>
> **Metode verify device 17 Des:** founder menghubungkan HP USB debug (`e8c955c3`) dan
> membuka Chrome incognito; agent menjalankan checklist via raw CDP 9223 (tanpa
> `adb shell input`/`uiautomator`) pada tab incognito, sesi fixture staging
> `TEST-UI-mxckjjl0` (`test-ui-stitch2-mxckjjl0@test.local` - bukan akun founder), SW/cache
> dibersihkan, **reload x2 ignoreCache**. Ini bukan verifikasi personal founder - sign-off
> founder tetap diperlukan. Evidence: `device/README.md`, `device/hasil-device.json`,
> `device/CEK-D*.png`, `device/temuan-F-DEV1-console-400.md`.
>
> **Staging yang diverifikasi:** https://gerailo-staging.mdimas-jobs.workers.dev
> - bundle **`index-D0FRvC0C.js`** (CI `49939329430` @ `3005739`), CSS `index-qmJz9jJZ.css`
> - Worker staging (code-deploy) `846eba26-56be-4e1e-bdef-44d094cd8f02`, rollback `390e4c55-d949-4a02-b043-2317f71b432a`
>   (deploy docs-only `3f42087` CI `49944255112` -> Worker `b87dfade-298b-4007-bb87-77e9b2e79230`, bundle sama)
> - Cek bundle: view-source -> cari `index-D0FRvC0C.js`.

## Checklist HP (incognito + refresh A-2) - hasil 17 Des 2026

> Legenda: `[x]` OK · `[~]` sebagian (ada catatan) · `[ ]` belum OK.

| # | Cek | Halaman | Harapan | OK |
|---|---|---|---|---|
| V1 | Detail order - header & status pill | `/orders/<id>` (order dengan sisa tagihan) | Judul `#ORD-...` pakai token headline-sm/currency-display; pill status warning kuning lembut rounded-md; status Lunas hijau / Batal merah | [x] `#ORD-20261215-001` color `rgb(18,28,38)`; pill "Belum Bayar" color `rgb(217,119,6)` |
| V2 | Detail order - stepper & pill bayar | `/orders/<id>` | Dot tahap aktif 28px (`w-7 h-7`) kuning amber + shadow; pill DP aktif `bg-secondary-container/60 text-primary`; tidak ada hex liar | [x] dot `28x28` bg `oklch(0.769 0.188 70.08)`; pill "Pelunasan" color `rgb(0,92,85)` |
| V3 | Detail order - pelanggan, kurir, alamat | `/orders/<id>` | Avatar inisial `w-11 h-11` bg-secondary-container; link WA hijau lembut (`bg-emerald-50 text-status-success`); kotak alamat bg-background rounded-lg; tidak ada teks tanda tanya rusak (mis. `? Daftar`, `? Resi`) | [x] avatar `44x44`; WA color `rgb(21,128,61)`; alamat `rounded-lg bg-background p-space-md`; copy ? rusak = 0 |
| V4 | Detail order - total & callout piutang | `/orders/<id>` (sisa > 0) | Baris total font headline-sm; callout "Sisa Tagihan Belum Lunas" bg-amber-50 rounded-xl tanpa border kotak; nomor/angka benar | [x] "Total Tagihan Rp50.000"; callout sisa `Rp50.000` color `rgb(217,119,6)` |
| V5 | Detail order - bottom bar aksi | `/orders/<id>` (viewport HP, sisa > 0) | Bar sticky bawah `bg-surface/95 backdrop-blur-lg` + shadow atas; tombol **Tagih WA** bg-secondary-container text-on-secondary-container; **Catat Lunas** `flex-[1.4]` bg-primary-container text-on-primary; klik membuka modal/WA seperti sebelumnya (perilaku tidak berubah) | [x] Tagih WA bg `rgb(189,236,226)`/`rgb(65,108,101)` href wa.me; Catat Lunas bg `rgb(15,118,110)`/putih; klik -> modal pelunasan (`CEK-D5b`) tampil |
| V6 | Detail order - tombol Batalkan Pesanan | `/orders/<id>` status bisa batal | Tombol batal bg-error-container/50 text-status-danger rounded-xl; perilaku batal tetap sama (guard existing) | [x] order `ORD-20261216-008` (SIAP_DIKIRIM): tombol tampil color `rgb(220,38,38)` kelas `bg-error-container/50 rounded-xl`; tidak diklik |
| V7 | Keuangan - tab Piutang & UMP | `/reports/daily` -> chip **Piutang & UMP** | Kartu kiri "Piutang (Sisa Tagihan)" border kiri 4px kuning (status-warning), kartu kanan "UMP (DP Diterima)" border kiri 4px hijau primary; angka piutang kuning, angka UMP hijau; chip filter aktif bg-primary-container teks putih, nonaktif bg-surface border | [x] piutang Rp990.000 color `rgb(217,119,6)`; UMP Rp703.000 color `rgb(0,92,85)`; `borderLeftWidth=4px`; chip aktif bg `rgb(15,118,110)`; nonaktif bg `rgb(255,255,255)` color `rgb(62,73,71)` (catatan: flag V7 raw run = false-negative script, lihat `device/README.md`) |
| V8 | Keuangan - tab Piutang item + aksi + catatan pemula | `/reports/daily` -> tab **Piutang & UMP** | Kartu item rounded-xl shadow-sm; badge status tone kuning/merah; tombol **Tagih via WA** bg-primary-container teks putih, **Catat Lunas** bg-surface-container teks primary (perilaku tetap); catatan pemula bg-secondary-container/40 rounded-xl | [x] 73 item; kartu `rounded-xl bg-surface p-space-lg shadow-sm`; badge `bg-[#FEE2E2]/bg-[#FEF3C7] text-status-*`; Tagih bg `rgb(15,118,110)`; Catat Lunas bg `rgb(228,239,253)`/`rgb(0,92,85)`; note `rounded-xl bg-secondary-container/40` |
| V9 | Keuangan - tab Rekap Harian | `/reports/daily` -> chip **Rekap Harian** | Kartu "Tutup Kas Hari Ini" rounded-xl; label hijau primary; chip jumlah order bg-secondary-container; angka Masuk hijau / Keluar merah 12px; Selisih hijau primary; baris metode bayar polos tanpa kotak border; CTA **Kirim Rekap ke WA** lebar penuh hijau primary-container; kartu riwayat hari rounded-xl + warna status benar | [x] label `rgb(0,92,85)`; chip bg `rgb(189,236,226)` 12px; masuk `rgb(21,128,61)`/keluar `rgb(220,38,38)` 12px; metode `Transfer Rp330.000` polos; CTA bg `rgb(15,118,110)` minHeight 44px; riwayat `rounded-xl bg-surface shadow-sm`; r3 `rgb(21,128,61)`/`rgb(220,38,38)`/`rgb(18,28,38)` |
| V10 | Guard FITUR-BARU + cache + console | `/reports/daily` tab Rekap Harian + incognito refresh A-2 | **Tidak ada** badge/teks "Seimbang" di riwayat (FITUR-BARU tetap backlog); bundle aktif `index-D0FRvC0C.js`; tidak ada error console merah; angka & data tidak berubah dibanding sebelum sesi (hanya token/copy presentasi) | [~] badge "Seimbang" 0 (`count=0`); bundle `index-D0FRvC0C.js` cocok; **console belum 100% bersih: 3 log error HTTP 400 pra-ada F-DEV1** dari `reports-daily.tsx:107-111` (`order_items.nama_produk` tidak ada; git blame `1b65485` G8h T3 11 Des, di luar scope Q1) - lihat `device/temuan-F-DEV1-console-400.md` |

**Bukti otomatis pendukung (staging, sudah lulus):**
- RED: `docs/evidence/gap-visual-kritis/red-run/` (39 assertion: 4 PASS / 35 FAIL vs bundle
  pra-implementasi `index-D_nHq2_U.js`; GS-V0 hash cocok; screenshot BEFORE 3 route).
- GREEN: `docs/evidence/gap-visual-kritis/green-run/hasil-green.json` - **39/39 lulus, 0 FAIL**
  vs bundle `index-D0FRvC0C.js` (GS-V1-V14 orders-detail, GS-V15-V24 tab-piutang-ump,
  GS-V25-V33 tab-rekap-harian termasuk guard absensi badge Seimbang).
- Device HP: `docs/evidence/gap-visual-kritis/device/hasil-device.json` (raw 17 checks:
  15 lulus; flag V7 = false-negative script; V10b = F-DEV1 pra-ada) + 9 screenshot
  `CEK-D*.png` + `device/README.md` + `device/temuan-F-DEV1-console-400.md`.
- Regresi: `tests/g8f2-sweep-tahap-c.spec.ts` 27/27; `scripts/probe-guard-publik-m1x.mjs`
  10/10; `scripts/smoke-tahap-c-ringan.mjs` 18/18; 10 suite hijau pasca #133
  (beranda, pengaturan, billing, g1, m1-auth, m1-extended, onboarding-jenis, m8-t10, m8, m8-p1).
- Angka kanonik CI `49939329430`: pgTAP `Files=32, Tests=942`; Vitest `548 passed (76 file)`.
- Review MERGE: `docs/evidence/gap-visual-kritis/review.json` (CEK1-CEK10).
- Screenshot AFTER desktop+HP: `docs/evidence/gap-visual-kritis/screenshots/`.

## Temuan terbuka F-DEV1 (prasyarat keputusan founder)

- Console `/reports/daily` tab **Piutang & UMP** mencatat 3x HTTP 400 dari query
  `produkPiutang` di `apps/web/src/routes/reports-daily.tsx:107-111` yang memilih kolom
  `order_items.nama_produk,subtotal` yang tidak ada (PostgREST `42703`). PRA-ADA (commit
  `1b65485`, G8h T3 11 Des), di luar scope Q1 3 route. Dampak: info nama produk item
  piutang fallback `Order #<nomor>`. Belum diperbaiki (stop condition scope).
- Keputusan founder diperlukan sebelum production gate T7: **(a)** perbaiki dulu lewat
  cycle terpisah RED-first, atau **(b)** ACC production T7 dengan catatan temuan pra-ada
  di luar scope.

**Sign-off founder (setelah selesai):**
- [ ] Semua V1-V10 di atas OK (catat catatan/keluhan bila ada) - V10 menunggu keputusan F-DEV1
- [ ] **"ACC production T7"** diberikan eksplisit -> agent dispatch `production.yml`
      (environment production, approval founder) + health + smoke produksi area terdampak
      + tag `gap-visual-kritis-production-v1` **SEBELUM** commit docs penutup produksi (#75).

**Rollback target produksi:** Worker Version ID saat ini
`6ade1e37-8f55-4859-9c1c-9f06a9609afd` (bundle produksi `index-CW0VtQ-J.js`, G8f-2 Tahap C
+ audit Fase 2, 16 Des 2026). T7 = **nol migrasi DB** (rollback Worker via
`wrangler versions rollback`). Go-Publish tetap gate Track D terpisah.
