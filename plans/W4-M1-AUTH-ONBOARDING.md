# W4-M1-AUTH-ONBOARDING — Phase 1 Auth & Onboarding (M1)

> W4-M1-AUTH-ONBOARDING.md · dibuat oleh /ecc-plan pada 15 Des 2026 · status: **DRAFT (MENUNGGU GATE PLAN)**

## 0. Keputusan pengikat sesi (dari ACC GATE PREP M1)

- **K1 [PREP]** — OTP menampilkan **email penuh** sesuai desain (`verifikasi_kode_otp_email`); masking tetap di katalog & `/t/:token`.
- **K2 [PREP]** — Teks desain dipakai apa adanya ("Buat Toko Gratis (30 Detik)", "Setup 30 Detik", "0% komisi transaksi", "Tanpa kartu kredit") **dengan flag**: PLAN menandai teks ini **butuh ACC founder sebelum produksi** (trial = 14 hari STARTER, bukan 30 detik; "0% komisi" & "tanpa kartu kredit" dinyatakan benar untuk onboarding).
- **K3 [PREP]** — Ruling menang atas desain bila bertentangan:
  - Q1 **Tombol Google TIDAK dibuat** (provider di luar wewenang; K2/K4 ACC PREP).
  - Q2 **Checkbox consent TIDAK pre-checked**; wajib aktif opt-in (`zod.literal(true)`), CEK11.
  - Q4 **Potong 3 elemen FITUR-BARU** dari empty state: kata **"Layanan"** (Work Mode §5.2), **"Muat Contoh Order untuk Belajar"** (sample order), tombol **Notifikasi** (`pusat_notifikasi`).
  - Q6 Material Symbols **tidak diadopsi**; Lucide only. Inter sudah di `@theme`; `font-display: swap`/memuat webfont = **micro-slice terpisah**.
  - Q7 Urutan 3 langkah empty state ikut desain **tanpa kata "Layanan"**.
  - Q8 `docs/STITCH-DESIGN.md` diperbarui sebagai **task docs** (M1.11).
- **Nol DB**: tidak ada migrasi/kolom/RPC/enum/RLS/jurnal. `businesses.metode_bayar` tetap tunggal; `create_business` satu-satunya jalur tulis usaha.
- **Onboarding Cepat 30 Detik tetap BACKLOG C**; wizard 3 langkah existing (profil → produk → opsional identitas → demo Smart Paste) **tidak direstruktur**.
- **Asumsi mapping ikon**: mapping Material→Lucide ditulis sebagai **tabel dokumentasi** di `docs/STITCH-DESIGN.md` (M1.11); **tidak membuat file runtime `src/lib/icon-map.ts`** (dead code — sesuai keputusan potong P7 PREP). Bila founder menghendaki file kode, tambahkan saat GATE PLAN.

## Tujuan sesi

Setelah sesi ini selesai, **staging** menampilkan 4 layar M1 (Masuk, Daftar, Verifikasi OTP, Beranda Toko Baru) yang sesuai `design/stitch/` lokal 15 Des + token `index.css`, memakai alur Supabase Auth yang sudah ada (OTP 6 digit via `signInWithOtp`/`verifyOtp`), consent PDP tetap wajib di registrasi (tidak pre-checked), tombol Google tidak ada, elemen FITUR-BARU dipotong, guard ikon Lucide berlaku seluruh `routes/`+`components/`, input bersama memakai token Stitch + label/error state. Produksi **belum** disentuh sampai founder ACC teks marketing (K2).

## Konteks yang dibaca

