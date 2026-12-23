# Verifikasi Manual Founder — Landing v4 Copy Work Mode Live (staging) di HP

> **Status: TERISI — agent-assisted device verification 23 Des 2026 via raw CDP 9223, 17/17 PASS.**
> HP `e8c955c3` · Chrome/159.0.8154.112 (`com.android.chrome`) · tab **incognito** (id `287`) ·
> anon tanpa sesi; SW/cache dibersihkan + reload; interaksi DOM via CDP (tanpa `adb shell input`/uiautomator).
> **Bukan verifikasi personal founder** — founder tetap meninjau & memutuskan ACC production.
> Staging bundle **`index-CFfQ0gfN.js`** · URL `https://gerailo-staging.mdimas-jobs.workers.dev/mulai`.
> Evidence: `docs/evidence/landing-v4-copy/device/hasil-device-verifikasi.json` + screenshot HP
> `device/V1-mulai-full-hp.png`, `device/CEK1-pilar-workmode-live-hp.png`,
> `device/CEK2-harga-pro-segera-hadir-hp.png`, `device/CEK2-harga-section-hp.png`,
> `device/CEK3-sesudah-tanpa-segera-hadir-hp.png`.
> Script: `scripts/device-verify-landing-copy.mjs`.

Fixture: halaman publik statis anonim (tanpa login/DB/data uji). Dasar: Blueprint v2.9 amendemen
Work Order keputusan #10 ("perubahan copy menyusul dengan ACC tersendiri") pasca Work Order
produksi 19 Des 2026; plan `plans/W4-LANDING-V4-COPY.md`.

| # | Cek | Harapan | Hasil |
|---|---|---|---|
| V0 | Bundle staging + buka `/mulai` anon (SW/cache dibersihkan, reload) | bundle `/assets/index-CFfQ0gfN.js`; path `/mulai` tanpa redirect | **[x] PASS** — `bundle=/assets/index-CFfQ0gfN.js`; `path=/mulai`; Chrome/159.0.8154.112 `com.android.chrome` |
| V1 | Copy Work Mode live pagewide | memuat "Pilar 3 • Operasional Rapi & Luwes", judul pilar 3, "pekerjaan jasa & proyek", `checklist`, `foto progres`, `bukti serah terima resmi`; klaim/numerik/nama terlarang absen (`Gratis selamanya`, `Gratis 100%`, `Tanpa kartu kredit`, `14 hari`, `Rp49.000`, `Rp39.000`, `Rp468.000`, `30 order`, `10 item`, `Mode Jasa`, `Garansi`, Bu Rena/Hendra/Nadia) | **[x] PASS** — jasaProyek=true, checklist=true, foto=true, serah=true; `bocor=0` |
| V1c | Badge "Segera hadir" hanya area harga | total `[data-landing="segera-hadir"]` = 2 (harga=2, Pilar 3=0, sesudah=0) | **[x] PASS** — `total=2 harga=2 pilar=0 sesudah=0` |
| V2 | Pilar 3 Work Mode live | 3 kartu pilar, 0 badge di `#pilar-solusi`, teks jasa & proyek + checklist + foto progres + serah terima | **[x] PASS** — `cards=3 badge=0 jasaProyek=true`; screenshot `CEK1-pilar-workmode-live-hp.png` |
| V3 | Baris Sesudah Kredibilitas & Operasional | 4 kolom sesudah, 0 badge "Segera hadir", copy `foto progres dan bukti serah terima` / `bukti serah terima` | **[x] PASS** — `count=4 badge=0`; screenshot `CEK3-sesudah-tanpa-segera-hadir-hp.png` |
| V4 | Fitur Pro Work Mode live | `li` = "Foto progres pengerjaan, bukti serah terima & multi-status" **tanpa** sufiks "Segera hadir" | **[x] PASS** — item persis sesuai; screenshot `CEK2-harga-pro-segera-hadir-hp.png` |
| V4b | Kartu harga Starter/Pro + CTA Pro | masing-masing tetap badge "Segera hadir"; CTA Pro button `aria-disabled=true` teks "Pro — Segera hadir" (non-link) | **[x] PASS** — `starterBadge=1 proBadge=1 cta="Pro — Segera hadir" tag=BUTTON aria=true` |
| V4c | Judul harga tanpa angka | "Harga & kuota: Segera hadir" (Starter) & "Harga & kapasitas: Segera hadir" (Pro) | **[x] PASS** — keduanya tampil; screenshot `CEK2-harga-section-hp.png` |
| V5 | Trust tidak diubah | `[data-landing="trust"]` tanpa "foto progres"; tetap "Contoh Alur" anonim | **[x] PASS** — trust 719 chars, `foto progres` absen |
| V5b | CTA/legal/anchor | hero → `/auth/register`, Masuk → `/auth/login`, footer `/privasi` + `/syarat`, anchor `#akar-masalah/#sebelum-sesudah/#pilar-solusi/#harga` ada | **[x] PASS** — semua sesuai |
| V6 | Guard ikon | Lucide `[data-icon]` ≥18, Material Symbols/ligatur 0 | **[x] PASS** — `icons=28 material=0/0 ligatur=0` |
| V7 | Static/no data & responsif HP | 0 request REST/RPC; `scrollWidth <= innerWidth+1` | **[x] PASS** — `restRpc=0`; `scrollW=406 innerW=406 h=807 dpr=3` |
| V8 | Kebersihan console/network | 0 console error, 0 page error, 0 bad response | **[x] PASS** — `console=0 page=0 bad=0` |

**Total: 17/17 assertion device PASS** (lihat `device/hasil-device-verifikasi.json`).

Catatan founder (opsional):

- ______________________________________________
- ______________________________________________

Setelah founder meninjau + **ACC PRODUCTION Landing v4 copy**: dispatch
`production.yml` → smoke produksi read-only `tests/landing-v4.spec.ts` vs bundle production →
**tag `landing-v4-copy-production-v1` SEBELUM commit docs penutup produksi (#75)**. Go-Publish
(Track D) tetap gate terpisah.
