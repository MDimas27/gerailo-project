# Lane Aman — GREEN Final (T5) — Refresh Smoke Katalog (3 spec, 86/86)

Tanggal: 17 Des 2026 · Staging: `https://gerailo-staging.mdimas-jobs.workers.dev`
Bundle staging live (HTTP + log build CI): **`index-C0Oasgmv.js`** (bukan hash produksi
`index-DgH3E2DH.js` — beda env build #56/#134).
Mode: `SMOKE_DESKTOP=1` (Chromium desktop viewport 390×844), serial `--workers=1`,
sesi staging fresh via `node scripts/smoke-sesi.mjs --env .env.staging --out <temp>`.
Fixture: bisnis `TEST-UI-*` staging (tanpa PII nyata); jurnal uji permanen **#99**
tidak dihapus; katalog-smoke restore profil/produk di `afterAll`.

## Hasil final (T5 — serial)

| Spec | Hasil | Waktu | Bukti |
|---|---|---|---|
| `tests/katalog-smoke.spec.ts` | **22/22 PASS, 0 FAIL** | 22.5 dtk | `katalog-smoke.log`, `katalog-smoke/retest-results.json`, screenshot |
| `tests/g8-smoke.spec.ts` | **42/42 PASS, 0 FAIL** | 1.2 mnt | `g8-smoke.log`, `g8-smoke/smoke-results.json`, screenshot |
| `tests/katalog-pelacakan-smoke.spec.ts` | **22/22 PASS, 0 FAIL** | 45.4 dtk | `katalog-pelacakan.log`, `katalog-pelacakan/smoke-results.json`, screenshot |
| **TOTAL** | **86/86 PASS, 0 FAIL** | — | `retest-results.json` (format kanonik `stamp`/`shotDir`/`results[]`; 86 hasil) |

Regresi aman (read-only / serial, sesi fresh):
- `scripts/probe-guard-publik-m1x.mjs` — **10/10 PASS, 0 FAIL** (`../staging/regresi-guard/`, log `../staging/regresi-guard.log`).
- `scripts/smoke-tahap-c-ringan.mjs` — **18/18 PASS, 0 FAIL** (`../staging/regresi-ringan/`, log `../staging/regresi-ringan.log`).

## Perubahan assert dan alasannya (jejak keputusan)

| Spec / CEK | Perubahan | Alasan dokumen/implementasi |
|---|---|---|
| katalog-smoke CEK3 | `h1` = `"Katalog Produk"` + nama toko `h2` + trust section `"Kenapa Berbelanja di ..."` + sticky CTA `"Chat Toko via WA"`; guard absence footer `"Katalog diterbitkan melalui"` | **OPSI i (ACC founder)**: footer dihapus G8i → assert diupdate mengikuti implementasi produksi (`g8i-production-v1` → `9ee5851`, 15 Des; `katalog-toko.tsx`) |
| katalog-smoke CEK5 | link `"Pesan via WA"`; teks WA `Pesanan dari katalog` + `Produk` + `Qty: 1` + `Sumber:` + `/toko/<slug>` | Label live G8h/G8i; format teks existing `katalog-wa.ts` (M9 doc) |
| g8-smoke CEK8 | badge `[data-g8h="p3-badge"]` → `"Jatuh Tempo Hari Ini"` (`badgeKondisiPiutang`); Tagih WA `a[data-g8h="p4-tagih"]` (1 piutang / 0 UMP); pengingat `a[data-wa="pengingat"]` (1 piutang / 0 UMP); Catat Lunas 0 UMP / 1 piutang | Mapping live `tab-piutang-ump.tsx` (G8h/G8i) + kondisi `row.piutang > 0n`; PII tetap di-mask (hanya flag) |
| katalog-pelacakan S3 | layout **1 kolom vertikal** HP, lebar kartu `358px` (`>=300px`) — bukan grid 2 kolom lama | **Deviasi beralasan (ACC founder T1/T4)**: desain aktif 15 Des `katalog_produk_publik/code.html` `.flex.flex-col.gap-space-md` + implementasi live konsisten |
| katalog-pelacakan S6 | regex guard rating `4.x` dibatasi token boundary `(?:^|\s)4[.,]\d(?:\s|$)` | Guard dipertahankan; G8i banner `"Order sebelum jam 14.00"` false-positive terhadap pola lama `4\.\d` |
| katalog-pelacakan S8 | label CTA `"Pesan via WA"` (teks WA single-item tetap) | Label live G8h/G8i; format `katalog-wa.ts` tetap |
| katalog-pelacakan S9 | trust section + sticky CTA `"Chat Toko via WA"`; footer/legal lama absence guard | **OPSI i (ACC founder)**: footer dihapus G8i → update mengikuti implementasi produksi |
| katalog-pelacakan S11 | tunggu konten `"Status terkini"` terlihat (`timeout 30 dtk`) menggantikan `waitForTimeout(1200)` | Konten async staging kadang >1.2 dtk (flaky); 5 label tahap tetap sama dan terbukti tampil |

**Guard negatif/privasi dipertahankan** (tidak dihapus): CEK0–CEK12 katalog-smoke
(anon 401, RPC publik tanpa HPP/stok_min, 404 parity, og escape, produk nonaktif,
katalog_aktif=false, QR/Unduh PNG, payments unchanged/restore), g8-smoke seluruh CEK0–37
(termasuk CEK10 overpay/kanal/DRAFT, CEK17 guard `catat_pemasukan`, CEK26 absensi halaman
publik, SEIMBANG absen), katalog-pelacakan S5/S6/S7/S10/S12–S20 (tanpa angka stok, tanpa
rating/terjual, tanpa keranjang, no-store API, masking PII, tanpa Estimasi, cetak, API
order no-store, trust/CTA).

## Catatan jujur

- Semua angka dari log run aktual; tidak ada klaim GREEN tanpa RED baseline T1
  (`../red-run/`).
- T1 menemukan S3 gagal lebih awal dari perkiraan (kartu 358px, 1 kolom vertikal) —
  desain aktif memang berubah ke 1 kolom; ACC T4 menyetujui update assert + alasan.
- T3: percobaan pertama `beforeAll` timeout 30 dtk saat launch Chromium (transient);
  rerun langsung 42/42 hijau — dicatat di laporan, bukan perubahan kode.
- T5: tiga spec dijalankan serial `--workers=1` pada bundle staging yang sama
  (`index-C0Oasgmv.js`); screenshot HP 390×844 + desktop 1366×900 di `../screenshots/`.
- Tidak ada perubahan aplikasi/DB/SSoT/desain/Worker/`vite.config.ts`/`main.tsx`.
- Jurnal uji staging dari g8-smoke permanen (#99, tidak dihapus); katalog-smoke
  merestorasi data fixture.
- Review: `../review.json` verdict **MERGE** (CEK1–CEK10).