- [x] AGENTS.md · [x] docs/MODULES/M1-ONBOARDING.md · [x] skills/m1-onboarding/SKILL.md
- [x] rules/00-iron-rules.md · [x] rules/03-git-deploy-discipline.md
- [x] docs/DATA-MODEL.md (businesses/store_profiles — tanpa perubahan) · [x] docs/API-CONTRACTS.md (create_business, get_public_catalog — tanpa perubahan)
- [x] docs/ROADMAP.md · [x] plans/TEMPLATE-PLAN.md · [x] sop/SWARM-DISCIPLINE.md
- [x] LESSONS-LEARNED (#50–#124) · [x] docs/UI-UX.md §2 + §11
- [x] design/stitch/{halaman_masuk_login,halaman_daftar_akun_register,verifikasi_kode_otp_email,empty_state_toko_baru}/code.html (15 Des)
- [x] apps/web/src/routes/auth.tsx · onboarding.tsx · home.tsx · lib/auth.tsx · components/ui/input.tsx · components/header-toko.tsx · components/app-shell.tsx

## Baseline audit (fakta kode 15 Des)

- Rute auth sudah ada: `/auth/login`, `/auth/register` (komponen `AuthPage mode`), `/auth/callback`; OTP saat ini **satu halaman** (`stage: "email" | "code"`).
- `RequireAuth` hanya cek sesi; halaman selller masing-masing `Navigate to="/onboarding"` bila belum ada usaha (15 file); onboarding redirect `/` bila `onboarding_selesai`; halaman auth redirect `/` bila sudah ada sesi.
- Consent PDP saat ini dicek `butuhPersetujuan(setuju)` untuk **kedua mode** (login & register). Rencana: **hanya register** (M1-ONBOARDING.md:27), login tidak memblokir.
- `components/ui/input.tsx` = input polos token lama (`text-ink`, `placeholder:text-muted`, `focus:ring-primary-soft`), dipakai **11 file** (customers, customers-detail, laporan-shell, orders-detail, orders-new, paste-confirm, product-form, products, stock, stock-adjust, tab-rekap-harian).
- `components/ui/toast.tsx` tidak ada; `showToast` lokal katalog sudah state React (bukan scope K8).
- Guard ikon `apps/web/src/routes/katalog-icons.test.ts` hanya membaca `katalog-toko.tsx`.
- `apps/web/index.html` belum memuat webfont Inter (micro-slice terpisah; di luar sesi).
- Empty state saat ini: blok dashed "Langkah berikutnya" di `home.tsx` (hanya bila belum ada pesanan).
- Auth pages sudah memakai token Stitch sebagian (sweep G8f-2 Tahap B) → RED computed-style akan kecil; RED utama = **struktur/elemen baru**.

## Task berurutan (urutan beku)

| # | Task | Jenis | File utama | Commit | Selesai |
|---|---|---|---|---|---|
| 1 | **M1.1 K1 — AuthLayout + AuthHeader + AuthFooter**: shell `min-h-screen bg-background flex flex-col justify-between`, header logo + tautan Bantuan, footer trust badges ("Terenkripsi & aman · Dikelola tanpa password"). Test smoke GS baru ditulis dulu (MERAH vs bundle pra-sesi). | UI | `apps/web/src/components/auth/auth-layout.tsx` (baru), dipakai `routes/auth.tsx` | `M1: K1 AuthLayout + AuthHeader + AuthFooter` | [x] |
| 2 | **M1.2 K2 — AuthModeTabs**: tab "Masuk Toko | Daftar Baru" (aktif `bg-primary-container text-on-primary`, non-aktif `text-text-secondary`), `aria-current="page"`; dipakai Login+Register. | UI | `components/auth/auth-mode-tabs.tsx` (baru), `routes/auth.tsx` | `M1: K2 AuthModeTabs` | [x] |
| 3 | **M1.3 K3 — Login Screen** (`/auth/login`): hero badge "Akses Toko Terdaftar", h1 "Selamat Datang Kembali", card email, catatan "kode 6 digit… tanpa password", CTA "Kirim Kode Masuk (6 Digit)", divider, link "Buat Toko Gratis (30 Detik)" ke `/auth/register` (teks desain → flag K2). **Tanpa checkbox consent, tanpa tombol Google.** Handler `signInWithOtp` existing dipertahankan. | UI | `routes/auth.tsx`, `components/auth/*` | `M1: K3 Login screen` | [x] |
| 4 | **M1.4 K4 — Register Screen** (`/auth/register`): hero "Buka Toko Pertama • Setup 30 Detik", 3 pill nilai (Storefront "Katalog Rapi", Truck "Tracking Klien", Calculator "Hitung HPP"), form email, **checkbox consent tidak pre-checked** + link `/privasi` `/syarat` (wajib, `required` native + zod `literal(true)`), CTA "Daftar & Kirim Kode Verifikasi", teks desain "Tanpa kartu kredit • 0% komisi transaksi" (flag K2), link "Masuk di sini". **Tanpa tombol Google.** Handler `signInWithOtp(shouldCreateUser:true)` existing. | UI | `routes/auth.tsx`, `components/auth/*` | `M1: K4 Register screen` | [x] |
| 5 | **M1.5 K5 — OTP Verification** (`/auth/verify`, rute baru di `main.tsx`): 6 kotak `inputmode=numeric maxlength=1 h-12 rounded-xl`, auto-advance/auto-focus, paste 6 digit (hanya angka), email **penuh** (K1) dari `sessionStorage` (bukan URL), "Berlaku 10 menit", CTA "Verifikasi & Masuk ke Toko", timer resend 60 dtk ("Kirim ulang (00:xx)"), "Ubah Email" → `/auth/login`; tanpa `pending email` → redirect `/auth/login`. `verifyOtp({ type:"email" })` existing; sesi masuk → `tujuanSetelahMasuk`. | UI + helper | `routes/auth-verify.tsx` (baru), `lib/otp.ts` (baru), `main.tsx` | `M1: K5 OTP verification screen` | [x] |
| 6 | **M1.6 K6 — Auth Guards & Redirect**: helper murni `tujuanSetelahMasuk({ punyaUsaha, onboardingSelesai })` → `/onboarding` atau `/`; dipakai setelah verify & redirect halaman auth; `RequireAuth` tetap; tidak mengubah 15 redirect per-halaman existing. | logika UI | `lib/auth-redirect.ts` (baru), `routes/auth.tsx`, `routes/auth-verify.tsx` | `M1: K6 Auth guards redirect` | [x] |
| 7 | **M1.7 K7 — Input Polish & Error State**: `components/ui/input.tsx` → token Stitch eksak (`min-h-12 rounded-xl border-border bg-surface shadow-sm focus:bg-surface-bright text-on-surface placeholder:text-outline`), props `label`, `error` (aria-invalid + aria-describedby, border status-danger); dipakai Login/Register/OTP; pakai di 11 pemakai existing tanpa ubah API (backward-compatible). | UI shared | `components/ui/input.tsx`, `components/auth/*` | `M1: K7 Input polish + error state` | [x] |
| 8 | **M1.8 K8 — Guard Ikon Global**: helper detektor `lib/ikon-guard.ts` + unit test (fixture positif/negatif) lalu test pemindai **semua** `apps/web/src/**/*.tsx` (kecuali file test) menolak `material-symbols-outlined`, `\u00b7` literal di teks, `fa-*`, `.textContent =`. `katalog-icons.test.ts` tetap dipertahankan. | test + guard | `lib/ikon-guard.ts`, `lib/ikon-guard.test.ts` | `M1: K8 Guard ikon global` | [x] |
| 9 | **M1.9 K9 — Smoke Auth Flow**: Playwright `tests/m1-auth-smoke.spec.ts` (GS-M1-01…16, computed-style + absensi) memakai injeksi sesi staging (`scripts/smoke-sesi.mjs`, tanpa OTP otomatis); script `scripts/smoke-auth.mjs` (cek redirect & layar terautentikasi); **OTP nyata = founder-manual device** (dicatat di evidence). | test/smoke | `tests/m1-auth-smoke.spec.ts`, `scripts/smoke-auth.mjs` | `M1: K9 Smoke auth flow` | [x] |
| 10 | **M1.10 K10 — Review & Docs**: `/ecc-review` CEK1–CEK11 (termasuk **CEK11 consent gate**); `docs/evidence/m1/` (red-run, prep-visual, before, after, retest-results.json kanonik, review.json); update AGENTS + LESSONS; **tidak ada tag produksi** tanpa ACC teks marketing (K2). | docs/review | `docs/evidence/m1/*`, `AGENTS.md`, `LESSONS-LEARNED.md` | `M1: K10 Review docs` | [x] |
| 11 | **M1.11 K11 — Update STITCH-DESIGN.md**: peta layar baru 15 Des (4 layar M1 + `detail_produk_publik`, `pusat_notifikasi`, `keuangan_tab_*`, `konfirmasi_pesanan_ke_whatsapp`, `konfirmasi_selesai_update_keuangan`, `form_tambah_produk_layanan_hpp`, `detail_layanan_quick_brief_wa`, `detail_update_progres_pekerjaan`, `landing_page_v4_*`, `logo_splash_screen_gerailo`, `template_pesan_whatsapp_operasional`, dokumen `design_system.md`/`panduan_desain_ui_ux_*.md`/`gerailo_blueprint.md`) dengan klasifikasi (M1/backlog); **tabel mapping ikon Material→Lucide** (verification_user→BadgeCheck, arrow_forward→ArrowRight, mail→Mail, mark_email_read→MailCheck, lock→Lock, bolt→Zap, storefront→Store, local_shipping→Truck, calculate→Calculator, verified→BadgeCheck, check_circle→CheckCircle2, chevron_right→ChevronRight, dll.). | docs | `docs/STITCH-DESIGN.md` | `M1: K11 Update STITCH-DESIGN map` | [x] |

> Urutan beku: setiap task: **golden test MERAH** (unit/smoke sesuai matriks) → implement → HIJAU → commit atomik.
> Untuk task UI murni, RED proof = smoke GS-M1 baru dijalankan terhadap bundle staging **pra-sesi** (`index-D46-o4_2.js` / bundle staging saat itu) → elemen baru tidak ada ⇒ FAIL (pola CEK0 throw, LESSONS #115-1); catat lognya di `docs/evidence/m1/red-run/`.

## Golden test matrix (WAJIB — ditetapkan di fase PLAN)

| # | Test | Fixture (sumber dokumentasi) | Assert | RED proof | File |
|---|---|---|---|---|---|
| G1 | Schema email login/daftar | `docs/MODULES/M1-ONBOARDING.md:27` (consent wajib registrasi), `design/.../halaman_daftar_akun_register/code.html` | email kosong/invalid ditolak dengan pesan Indonesia; email valid lolos | `lib/auth-schema.ts` belum ada → test gagal `Cannot find module` | `apps/web/src/lib/auth-schema.test.ts` |
| G2 | Consent gate register (CEK11) | M1-ONBOARDING.md:27; `rules/00` PDP; `auth.tsx` implementasi lama | `registerSchema` menolak `privacyConsent:false` (`zod.literal(true)`); `butuhPersetujuan(false)===true`; **login tidak mewajibkan consent** | schema baru belum ada; assert `false` diterima = MERAH | `apps/web/src/lib/auth-schema.test.ts` |
| G3 | Redirect tujuan setelah masuk | `docs/MODULES/M1-ONBOARDING.md:14` ("wajib dilewati pengguna lama"), `docs/ROADMAP.md` DoD#9 | `{punyaUsaha:false}` → `/onboarding`; `{punyaUsaha:true,onboardingSelesai:false}` → `/onboarding`; `{true,true}` → `/` | `lib/auth-redirect.ts` belum ada | `apps/web/src/lib/auth-redirect.test.ts` |
| G4 | OTP helper (validasi/normalisasi/paste/timer) | `design/.../verifikasi_kode_otp_email/code.html` (6 kotak, "Berlaku 10 menit", "Kirim ulang (00:42)") | `normalisasiOtp("48-29 17x") === "482917"`; `otpLengkap` hanya 6 digit; `sisaDetikResend` 60→0, `bisaResend` true di 0; `otpSchema` tolak <6 & non-digit | `lib/otp.ts` belum ada | `apps/web/src/lib/otp.test.ts` |
| G5 | Detektor guard ikon/escape | `apps/web/src/routes/katalog-icons.test.ts` pola #122/#123; ruling #11 | detektor menandai `material-symbols-outlined` (positif), `\u00b7` literal di teks (positif), `fa-*` (positif), `.textContent =` (positif); file bersih (negatif) | `lib/ikon-guard.ts` belum ada | `apps/web/src/lib/ikon-guard.test.ts` |
| G6 | Pemindaian guard semua routes+components | ruling #11/#122; daftar file `apps/web/src/routes/*.tsx` + `components/**/*.tsx` (kecuali `*.test.*`) | 0 kemunculan 4 pola terlarang di seluruh file sumber (bukan hanya katalog) | file `routes/auth.tsx` fixture sementara? **Tidak** — RED dibuktikan oleh G5 (detektor) gagal lebih dulu, lalu G6 dijalankan setelah detektor ada | `apps/web/src/lib/ikon-guard-scan.test.ts` |
| G7 | Absensi Google OAuth | Keputusan K3/Q1 | 0 teks `Masuk dengan Akun Google` / `Daftar dengan Akun Google` / `signInWithOAuth` di routes+components auth | test baru jalan sebelum UI → saat ini teks belum ada? (test tidak boleh lulus sendiri: assert juga struktur baru ada = GS-M1) | `apps/web/src/lib/auth-absensi.test.ts` |
| GS-M1-01 | AuthModeTabs (Login) | `halaman_masuk_login/code.html` baris tab | tab aktif: bg `rgb(15,118,110)` (#0f766e), color `rgb(255,255,255)`; non-aktif color `rgb(102,112,133)`; container `border-radius 12px` | spesifikasi smoke dijalankan vs bundle pra-sesi → locator tab tidak ada ⇒ FAIL | `tests/m1-auth-smoke.spec.ts` |
| GS-M1-02 | Header/Footer shell auth | `halaman_masuk_login/code.html` + `verifikasi_kode_otp_email/code.html` | `header` ada logo teks Gerailo; footer trust badge berisi "Terenkripsi & aman" | bundle pra-sesi tidak punya | `tests/m1-auth-smoke.spec.ts` |
| GS-M1-03 | Login hero + CTA | `halaman_masuk_login/code.html` | badge "Akses Toko Terdaftar"; h1 "Selamat Datang Kembali" font-size `24px`, weight `800`, color `rgb(18,28,38)`; CTA "Kirim Kode Masuk (6 Digit)" height `48px`, bg `rgb(15,118,110)` | bundle pra-sesi | `tests/m1-auth-smoke.spec.ts` |
| GS-M1-04 | Register hero + pills + consent unchecked | `halaman_daftar_akun_register/code.html` | teks hero "Buka Toko Pertama"; pill "Katalog Rapi", "Tracking Klien", "Hitung HPP" (3); checkbox consent `checked === false` + `required`; CTA "Daftar & Kirim Kode Verifikasi" h-12 (48px) | bundle pra-sesi | `tests/m1-auth-smoke.spec.ts` |
| GS-M1-05 | Teks marketing desain + flag K2 | `halaman_masuk_login/code.html:..."Buat Toko Gratis (30 Detik)"`; register "Setup 30 Detik", "0% komisi transaksi", "Tanpa kartu kredit" | teks ada persis (sebelum founder mengubah teks) — **flag founder review tercatat di review.json** | bundle pra-sesi | `tests/m1-auth-smoke.spec.ts` |
| GS-M1-06 | OTP layout + email penuh | `verifikasi_kode_otp_email/code.html`; keputusan K1 | 6 input `inputmode=numeric maxlength=1` height `48px`, radius `12px`, grid 6 kolom; email terkirim tampil **penuh** (bukan `***`); "Berlaku 10 menit" | halaman `/auth/verify` belum ada → 404 | `tests/m1-auth-smoke.spec.ts` |
| GS-M1-07 | OTP interaksi (auto-advance/paste/timer) | design OTP + `lib/otp.ts` (G4) | isi 6 digit memindah fokus; paste `482917` mengisi 6 kotak; tombol verifikasi disabled sampai 6 digit; teks resend `Kirim ulang (00:` tampil | `/auth/verify` belum ada | `tests/m1-auth-smoke.spec.ts` |
| GS-M1-08 | Empty state hero + metrik nol | `empty_state_toko_baru/code.html` (keputusan K3: tanpa Layanan/Sample/Notifikasi) | hero bg `rgb(15,118,110)` color `rgb(255,255,255)`; badge "0/3 Langkah"; h1 "Mulai Rapikan Order & Laba Hari Ini"; 3 metrik: "Order Aktif" 0, "Omzet" Rp0, "Laba Bersih" Rp0 | bundle pra-sesi (home belum punya hero) | `tests/m1-auth-smoke.spec.ts` |
| GS-M1-09 | Empty state checklist (tanpa kata Layanan) | `empty_state_toko_baru/code.html` + Q7 | 3 item: "Tambah Produk Pertama" (TANPA "/ Layanan"), "Catat Order Pertama via Smart Paste", "Bagikan Link Katalog ke Bio / Status WA"; masing-masing ada ikon Lucide (`data-icon`) | bundle pra-sesi | `tests/m1-auth-smoke.spec.ts` |
| GS-M1-10 | Absensi elemen FITUR-BARU | Keputusan K3/Q4 | 0 teks "Layanan", 0 teks "Muat Contoh Order", 0 tombol `aria-label="Notifikasi"` di empty state | halaman pra-sesi belum punya empty-state baru → **catat sebagai guard RED bila elemen sempat ada**; dijalankan setelah GS-M1-08/09 | `tests/m1-auth-smoke.spec.ts` |
| GS-M1-11 | Komponen Input: label + error a11y | `design/...` field email + `rules/00` a11y; API baru K7 | `Input` dengan `label` merender `<label for>`; `error` → `aria-invalid="true"`, `aria-describedby`, border `status-danger`; tinggi `48px`, radius `12px` | `components/ui/input.tsx` belum punya props label/error | `tests/m1-auth-smoke.spec.ts` |
| GS-M1-12 | Redirect auth & guard | M1-ONBOARDING.md:14; keputusan K6 | tanpa sesi buka `/` → `/auth/login`; dengan sesi buka `/auth/login` → `/` (atau `/onboarding` bila belum setup); `/auth/verify` tanpa pending email → `/auth/login` | sebagian perilaku sudah ada; **assert `/auth/verify` + `tujuanSetelahMasuk`** = RED sampai K5/K6 | `tests/m1-auth-smoke.spec.ts` |

> Fixture diambil dari `design/stitch/*/code.html` (lokal, SSoT visual) + `docs/` — **bukan** dari implementasi.
> Nilai token diambil dari `design-tokens.json` / `apps/web/src/index.css @theme` (53 warna Material-3; `primary-container #0f766e`, `on-primary #ffffff`, `text-secondary #667085`, `on-surface #121c26`).

## Test pendukung

- **Negatif RLS**: tidak ada perubahan DB/policy — tidak ada test pgTAP baru; pgTAP tetap **Files=29, Tests=879**.
- **Edge**:
  - G1: email kosong, email invalid, email spasi.
  - G2: consent unchecked → submit ditolak native (`required`) + zod; consent checked → lolos.
  - G4: OTP <6 digit, huruf, paste campur non-digit, paste >6 digit dipotong 6, timer resend 0 dtk.
  - G7/GS-M1-10: absensi teks/elem terlarang (Google, Layanan, Sample Order, Notifikasi).
  - GS-M1-12: `/auth/verify` akses langsung tanpa pending email; user sudah login membuka `/auth/login`.
- **Regresi**: `components/ui/input.tsx` dipakai 11 file → wajib `pnpm lint/typecheck/build` hijau + smoke staging minimal 1 halaman pemakai Input (mis. `/orders`, `/products`, `/customers`) di `tests/m1-auth-smoke.spec.ts` (assert halaman termuat tanpa pageerror).

## Lane & kepemilikan berkas

| Lane | Agent | Boleh menulis | Serial/paralel | Gate |
|---|---|---|---|---|
| **Lane Suci — Kode UI/Auth** | agent ini (Execution Engineer) | `apps/web/src/routes/auth.tsx`, `apps/web/src/routes/auth-verify.tsx` (baru), `apps/web/src/components/auth/**` (baru), `apps/web/src/components/ui/input.tsx`, `apps/web/src/lib/auth-schema.ts`, `auth-redirect.ts`, `otp.ts`, `ikon-guard.ts` (baru), `apps/web/src/main.tsx` (rute), `apps/web/src/routes/home.tsx` (empty state) | **SERIAL** (1 penulis; tidak paralel dengan lane lain di file yang sama) | Golden MERAH → HIJAU → commit/ task |
| **Lane Aman — Test/Smoke** | agent ini (sub-langkah serial) | `apps/web/src/lib/*.test.ts`, `tests/m1-auth-smoke.spec.ts`, `scripts/smoke-auth.mjs` | Boleh ditulis lebih dulu (test-first) sebelum implementasinya; tidak menulis file kode produksi | RED proof tercatat |
| **Lane Aman — Dokumentasi** | agent ini | `docs/STITCH-DESIGN.md`, `docs/evidence/m1/**`, `plans/W4-M1-AUTH-ONBOARDING.md`, `AGENTS.md`, `LESSONS-LEARNED.md` | Boleh paralel (tidak menyentuh kode/DB) | Review |
| DB / migrasi / RPC / jurnal / RLS / logika uang | — | **NOL di sesi ini** (stop condition) | — | — |

> Tidak ada shared write antara Lane Suci dan Lane Dokumen. Satu task satu commit `M1: <task>`; commit terakhir docs/review.

## Definition of Done

- [ ] **Test hijau**: Vitest **≥ 504 + test baru** (target ≥ 524; angka final dicatat dari log CI); pgTAP tetap **29/879**; `pnpm lint` 0 error; `pnpm typecheck`; `pnpm build`; `pnpm check:mojibake`.
- [ ] **Golden test MERAH dulu**: log RED disimpan di `docs/evidence/m1/red-run/` (unit + smoke vs bundle pra-sesi).
- [ ] **Golden test HIJAU**: GS-M1-01…12 vs staging (bundle hasil CI staging); `--workers=1`; 0 FAIL (data-state dicatat jujur bila ada).
- [ ] **Regresi**: halaman pemakai `Input` (≥1) termuat tanpa pageerror; smoke katalog/M8 tidak berubah (tidak disentuh).
- [ ] **Verify manual founder ≤24 jam**: HP incognito + reload ×2 — alur Masuk → OTP (email penuh, 6 digit, resend) → consent register → Beranda Toko Baru; **OTP nyata founder-manual** (produksi masih magic-link default; lokal Mailpit).
- [ ] **Review MERGE**: `/ecc-review` CEK1–CEK11 (termasuk **CEK11 consent gate**: checkbox tidak pre-checked, zod literal true, submit tanpa consent ditolak).
- [ ] **Flag teks marketing K2** tercatat di `review.json` dan **menunggu ACC founder sebelum produksi**.
- [ ] **Evidence**: `docs/evidence/m1/` — `red-run/`, `prep-visual/`, `before/`, `after/`, `retest-results.json` (format kanonik), `review.json`, tanpa PII.
- [ ] **Provenance**: CI run, commit, bundle hash staging, Worker Version ID (source unchanged dicatat) — **tag produksi TIDAK dibuat di sesi ini** kecuali founder ACC teks marketing + verify.
- [ ] **Status AGENTS.md + LESSONS-LEARNED** diperbarui; `docs/STITCH-DESIGN.md` (K11) diperbarui.

## Risiko & mitigasi

| Risiko | Mitigasi |
|---|---|
| Merusak dinding auth (`signInWithOtp`/`verifyOtp` mati = aplikasi tidak bisa dipakai) | Handler auth tidak diubah logikanya (hanya diekstrak/dibungkus UI); smoke staging sebelum/sesudah; verify founder incognito + reload ×2 |
| `components/ui/input.tsx` dipakai 11 file — perubahan token memengaruhi halaman lain | API backward-compatible (props opsional); token Stitch eksak sesuai `index.css`; smoke minimal 1 halaman pemakai Input + build/typecheck; rollback = revert commit K7 |
| Scope creep dari elemen desain baru (Layanan, Sample Order, Notifikasi, Google, klaim marketing) | Potong tegas (K3/Q4); guard absensi GS-M1-07/10; teks marketing di-flag founder sebelum produksi |
| OTP tidak bisa diotomasi di staging (produksi magic-link default) | E2E OTP = founder-manual device; otomasi terbatas injeksi sesi + helper unit (G4) |
| Device menyajikan bundle lama (SW/cache — LESSONS #124) | Sebelum device test: reload via raw CDP (`scripts/device-cdp-reload.mjs`), incognito + refresh ×2 |
| RED overtake (CI auto-deploy staging saat test ditulis) | Smoke RED dijalankan vs bundle pra-sesi SEBELUM push UI (pola #115-1); log disimpan |
| Font Inter belum dimuat (gap global) | Di luar scope; dicatat micro-slice terpisah; jangan ubah `index.html` sesi ini |
| `plans/` lama merujuk LESSONS #121 (tidak ada) | Jangan renumber; entri baru = #125 |

## Rollback

- UI-only, tanpa DB: `git revert <commit>` per task; CI staging redeploy otomatis (tanpa migrasi, tanpa down-migration).
- Worker production tidak disentuh di sesi ini (tidak ada deploy produksi tanpa ACC teks marketing).

## Deviasi dari plan (diisi saat berjalan, dengan alasan)

- **Task ekstra M1 K9a (empty state toko baru)**: daftar 11 task tidak memuat implementasi layar `empty_state_toko_baru` padahal golden test GS-M1-08..10 mensyaratkannya → diimplementasi di `routes/home.tsx` (early return saat `!adaOrder`) dan dicatat sebagai deviasi.
- **K6 juga menyentuh `routes/onboarding.tsx`**: menandai `onboarding_selesai=true` saat step 3 selesai + redirect bila bisnis sudah ada — diperlukan agar `tujuanSetelahMasuk` tidak memaksa pengguna lama kembali ke wizard (kolom tidak pernah di-set true oleh alur lama).
- **Split halaman OTP**: `/auth/verify` (`auth-verify.tsx`) memakai pending email di `sessionStorage` (bukan URL); guard tanpa email → `/auth/login`.
- **Ikon trust footer auth** memakai Lucide `Lock` (Material Symbols tidak diadopsi — ruling #11).
- **Teks marketing desain** dipakai + komentar `// FOUNDER-REVIEW` → butuh ACC sebelum produksi (K2).
- **Spek smoke dikoreksi** pada GS-M1-11: border error diukur pada wrapper `<div>` (desain menaruh border di wrapper, bukan `<input>`).

## Hasil eksekusi (15 Des 2026)

- Staging: CI `49419222990` @ `695ce50` 4/4, bundle `index-R8-MHMBy.js`, Worker `44c33003-0052-48d0-a3ed-5e325811fbf7`.
- Vitest **524** (73 file; +20 dari 504), pgTAP **29/879** tetap; lint/typecheck/build/mojibake hijau.
- Smoke `tests/m1-auth-smoke.spec.ts`: **72/72 assertion PASS** (11 test); `scripts/smoke-auth.mjs` 4/4.
- RED: smoke 15/21 FAIL vs bundle pra-M1 `index-DBCTLfqT.js`; unit RED auth-schema/otp/ikon-guard tercatat.
- Review **MERGE** (`docs/evidence/m1/review.json`, CEK1–CEK11); **produksi belum** — menunggu ACC teks marketing + verify founder (OTP nyata manual).

## BACKLOG (temuan sesi ini yang di luar scope)

- **Onboarding Cepat 30 Detik** — BACKLOG C (pasca-checkpoint), tidak disentuh.
- **Google OAuth** — provider di luar wewenang agent (dashboard Supabase, founder).
- **Template email OTP 6 digit produksi** — dashboard Supabase (founder); produksi masih magic-link.
- **Pemuatan font Inter (font-display: swap / self-host)** — micro-slice terpisah (`index.html` dilarang disentuh sesi ini).
- **CEK-B7 / CTA WA buyer page** — cycle DB M8 terpisah (ruling Opsi 1).
- **Sample order untuk belajar** (dari `empty_state_toko_baru`) — FITUR-BARU, butuh keputusan blueprint/data.
- **Pusat notifikasi** (`pusat_notifikasi`) — FITUR-BARU/backlog; tidak diimplementasi.
- **K11 mapping runtime `icon-map.ts`** — tidak dibuat (dead code); mapping didokumentasikan di STITCH-DESIGN.
- **`font-currency-body` (tabular-nums)** — belum ada di `index.css`; gap kecil non-blokir.

---

## Ringkasan Plan

| Item | Detail |
|---|---|
| **Task total** | **11** (M1.1–M1.11: K1–K10 + K11 docs) — serial, 1 commit/task |
| **Golden test** | **19** (G1–G7 unit + GS-M1-01…12 smoke computed/absensi) + 1 regresi Input; semua MERAH dulu |
| **Lane** | Lane Suci serial (kode auth/UI, 1 penulis) · Lane Aman (test-first, docs) |
| **DB** | **NOL** migrasi/RPC/RLS/jurnal/enum; pgTAP tetap 29/879 |
| **Test target** | Vitest ≥ 504 + baru (target ≥ 524); lint/typecheck/build/mojibake hijau |
| **Basis visual** | `design/stitch/{halaman_masuk_login,halaman_daftar_akun_register,verifikasi_kode_otp_email,empty_state_toko_baru}/code.html` + `index.css @theme` |
| **Output produksi** | **Tidak ada** di sesi ini — staging saja; tag produksi menunggu ACC teks marketing (K2) + verify founder |
| **Evidence** | `docs/evidence/m1/` (red-run, prep-visual, before, after, retest-results.json, review.json) |

**GATE PLAN: MENUNGGU ACC**

Berhenti di sini. Tidak ada kode/migrasi/dokumen keputusan yang ditulis selain draft plan ini. Menunggu ACC founder (termasuk konfirmasi asumsi: mapping ikon hanya dokumentasi di STITCH-DESIGN tanpa file runtime `icon-map.ts`; dan teks marketing K2 tetap dipakai dengan gate ACC sebelum produksi) sebelum eksekusi M1.1–M1.11.
