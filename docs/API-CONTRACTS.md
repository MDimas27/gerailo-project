# API-CONTRACTS.md — Kontrak Antarmuka (Worker, RPC, Webhook)

> Prinsip pembagian (ADR-10): **operasi data = browser → supabase-js → PostgREST/RPC
> (RLS aktif)**; **rahasia & integrasi = Worker (Hono)**. Jangan memindahkan logika
> antara keduanya tanpa ADR — daftar ini adalah kontrak yang diuji.

## A. Worker (Hono) — `apps/worker`

| Route | Fungsi | Auth | Catatan |
|---|---|---|---|
| `GET /api/health` | Cek hidup untuk monitoring | publik | dipakai uptime check |
| `GET /api/public/order/:token` | Data halaman transaksi pembeli (M8) | publik + rate limit | panggil RPC `get_public_order`; respons hanya kolom aman; token tidak di-log penuh |
| `GET /api/public/order/:token/qris` | Signed URL QRIS seller (M8, opsional — ACC 1 Des) | publik + rate limit | RPC `get_public_qris` (path hanya bila `aktif`) → Worker `createSignedUrl` 10 menit (service_role hanya di Worker); nonaktif/hapus/token salah = **404 paritas**; `no-store` |
| `POST /api/public/order/:token/payment-report` | Lapor pembayaran dari buyer (M8 P1) | publik + rate limit ketat | RPC `add_payment_report` → status DILAPORKAN; TIDAK pernah mengubah transaksi |
| `GET /api/public/catalog/:slug` | Data katalog publik toko (M9) | publik + rate limit | RPC `get_public_catalog`; respons hanya produk aktif+tampil_katalog; slug tidak di-log penuh |
| `GET /api/public/work-order/:token` | Data pelacakan publik Work Order (Fase 7) | publik + rate limit 30/menit (ip+token) + `no-store` | token format `wrk_`+32 hex; RPC `get_public_work_order` (anon) → Worker menandatangani `photos[].storage_path` (`createSignedUrl` TTL **600 dtk** via service_role hanya di Worker) lalu **membuang `storage_path` mentah** (respons `photos:{type,caption,uploaded_at,url}`); token salah/rotasi = **404 JSON** `WORK_ORDER_TIDAK_DITEMUKAN` (paritas); limiter fallback in-memory **per isolate** (satu instance modul; uji batas memakai koneksi keep-alive — lihat LESSONS #148) |
| `POST /api/public/catalog/:slug/order-lead` | Form pemesanan dari katalog (M9 Fase 2) | publik + rate limit ketat + honeypot | RPC `add_order_lead` → order_leads (BARU); TIDAK pernah membuat order langsung |
| `POST /api/smart-paste` | Parser pola + matching katalog → hasil ekstraksi (TIDAK menyimpan) | JWT Supabase (Bearer) | verifikasi JWT via `supabase.auth.getUser()`; kuota parser pola tidak dibatasi |
| `POST /api/smart-paste/ai` | Fallback AI untuk kasus ambigu | JWT Supabase | NVIDIA NIM OpenAI-compatible: `LLM_API_KEY` = secret, `LLM_BASE_URL`/`LLM_MODEL` = vars; kuota + log via RPC `claim_ai_quota`/`log_parser_extraction` dengan JWT user + RLS (TANPA `service_role`); keluaran = JSON schema ketat (zod); 503 `AI_NOT_CONFIGURED` bila key/base kosong |
| `GET /api/admin/parser-metrics` | Metrik internal Smart Paste | JWT Supabase + allowlist `ADMIN_EMAILS` di Worker | agregat `ai_usage_logs` milik usaha founder via RLS; tanpa `teks_asli`; 403 bila email di luar allowlist atau `ADMIN_EMAILS` kosong |
| `POST /api/payments/midtrans/token` | Buat intent server-side + Snap token untuk order seller | JWT Supabase (Bearer) | `snapTokenRequestSchema`; nominal dari RPC `create_payment_intent`; `MIDTRANS_SERVER_KEY` hanya di Worker; respons memuat `token`, `redirect_url`, `client_key` publik, `provider_order_id`, `amount` string, `jenis`, `environment` |
| `POST /api/webhooks/payments/midtrans` | Webhook pembayaran Midtrans M4 | signature gateway (SHA512) | urutan wajib: log raw `UNVERIFIED` → verifikasi `MIDTRANS_SIGNATURE_SECRET_KEY` → `mark_payment_event_verified` → `apply_payment_event` via service_role; idempoten `(order_id,event_id)`; invalid=401, mismatch=422, duplikat=200; tidak percaya redirect browser |
| `POST /api/webhooks/payments` | Webhook Midtrans/Xendit (status pembayaran langganan) | signature gateway | verifikasi signature dulu; update `subscriptions` via service_role; idempotent (unique ref) |
| Cron (wrangler) `billing-daily` | Cek langganan expired → downgrade FREE | internal | service_role; log ke Sentry |

Kontrak umum Worker: validasi input pakai zod dari `packages/shared`; error JSON
`{ error: "KODE", detail? }` (M3); TANPA kunci rahasia di log; `VITE_*` tidak relevan di sini.
Web memakai `VITE_WORKER_URL` publik untuk memanggil Worker.

## B. RPC Postgres (dipanggil via supabase-js dari browser; RLS aktif)

| RPC | Menjamin | Menggantikan |
|---|---|---|
| `create_business(p_nama, p_jenis, p_metode_bayar)` | Satu transaksi: usaha + seed 20 akun COA (19 + `4-4030` Pendapatan lain-lain, 0026) + app_settings; **0033** `p_jenis` whitelist 7 nilai `produk`/`jasa`/`campur` + legacy `makanan`/`fashion`/`kerajinan`/`lainnya` (`JENIS_USAHA_TIDAK_VALID` 22023); signature 3-arg tetap; update jenis via REST grant kolom 0002:19 | alur registrasi M1 + onboarding cepat 0033 (default `campur`) |
| `set_onboarding_step(p_business_id, p_step)` | SECURITY DEFINER pin `search_path`: set `businesses.onboarding_step` (0..2) + `onboarding_selesai=(p_step>=1)`; guard owner (`USAHA_TIDAK_DITEMUKAN` 42501); step invalid 22023; REVOKE public/anon/service_role; GRANT authenticated | onboarding step M1 extended (0030) |
| `create_product(p_business_id, p_nama, p_harga_jual, p_stok_min?, p_aliases?, p_stok_awal?, p_harga_beli?)` | Satu transaksi: produk + alias + movement MASUK stok awal; kuota paket dicek trigger; guard pemilik usaha | tambah produk M2 |
| `confirm_draft_order(p_items, p_ongkir, p_dp, p_nama, p_telepon, p_alamat?, p_catatan?, p_metode_bayar[]?, p_due_date?)` | SATU transaksi: dedup customer + order DRAFT + items; harga dari katalog server; klien DILARANG kirim harga/total; `p_metode_bayar` array unik maks. 4 dari TRANSFER/COD/QRIS/LAINNYA | konfirmasi Smart Paste M3 |
| `claim_ai_quota(p_model, p_tokens, p_skor, p_teks_asli?)` | Klaim kuota + log AI atomik; reset bulanan lazy `FOR UPDATE`; `AI_QUOTA_EXCEEDED` bila habis; teks asli hanya dengan consent | fallback AI M3 |
| `log_parser_extraction(p_skor, p_teks_asli?)` | Log ekstraksi pola tanpa kuota; teks asli hanya dengan consent | parser pola M3 |
| `mark_extraction_corrected(p_log_id)` | Tandai ekstraksi pernah dikoreksi user (metrik akurasi final); guard owner | koreksi Smart Paste M3 |
| `record_stock_move(p_product_id, p_type, p_qty, p_unit_price, p_reason, p_order_id?)` | Signature TETAP lean (tanpa parameter kas/utang); MASUK/PENYESUAIAN; MASUK berharga memperbarui `products.hpp_rata_rata` (half-up); MASUK tanpa harga tidak mengubah HPP; PENYESUAIAN wajib alasan (`ALASAN_WAJIB`, 22023) dan ditolak bila saldo < 0 (`STOK_TIDAK_CUKUP`, 22023); KELUAR dari klien = DITOLAK 42501 (hanya `ship_order`) | stok awal & pembelian M5 |
| `upsert_customer(p_nama, p_telepon, p_alamat?, p_catatan?)` | Satu transaksi: `normalize_telepon` server-side + insert pelanggan (M6); `TELEPON_TERDAFTAR` bila telepon sudah ada (termasuk arsip); guard owner; `aktif=true` default | tambah pelanggan M6 |
| `update_customer(p_customer_id, p_nama, p_telepon, p_alamat?, p_catatan?)` | Edit profil + telepon; `normalize_telepon`; `TELEPON_TERDAFTAR` bila tabrakan; guard owner | edit pelanggan M6 |
| `set_customer_aktif(p_customer_id, p_aktif)` | Arsip/reaktivasi (`aktif`); guard owner; **tidak** menyentuh order/jurnal/report | arsip pelanggan M6 |
| `hapus_customer(p_customer_id)` | Hapus keras HANYA pelanggan tanpa order; pelanggan ber-order ditolak FK `23503` (arahkan ke Arsipkan); guard owner | hapus pelanggan M6 |
| `create_sample_order()` | SECURITY DEFINER pin `search_path`: TANPA parameter, business dari `auth.uid()` (IDOR by construction); idempoten (return order `SAMPLE-001` bila ada, tanpa DELETE); buat `Contoh Produk` via `create_product` + order `DRAFT` via `create_manual_order` — **TANPA jurnal/stok/payment**; REVOKE public/anon/service_role; GRANT authenticated | contoh order untuk belajar M1 extended (0031) |
| `hapus_sample_order(p_order_id)` | Hapus HANYA order contoh `DRAFT` `SAMPLE-001` milik pemanggil tanpa payment/jurnal/stock movement (`HANYA_SAMPEL`/`SAMPEL_TIDAK_DAPAT_DIHAPUS` 22023; IDOR 42501); `order_items` cascade | hapus contoh order M1 extended (0031) |
| `create_manual_order(p_items, p_ongkir, p_dp, p_nama, p_telepon, p_alamat?, p_catatan?, p_metode_bayar[]?, p_due_date?)` | SATU transaksi: customer dedup + order DRAFT + items; `p_items` wajib `product_id, qty, harga_satuan` — harga manual HANYA lewat form `/orders/new`; product_id harus milik usaha; tanpa jurnal/payment/stok | order manual M4 |
| `confirm_order(p_order_id)` | DRAFT → DIKONFIRMASI; guard owner; tanpa jurnal | konfirmasi order M4 |
| `ship_order(p_order_id, p_kurir_nama?, p_nomor_resi?, p_biaya_kurir?)` | DIKONFIRMASI/DP_DITERIMA/SIAP_DIKIRIM → DIKIRIM + kurir/resi opsional; CEK STOK dulu — kurang = `STOK_TIDAK_CUKUP: <nama> — tersedia X, butuh Y` (22023), tanpa jurnal/movement parsial; satu transaksi: jurnal T2/T5/T6 + T3 HPP + T7 bila `p_biaya_kurir > 0` + movement KELUAR unik per order/produk | aksi "kirim" M4 |
| `receive_order(p_order_id)` | DIKIRIM lunas → SELESAI; sisa > 0 ditolak "MASIH ADA SISA — catat pelunasan dulu"; tanpa payment/jurnal baru; guard owner | terima pesanan buyer M4/M8 |
| `record_payment(p_order_id, p_jenis, p_jumlah, p_kanal, p_bukti_path?, p_biaya_gateway?)` | Catat DP/PELUNASAN/COD ke `payments`, hitung sisa di server, tolak overpay/transisi ilegal, update status; DP T1, pelunasan setelah kirim T4, COD tidak menambah jurnal di sini (T5/T6 dipost `ship_order`), `p_biaya_gateway > 0` → T12; auto-`SELESAI` saat lunas HANYA bila metode COD — pelunasan non-COD di `DIKIRIM` tetap `DIKIRIM`, selesai via `receive_order`; **order DRAFT ditolak** (`TRANSISI_TIDAK_VALID` 22023 — guard 0025, hazard G8c F4) | pembayaran M4/0025 |
| `create_payment_intent(p_order_id, p_jenis?, p_expiry_minutes?)` | JWT seller; hitung `amount` BIGINT dari total server-side dikurangi payments (DP dibatasi `orders.dp`); satu intent PENDING per order; `provider_order_id` dibuat server | Snap token M4 (arsip billing) |
| `log_payment_event(p_provider, p_event_id, p_payload, p_signature_status)` | **Worker/service_role only**; append-only raw notification dengan `provider + event_id` unik; duplikat = replay | webhook M4 (arsip billing) |
| `mark_payment_event_verified(p_event_id, p_signature_status)` | **Worker/service_role only**; tulis hasil verifikasi ke `payment_event_verifications` append-only; tidak mengubah payload raw | webhook M4 (arsip billing) |
| `apply_payment_event(p_event_id, p_provider_order_id, p_gross_amount, p_transaction_status, p_status_code, p_fraud_status?)` | **Worker/service_role only**; cek verifikasi, amount == intent server, status sukses, legal transition, idempotensi; sukses memanggil `_post_payment` (bukan `record_payment`) | webhook M4 (arsip billing) |
| `cancel_order(p_order_id)` | DRAFT/DIKONFIRMASI/DP_DITERIMA/SIAP_DIKIRIM → BATAL; DIKIRIM/SELESAI/BATAL ditolak (pakai `gagal_kirim` untuk DIKIRIM); jurnal T1/T4/T7/T12 order dibatalkan lewat `_reverse_journal` T11 | batal pra-kirim M4 |
| `gagal_kirim(p_order_id)` | DIKIRIM → BATAL; guard owner + status; reversi jurnal T2/T3 (+T4/T5/T6/T7 yang relevan) via `_reverse_journal`, `stock_movements` MASUK pengembalian per item yang punya KELUAR dengan `harga_beli` = snapshot KELUAR asli; T1/UMP tidak direversi (DP tetap liabilitas s/d refund/manual); pemanggilan kedua ditolak | kiriman gagal/retur M4 |
| `set_shipping(p_order_id, p_kurir, p_resi)` | Perbarui kurir/resi setelah kirim — tanpa jurnal | update resi M8 |
| `get_public_order(p_token)` | SECURITY DEFINER: hanya kolom aman (masking PII, tanpa HPP); token salah = kosong | halaman publik M8 |
| `get_public_qris(p_token)` | SECURITY DEFINER: `image_path` HANYA bila QR `aktif`; token salah/QR nonaktif = kosong (0 baris) | halaman publik M8 (QRIS) |
| `rotate_share_token(p_order_id)` | Token baru → link lama 404 | pencabutan akses M8 |
| `mark_ready(p_order_id)` | DIKONFIRMASI/DP_DITERIMA → SIAP_DIKIRIM; tanpa jurnal/stok | aksi "siap dikirim" M8 |
| `add_payment_report(p_token, p_jumlah, p_tanggal?, p_catatan, p_url_bukti?)` | SECURITY DEFINER by token → insert payment_reports (DILAPORKAN); TIDAK menulis payments/jurnal/status | lapor bayar buyer P1 |
| `resolve_payment_report(p_report_id, p_status)` | KONFIRMASI/DITOLAK; uang tetap dicatat via `record_payment` | konfirmasi laporan P1 |
| `get_public_catalog(p_slug)` | SECURITY DEFINER pin search_path: `{toko, produk[]}` — toko {nama_toko, logo_path, deskripsi, kontak, alamat_singkat, slug}; produk aktif+tampil_katalog (foto, nama, harga/promo, varian = LABEL, chip stok) — TANPA HPP/stok_min/alias/angka stok; slug salah/katalog mati = NULL | katalog publik M9 |
| `add_order_lead(p_slug, p_items, p_nama, p_telepon, p_alamat?, p_catatan?)` | SECURITY DEFINER by slug → insert order_leads; TIDAK menulis orders/payments/jurnal | form pemesanan Fase 2 |
| `convert_order_lead(p_lead_id)` | Dedup/buat customer + order DRAFT + items — satu transaksi, tanpa jurnal; lead → DIKONVERSI | inbox lead Fase 2 |
| `post_journal(p_business_id, p_kejadian, p_tanggal, p_order_id, p_reversi_dari_id, p_lines, p_keterangan?, p_work_order_id?)` | **INTERNAL** — REVOKE dari anon/authenticated/service_role; dipanggil RPC lain; assertion debit=kredit + constraint trigger DEFERRED + jurnal immutable; **keterangan ≤200**; **reversi tanpa keterangan → salin keterangan entri asli** (0025); overload 6-arg DROPPED; **0037: overload 7-arg DROPPED, arg ke-8 `p_work_order_id` default null**; whitelist kejadian **T1..T12 + T13 + T14 + Tj1..Tj5** (Tj* wajib `work_order_id` milik business, T* tanpa work_order_id); T0 tetap ditolak | mesin jurnal |

### Work Order — Fase 7 (migrasi `0034_business_members.sql` → `0035_work_order_core.sql` → `0036_work_order_field_ops.sql` → `0037_work_order_jurnal.sql`; ACC Blueprint v2.9 19 Des 2026)

| RPC | Menjamin | Menggantikan |
|---|---|---|
| `create_work_order(p_business_id, p_title, p_description, p_location, p_pic_name, p_pic_phone, p_customer_id, p_target_date, p_target_time, p_estimated_total, p_material_cost?, p_technician_fee?, p_checklist?)` | SECURITY DEFINER pin `search_path`; guard Owner/Admin; validasi zod-paralel (`VALIDASI_TIDAK_VALID` 22023); nomor `WRK-YYYYMMDD-###` (WIB) + token `wrk_`+32 hex via trigger; insert work order + checklist awal atomik; tanpa DP/jurnal | buat Work Order (0035) |
| `assign_technician(p_work_order_id, p_technician_member_id, p_target_date, p_target_time)` | Guard Owner/Admin; teknisi harus `business_members.role='technician'` milik usaha sama (`TEKNISI_TIDAK_VALID`); status `survey/scheduled` → `scheduled`; status `completed` ditolak | penugasan teknisi + jadwal (0035) |
| `rotate_work_share_token(p_work_order_id)` | Guard Owner/Admin; token baru `wrk_`+32 hex; token lama langsung 404 (paritas); respons text token | pencabutan tautan publik Work Order (0035) |
| `update_work_progress(p_work_order_id, p_status?, p_progress_note?, p_checklist?, p_photos?, p_target_date?, p_target_time?, p_payment_status?)` | Teknisi assigned ATAU Owner/Admin; teknisi hanya `scheduled→in_progress`/tetap, catatan ≤500, checklist add/rename/toggle/delete milik order, register metadata foto `{business_id}/{work_order_id}/{uuid}.{jpg|jpeg|png|webp}`; Owner/Admin `scheduled↔in_progress`, reschedule, `payment_status` ∈ {`pending`,`unpaid`} hanya bila total dibayar 0; **0037: koreksi mundur `completed→in_progress` (Owner/Admin) → reversal Tj2/Tj3 aktif via `post_journal` `p_reversi_dari_id` (guard `SUDAH_DIREVERSI`), `completed_at/by=NULL`, `proof_submitted_at` tetap**; `→completed` hanya lewat `mark_completed`; atomik penuh | update progres lapangan (0036/0037) |
| `submit_completion_proof(p_work_order_id, p_received_by, p_biaya_tambahan?)` | Teknisi assigned atau Owner/Admin; status wajib `in_progress`; belum pernah submit (`BUKTI_SUDAH_DIKIRIM`); wajib ≥1 foto `after` (`FOTO_AFTER_WAJIB`); `p_received_by` 1..120 (`NAMA_PENERIMA_WAJIB`); `p_biaya_tambahan[]` `{amount, beban_kode '5-5010'|'6-6040', sumber 'KAS'|'BANK'|'UTANG_SUPPLIER', keterangan?}` → insert `work_payments(type='expense')` + Tj5 per item; set `proof_submitted_at/by`, `received_by/at`; **status tetap `in_progress`** | pengajuan selesai oleh lapangan (0037) |
| `mark_completed(p_work_order_id)` | **Owner/Admin saja** (teknisi 42501); status `in_progress`; `proof_submitted_at` NOT NULL (`BUKTI_BELUM_DIKIRIM`); ≥1 foto `after`; belum ada Tj2/Tj3 aktif (`JURNAL_SUDAH_ADA`); posting **Tj2** (UMP `2-2010` senilai `dp_received` + Piutang `1-1030` `estimated_total-dp_received` / Pendapatan Jasa `4-4010` `estimated_total`) + **Tj3** bila `material_cost+technician_fee>0` (HPP Jasa `5-5010` / Persediaan `1-1040` + Biaya Tenaga `6-6020`); `journal_entries.work_order_id` terisi; set `status='completed'`, `completed_at/by`; satu transaksi | review & pengakuan revenue final (0037) |
| `record_work_payment(p_work_order_id, p_tipe, p_jumlah, p_sumber?, p_metode?, p_beban_kode?, p_keterangan?)` | Owner/Admin; `tipe ∈ dp|payment|expense`; `jumlah>0`; `keterangan≤200`; **`dp`**: status belum completed, sumber `KAS|BANK`, metode `TRANSFER|COD|QRIS|LAINNYA`, DP total ≤ total (`KELEBIHAN_BAYAR`), insert `work_payments(type='dp')` + **Tj1**; **`payment`**: status wajib completed (`BELUM_SELESAI`), jumlah ≤ sisa (`KELEBIHAN_BAYAR`), insert + **Tj4**; **`expense`**: `beban_kode ∈ 5-5010|6-6040` (`BEBAN_TIDAK_VALID`), `sumber ∈ KAS|BANK|UTANG_SUPPLIER` (`SUMBER_TIDAK_VALID`), insert expense (method null) + **Tj5**, TIDAK mengubah cache; refresh cache (`dp_received`=Σdp, `payment_status` paid bila Σ(dp+payment)≥total, dp_received bila >0, pending/unpaid dipertahankan) | single source pembayaran Work Order (0037) |
| `get_public_work_order(p_token)` | SECURITY DEFINER pin `search_path`; anon+authenticated; lookup `share_token`; whitelist `nomor,title,description,status,target_date,target_time,teknisi_nama,pic_name,pic_phone (masking _mask_telepon),estimated_total,sisa_tagihan,progress_note,proof_submitted_at,received_by,received_at,completed_at,checklist[],photos[{type,caption,uploaded_at,storage_path}]`; TANPA `location/material_cost/technician_fee/dp_received/jurnal`; token salah/rotasi = NULL (404 paritas); Worker mengganti `storage_path` → URL signed | pelacakan publik `/t/wrk_…` (0037) |

Catatan Work Order: helper internal `_journal_work_event(p_business_id, p_kejadian, p_tanggal, p_work_order_id, p_konteks, p_reversi_dari_id?, p_keterangan?)` (builder lines Tj1–Tj5 → `post_journal` 8-arg), `_work_reverse_entry` (mirror debit↔kredit + guard `SUDAH_DIREVERSI`), `_work_insert_expense`, `_work_refresh_payment_cache`, `_work_reverse_completion` — REVOKE dari public/anon/authenticated/service_role. Tabel `business_members` (0034) hanya dipakai Work Order; policy tabel existing tidak diubah. Teknisi DENY absolut `journal_*`, `payments`, `work_payments`, `expenses`/`accounts`, `products`/HPP, work order lain. Reversi koreksi mundur memakai `post_journal` `p_reversi_dari_id` (bukan helper `_reverse_journal` M4; tidak menyalin `_post_payment`).

### Pengeluaran — G8 (migrasi 0024; ACC founder 8 Des 2026, amendemen freeze)

| RPC | Menjamin | Menggantikan |
|---|---|---|
| `catat_pengeluaran(p_beban_kode, p_jumlah, p_sumber, p_tanggal, p_keterangan?)` | SECURITY DEFINER pin `search_path`; business **selalu** dari `auth.uid()` (IDOR by construction); whitelist beban `6-6010..6-6050` (`BEBAN_TIDAK_VALID` 22023 — C1 mapping 1:1 tanpa akun/enum baru) + sumber `KAS`→1-1010 / `BANK`→1-1020 (`SUMBER_TIDAK_VALID`), jumlah > 0 (`JUMLAH_TIDAK_VALID`); **keterangan teks ≤200** (`KETERANGAN_TIDAK_VALID`; trim; kosong→NULL; tersimpan di `journal_entries.keterangan` — 0025); posting HANYA via `post_journal` lines eksplisit **T9** (debit BEBAN, kredit Kas/Bank); grant `authenticated`, REVOKE public/anon/service_role; **overload 4-arg DROPPED** (panggilan 4-posisional tetap sah via default). Bukti foto/saldo tetap backlog | catat uang keluar G8/0025 |
| `reversi_pengeluaran(p_entry_id)` | Koreksi jurnal immutable: guard owner + `kejadian='T9'` + **belum pernah direversi** (`SUDAH_DIREVERSI` 22023 — `post_journal` TIDAK mencegah reversi ganda); mirror debit↔kredit via `post_journal` + `p_reversi_dari_id`; **keterangan asli ikut tersalin** (0025 — post_journal menyalin bila p_keterangan null); grant/revoke sama | koreksi salah catat G8/0025 |

### Pemasukan — 0026 (migrasi `0026_catat_uang_masuk.sql`; ACC founder 9 Des 2026, GATE PREP 5 ruling + GATE PLAN N1–N4)

| RPC | Menjamin | Menggantikan |
|---|---|---|
| `catat_pemasukan(p_kategori, p_jumlah, p_sumber, p_tanggal, p_keterangan?)` | SECURITY DEFINER pin `search_path`; business **selalu** dari `auth.uid()` (IDOR by construction); whitelist kategori jurnal **`PENJUALAN_TUNAI`→T14 kredit 4-4010 / `LAIN_LAIN`→T14 kredit 4-4030 / `TAMBAH_MODAL`→T13 kredit 3-3010** (`KATEGORI_TIDAK_VALID` 22023) + sumber `KAS`→1-1010 / `BANK`→1-1020 (`SUMBER_TIDAK_VALID`), jumlah > 0 (`JUMLAH_TIDAK_VALID`), keterangan ≤200 (`KETERANGAN_TIDAK_VALID`); posting HANYA via `post_journal` **lines eksplisit** (template `_journal_event` T13/T14 = CUT per ruling); grant `authenticated`, REVOKE public/anon/service_role; akun 4-4030 di-seed untuk usaha lama (backfill) + baru (`create_business` COA 20); **SSoT v2.4**: Penjualan Tunai = pengakuan langsung penjualan non-order (rules/01 §5 tetap untuk alur order) + caption stok tidak terpotong; chip "Pelunasan COD / DP" BUKAN jalur ini — pemilih pesanan memakai `record_payment` yang sudah ada | catat uang masuk 0026 |

Catatan N4 (0026): kartu "Uang Masuk" di halaman Keuangan = Σ arus kas masuk
(journal_lines Kas/Bank) — mencakup T14 **dan T13 Tambah Modal (financing)**;
angka kartu BUKAN pendapatan. Pendapatan (P&L bulanan `v_pnl_bulan`) memuat
4-4010/4-4020/4-4030; **rekap harian kolom "Penjualan" tetap 4-4010/4-4020**
(jujur, dideklarasikan; penyelarasan = backlog).

Catatan Gate #3: T8 tetap template manual internal `_journal_event('T8')` — UI jurnal
manual kelak mem-prefill qty/harga dari `stock_movements` MASUK terakhir dan wajib
menampilkan risiko divergensi ledger-vs-stok; `record_stock_move` tidak memposting T8
otomatis. T9 dikonfirmasi sebagai template beban operasional manual internal.

Aturan: operasi multi-tabel/atomik WAJIB jadi RPC baru (bukan N query dari klien).
Tambah RPC = migrasi baru + update daftar ini + golden test. RPC
`log_payment_event`, `mark_payment_event_verified`, dan `apply_payment_event`
hanya diizinkan untuk `service_role` di Worker; tabel `payment_intents`,
`payment_events`, `payment_event_verifications`, dan `payment_event_outcomes`
ditutup dari akses langsung (termasuk `service_role`).

### Billing — langganan (migrasi 0022 + 0023; ACC founder 4–6 Des 2026)

| RPC | Menjamin | Menggantikan |
|---|---|---|
| `is_app_admin()` | True hanya bila pemanggil ada di `app_admins` (SECURITY DEFINER, pin `search_path`); `app_admins` REVOKE dari klien | guard UI/API billing |
| `admin_aktifkan_langganan(p_business_id, p_status 'TRIAL'\|'AKTIF', p_durasi_hari 1–366, p_catatan?)` | Guard admin `42501`; durasi `22023`; business `P0002`; perpanjang = `greatest(berakhir, now())+durasi` (satu baris aktif — partial unique 0022); `dibuat_oleh` = admin | aktivasi manual kohort (soft, tanpa blokir) |
| `admin_daftar_pelanggan()` | Guard admin; daftar usaha + langganan aktif (tanpa PII owner) | daftar pelanggan `/admin/billing` |
| `trial_start()` — **TANPA parameter** (syarat pengikat ACC 6 Des) | Business **selalu** dari `auth.uid()` (IDOR tertutup by construction); hanya bila business **belum punya baris `subscriptions` apa pun**; insert STARTER/**TRIAL** 14 hari server-side (`now()`), `dibuat_oleh`=pemanggil; exception: `AUTH_DIBUTUHKAN 42501`, `BISNIS_TIDAK_ADA P0002`, `SUDAH_PUNYA_LANGGANAN P0002`; SECURITY DEFINER pin `search_path`; grant `authenticated`; **tidak menyentuh jurnal/core posting**; TRIAL→PAID = Track B (RPC 0022 utuh) | trial otomatis onboarding (DoD #5) |

## C. Akses tabel langsung dari browser (supabase-js, RLS)

- READ: products, product_variants, product_aliases, customers, orders, order_items,
  ai_usage_logs (milik usaha sendiri), payments, stock_movements, v_stock_balance,
  accounts (COA), journal_entries/journal_lines (hanya M7 laporan), subscriptions.
- INSERT sederhana: products/variants/aliases (soft-delete via UPDATE `aktif`; field
  katalog M9 — foto/deskripsi/kategori/harga_promo/tampil_katalog — juga UPDATE
  langsung). Untuk produk + alias + stok awal, pakai RPC `create_product` (atomik).
- DRAFT Smart Paste: TIDAK ada INSERT langsung ke customers/orders/order_items dari
  klien — semua lewat RPC `confirm_draft_order` (REVOKE tulis langsung di 0003).
- Order manual `/orders/new`: TIDAK ada INSERT langsung; semua lewat RPC
  `create_manual_order` (0006) karena GRANT tabel hanya SELECT. Bedanya dengan
  `confirm_draft_order`: `harga_satuan` dikirim klien HANYA di form manual ini.
- `customers` (M6): GRANT hanya SELECT; INSERT/UPDATE/DELETE HANYA lewat RPC
  `upsert_customer`/`update_customer`/`set_customer_aktif`/`hapus_customer`
  (dedup telepon server-side; arsip bukan hapus).
- UPDATE/DELETE langsung pada `orders`, `payments`, `journal_*` = DILARANG -
  hanya lewat RPC (REVOKE di migrasi). Laporan = SQL views `security_invoker`
  (`v_rekap_harian`, `v_pnl_bulan`, `v_arus_kas`, `v_piutang_ump`) +
  `v_saldo_akun` (0027 — Saldo Operasional: 2 baris Kas/Bank per usaha;
  `saldo bigint = Σ(debit − kredit)`; hero Total Saldo = Σ kedua akun,
  **termasuk T13 modal/financing per N4** — bukan angka pendapatan; ikon mata
  = toggle privasi semua angka saldo, pure UI). Sejak 0038 (`0038_wib_revoke`):
  `v_rekap_harian`/`v_arus_kas`/`v_pnl_bulan` berbasis tanggal/bulan **WIB**
  (`timezone('Asia/Jakarta', jl.tanggal)`; kolom/tipe tidak berubah; export CSV
  Worker memakai query `bulan=YYYY-MM`) dan `bank_accounts` di-REVOKE dari
  `public`/`anon`/`service_role`/`authenticated` → grant `authenticated`
  select/insert/update saja (baca buyer hanya via `get_public_order` definer).
- `journal_bukti` (0028 — Bukti Struk/Nota & Bukti Transfer): **TANPA RPC dan
  TANPA endpoint Worker** — lampiran via INSERT/DELETE tabel langsung dengan
  RLS owner (operasi sederhana tanpa atomisitas multi-tabel); storage upload/
  hapus ke bucket privat `bukti-transaksi` via supabase-js Storage (JWT owner,
  policy folder pertama = business_id milik owner, config bucket: 1 MB +
  jpeg/png/webp); viewing = `createSignedUrl(path, 600)` client-side (pola
  use-qris); nama file = UUID (N1); ganti = hapus object + baris + upload baru
  (unique per entry menegakkan). Signature `catat_pengeluaran`/`catat_pemasukan`
  TIDAK berubah — `return entry_id` dipakai untuk path.

## D. Web Share Target & PWA

- Route SPA `/share` menerima share teks dari WhatsApp via `GET /share?text=...` →
  prefill `/paste`; iOS/umum memakai textarea + clipboard/manual paste.
- Manifest + service worker di-generate vite-plugin-pwa; versi SW naik otomatis per build.

## E. Halaman publik pembeli (M8 — `/t/:token`)

- Route SPA publik (tanpa login) memanggil `GET /api/public/order/:token` → RPC
  `get_public_order`; SATU nomor pesanan untuk 3 tampilan (konfirmasi/bukti/kirim —
  docs/UI-UX.md §8).
- WAJIB: token ≥128-bit acak, rotasi via `rotate_share_token`, masking PII, label
  "terverifikasi" hanya setelah seller konfirmasi, TANPA HPP/harga beli, tanpa cache SW
  pada `/t/*`, rate limit (rules/00 §13). PDF (P1) = print CSS — satu sumber data.
- (P1) Buyer bisa melaporkan pembayaran via `POST /payment-report` → status buyer
  "Menunggu konfirmasi"; label terkonfirmasi tetap HANYA via `record_payment` seller.

## F. Katalog publik toko (M9 — `/toko/:slug`, ADR-12)

- Route SPA publik (tanpa login) memanggil `GET /api/public/catalog/:slug` → RPC
  `get_public_catalog(p_slug)` SECURITY DEFINER (pin `search_path`, pola 0019;
  guard `aktif + tampil_katalog + katalog_aktif` dievaluasi di dalam fungsi) —
  respons SATU-PANGGILAN `{toko, produk[]}`: `toko` = {nama_toko, logo_path,
  deskripsi_singkat, kontak, alamat_singkat, slug} (blok 01 Blueprint); `produk[]`
  = {id, nama, foto_paths (≤3), varian = LABEL saja (tanpa angka stok/qty),
  harga_jual, harga_promo, chip stok Tersedia/Menipis/Habis} (blok 02).
- 404 paritas: slug salah ATAU `katalog_aktif=false` → RPC NULL → Worker API balas
  **404 JSON**; halaman `/toko/*` = shell SPA **status 404 tanpa meta per-toko**
  (tanpa kebocoran eksistensi). Slug tidak di-log penuh.
- `og:image` server-side: Worker menyuntik og:title/og:description/og:image(logo
  bila ada)/og:url ke HTML `/toko/:slug` — semua nilai **ter-escape** (input
  hostil `<script>`/`>`/`"` = FAIL KERAS, test Vitest); tanpa logo → tanpa
  og:image. Rate limit 30/menit + `no-store` (pola QRIS/M8).
- Share WA + salin link + QR code di layar katalog seller; events PostHog
  `katalog_view{slug}` & `wa_click{slug, item_id}` (skema §9.1 SSoT, tanpa PII).
- Fase 1: tombol "Pesan via WhatsApp" → wa.me seller + teks terstruktur (format
  ter-cek golden parser #11) → masuk lewat Smart Paste (M3) — TANPA tulis publik.
- Fase 2 (bulan ke-2): form pemesanan → `POST .../order-lead` → `order_leads` (BARU) →
  seller konversi via `convert_order_lead` → order DRAFT M4 → link transaksi M8.
- WAJIB: hanya produk `aktif+tampil_katalog`, TANPA HPP/stok_min/stok angka, rate
  limit, tanpa cache SW untuk data katalog, `katalog_aktif=false` = 404 (rules/00 §14).
