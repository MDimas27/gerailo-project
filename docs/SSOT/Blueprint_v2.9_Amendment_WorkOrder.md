# Blueprint v2.9 — Amendemen Work Order (Fase 7)

> **Amendemen tertulis dari Blueprint Gerailo v2.8** — memasukkan **Work Order (Jasa/Proyek) ke MVP publish** (Opsi B: *Expand MVP Scope*).
> **Status: ACC FOUNDER — 19 Desember 2026** (keputusan founder dikunci di gate PREP; dokumen ini adalah amendemen resmi SSoT).
> Dokumen induk: `docs/SSOT/Gerailo_Blueprint.md` (**v2.8 → v2.9**, changelog v2.9).
> Konsekuensi jadwal: Go-Publish ditunda **+3–5 cycle ECC (~2–3 bulan)** — ACCEPTED founder.
> Prasyarat berikutnya: **Technical Spec Work Order** → `/ecc-prep` → PLAN → EXECUTE. Dokumen ini **belum** mengubah kode/migrasi/DB; semua detail implementasi ditetapkan technical spec lalu migrasi (MIGRASI = SSoT).

## 1. Keputusan Founder (19 Des 2026 — mengikat)

| # | Area | Keputusan |
|---|---|---|
| 1 | Blueprint v2.9 Amendment | **ACC** — finalisasi & commit ke `docs/SSOT/Blueprint_v2.9_Amendment_WorkOrder.md` + changelog v2.9 di dokumen induk; sinkron dokumen terkait |
| 2 | Tabel `work_orders` | **Tabel baru** (dipisah dari `orders`) |
| 3 | Urutan migrasi | **Dependensi `business_members` → `work_order_core`** (`business_members` dibuat lebih dulu karena FK `work_orders.assigned_technician_id`; lihat catatan penomoran file di §10) |
| 4 | Public token `/t/{token}` | **`nomor` (#WRK-XXXX) + `share_token`** + RPC **`get_public_work_order`** (masking / rate-limit / `no-store`) |
| 5 | COA & Jurnal Tj1–Tj5 | Memakai **`5-5010` HPP Jasa**, **`6-6020` Biaya Tenaga**, **`2-2020` Utang Supplier** — perluasan whitelist via **`_journal_event`** (tanpa akun COA baru) |
| 6 | Revenue Actor | **Owner review → `mark completed`** (teknisi hanya `in_progress → completed`; pengakuan pendapatan dipicu aksi final Owner/Admin setelah review) |
| 7 | RLS Matrix | **Teknisi**: `SELECT/UPDATE` work order sendiri (progres/catatan); **DENY** `journal_*`, `payments`, `work_payments`, `expenses`, `accounts`, products/HPP, work order lain |
| 8 | Payment Model | **Single source `work_payments`** (atomic RPC); `dp_received`/`payment_status` di `work_orders` = **cache only** (update via RPC/trigger) |
| 9 | Scope Layar | **IN**: Mode Switcher `/orders`, Detail & Update Progres, Pelacakan Publik `/t/{token}`, Selesai & Serah Terima. **BACKLOG**: Katalog Layanan Publik, Detail Layanan Quick-Brief |
| 10 | Landing v4 Copy | Biarkan **"Segera hadir"** untuk Work Mode **sampai deploy produksi Work Order** (perubahan copy menyusul dengan ACC tersendiri) |

## 2. Prinsip & batas scope

| Prinsip | Keputusan |
|---|---|
| Satu aplikasi | PWA Gerailo tunggal; UI menyesuaikan role (Owner/Admin vs Teknisi); tidak ada app/repo terpisah |
| Satu mesin keuangan | Jurnal double-entry yang sama dengan Order Mode (bukan modul akuntansi terpisah) |
| Satu pelanggan | Memakai sistem pelanggan existing (`customers`) |
| RLS multi-role | `business_members` + RLS berbasis `business_id`; deny-by-default |
| Scope MVP publish | Scheduling manual → field ops (foto/checklist) → progress tracking → completion proof → template WA → jurnal jasa |
| Di luar scope (bukan fitur fase ini) | Auto-assign, kalender grid bulanan/mingguan, recurring, GPS/live tracking, full offline sync, tanda tangan digital, payroll, stok gudang rumit, Katalog Layanan Publik, Detail Layanan Quick-Brief |
| Copy Landing v4 | "Segera hadir" Work Mode dipertahankan sampai deploy produksi Work Order (keputusan #10) |

## 3. Data Model (target Fase 7 — detail final di technical spec + migrasi)

> Tabel `work_orders` adalah **tabel BARU** (bukan perubahan tabel existing). Semua tabel usaha memiliki `business_id` + RLS deny-by-default; uang = **BIGINT rupiah**.

| Tabel | Kolom kunci | Catatan |
|---|---|---|
| `business_members` | `business_id`, `user_id`, `role` (`owner`/`admin`/`technician`), `invited_at`, `accepted_at` | Unik per (`business_id`,`user_id`); owner existing di-backfill dari `businesses.owner_id`; undangan/acceptance detail di technical spec |
| `work_orders` (baru) | `id`, `business_id`, `customer_id`, `nomor`, `share_token`, `status` (`survey`/`scheduled`/`in_progress`/`completed`), `title`, `description`, `location`, `pic_name`, `pic_phone`, `assigned_technician_id` → `business_members`, `target_date`, `target_time`, `estimated_total` BIGINT, `dp_received` BIGINT (cache), `payment_status` (`unpaid`/`dp_received`/`pending`/`paid`; cache), `material_cost` BIGINT, `technician_fee` BIGINT, `received_by` (nama penerima), `received_at` (stempel waktu serah terima), `created_by`, `created_at`, `updated_at` | `nomor` format tampil `#WRK-XXXX` (unik per usaha, dibuat DB); `share_token` acak ≥128-bit unik; kolom metadata serah terima/review detail final technical spec |
| `work_checklists` | `id`, `work_order_id`, `title`, `is_custom` boolean, `order_index`, `is_done`, `done_at`, `done_by` | Checklist dinamis per work order (item kustom diizinkan) |
| `work_photos` | `id`, `work_order_id`, `type` (`before`/`progress`/`after`), `storage_path`, `caption`, `uploaded_by`, `uploaded_at` | Bucket privat terpisah (technical spec); kompresi di browser; foto `after` minimal 1 wajib sebelum penyelesaian |
| `work_payments` | `id`, `work_order_id`, `type` (`dp`/`payment`), `amount` BIGINT, `method`, `received_at`, `recorded_by` | **Single source of truth** pembayaran Work Order; DP/pelunasan atomik via RPC |

## 4. Status flow, pembayaran & completion proof

### 4.1 Empat status utama berurutan (stepper)

| Urutan | Status (enum) | Label UI | Aktor transisi & aksi |
|---|---|---|---|
| 1 | `survey` | Survei & Penawaran | Owner/Admin membuat work order, penawaran/estimasi, kirim WA PENAWARAN |
| 2 | `scheduled` | Dijadwalkan | Owner/Admin assign teknisi manual (dropdown Teknisi Bertugas) + `target_date`/`target_time`, kirim WA DIJADWALKAN |
| 3 | `in_progress` | Dikerjakan | Teknisi (checklist, foto progres opsional, update catatan/progres) |
| 4 | `completed` | Selesai & Serah Terima | Teknisi melengkapi bukti (checklist, foto `after` ≥1, nama penerima) — transisi teknisi dibatasi hanya `in_progress → completed`; **Owner/Admin melakukan review lalu `mark completed` final** |

- **Revenue actor (keputusan #6):** pengakuan pendapatan (Tj2/Tj3) **hanya** dipicu oleh aksi final **Owner/Admin** (`mark completed`) setelah review bukti. Mekanisme teknis wajib memastikan pembaruan bukti/status oleh teknisi tidak memposting jurnal sebelum review Owner (detail field/aksi ditetapkan technical spec).
- **Tunda/Reschedule & Koreksi mundur:** tersedia untuk Owner/Admin (tombol Tunda/Reschedule mengubah jadwal; Koreksi mundur untuk salah klik) — transisi & konsekuensi jurnal ditetapkan technical spec; bila `completed` dikoreksi mundur, jurnal Tj2/Tj3 wajib direversi (jurnal immutable, koreksi = entri reversi).
- **Sub-status fleksibel:** checklist pekerjaan dinamis (`work_checklists`), bisa centang/tambah item kustom.

### 4.2 Status pembayaran (terpisah dari progres kerja)

| Enum `payment_status` | Label UI | Arti |
|---|---|---|
| `unpaid` | Belum Bayar | Belum ada pembayaran tercatat |
| `dp_received` | DP Masuk | DP tercatat di `work_payments` |
| `pending` | Bayar Nanti | Pembayaran ditunda/kesepakatan bayar nanti |
| `paid` | Lunas | Sisa tagihan selesai |

`work_payments` = satu-satunya sumber kebenaran; `dp_received` dan `payment_status` di `work_orders` hanya **cache** yang diperbarui via RPC/trigger atomik (keputusan #8).

### 4.3 Completion proof

- **Foto:** `after` wajib minimal 1 sebelum penyelesaian; `before` sangat disarankan/opsional; `progress` opsional.
- **Checklist:** rekap item checklist selesai otomatis tampil di halaman serah terima.
- **Tanpa tanda tangan digital:** cukup **Nama Penerima** + **stempel waktu serah terima**.
- **Tanpa GPS/offline-first:** alamat cukup teks + tombol buka Maps/WA; foto dikompresi di browser sebelum unggah.

## 5. Public Tracking & Token (keputusan #4)

- `work_orders.nomor` (format tampil `#WRK-XXXX`) + `work_orders.share_token` (acak ≥128-bit, unik).
- RPC **`get_public_work_order(p_token)`** — `SECURITY DEFINER` pin `search_path`; whitelist field aman; **masking PII** (kontak PIC/telepon tidak penuh); TANPA HPP/internal keuangan; token salah = 404 parity (tidak mengungkap keberadaan).
- Endpoint Worker publik: **rate limit + `no-store`**; token tidak di-log penuh; service worker tidak cache `/t/*`.
- Route SPA publik: **`/t/{token}`** (Pelacakan Publik; technical spec menetapkan mekanisme resolusi token order vs work order tanpa kebocoran eksistensi).

## 6. Jurnal & Akuntansi (keputusan #5)

**Prinsip:** satu mesin jurnal double-entry; jurnal immutable; debit = kredit ganda (assertion RPC + trigger DEFERRED); posting hanya via pipeline `post_journal` / `_journal_event` (whitelist diperluas untuk kejadian Tj1–Tj5); dilarang menyalin logika `_post_payment`. **Tidak ada akun COA baru** — pemetaan memakai akun existing.

| Kode COA | Nama (sesuai ACCOUNTING-RULES) | Pemakaian Work Order |
|---|---|---|
| 5-5010 | HPP | **HPP Jasa** |
| 6-6020 | Beban bahan baku / produksi | **Biaya Tenaga** |
| 2-2020 | Utang supplier | **Utang Supplier** |
| 1-1010 / 1-1020 | Kas / Bank | Kas/Bank |
| 1-1030 | Piutang usaha | Piutang usaha |
| 2-2010 | Uang muka pelanggan | UMP (DP) |
| 4-4010 | Pendapatan penjualan | Pendapatan Jasa |
| 1-1040 | Persediaan barang | Persediaan Material |

| Event | Kejadian | Debit | Kredit |
|---|---|---|---|
| Tj1 | DP Diterima (Work Order) | Kas/Bank | Uang Muka Pelanggan (2-2010) |
| Tj2 | Selesai & Serah Terima: Revenue (dipicu Owner `mark completed` final) | UMP (2-2010) + Piutang (1-1030) | Pendapatan Jasa (4-4010) |
| Tj3 | Selesai & Serah Terima: HPP Jasa | HPP Jasa (5-5010) | Persediaan Material (1-1040) / Biaya Tenaga (6-6020) |
| Tj4 | Pelunasan Diterima | Kas/Bank | Piutang Usaha (1-1030) |
| Tj5 | Biaya Operasional (material, upah teknisi) | HPP Jasa (5-5010) / Beban Operasional (6-6040) | Kas/Bank / Utang Supplier (2-2020) |

- **Pengakuan pendapatan:** HANYA saat status `completed` final (Owner review → `mark completed`); DP bukan pendapatan (mengendap di UMP 2-2010). Order Mode tetap mengikuti aturan existing (pendapatan saat `DIKIRIM`).
- **HPP Jasa** = `material_cost` + `technician_fee` (input per work order) — tanpa payroll/stok gudang rumit.
- Perluasan whitelist kejadian di `_journal_event`/`post_journal` wajib lewat migrasi + golden test seimbang; mapping debit/kredit final dan guard transisi ditetapkan technical spec.

## 7. Template WA Jasa

Seluruh tautan mengarah ke pelacakan publik `/t/{token}`; template mengikuti pola template WA existing (tanpa PII berlebih, tanpa angka karangan):

| Template | Trigger | Isi utama & link |
|---|---|---|
| DIJADWALKAN | Status → `scheduled` | Konfirmasi jadwal kunjungan + nama teknisi + link pelacakan (`/t/{token}`) |
| PENAWARAN / ACC | Status `survey` + estimasi siap | Estimasi total biaya, estimasi durasi, permintaan DP untuk kunci jadwal (`/t/{token}`) |
| SEDANG DIKERJAKAN | Teknisi update checklist/foto | Update checklist selesai + pemberitahuan foto lapangan terbaru di link pelacakan (`/t/{token}`) |
| SELESAI & SERAH TERIMA (DIBUKTIKAN) | Status → `completed` final | Info pekerjaan rampung, bukti foto & nama penerima, info sisa tagihan/pelunasan (`/t/{token}`) |
| REMINDER (opsional) | H-1 jadwal teknisi / pengingat pelunasan setelah serah terima | Pengingat jadwal atau pelunasan (`/t/{token}`) |

## 8. RLS & Multi-Role (keputusan #7)

- Tabel anggota: `business_members` (`business_id`, `user_id`, `role`: `owner`/`admin`/`technician`, `invited_at`, `accepted_at`) — RLS berbasis `business_id`; deny-by-default; helper role memakai fungsi `SECURITY DEFINER` pin `search_path`.
- **Owner/Admin:** akses penuh semua pekerjaan, jadwal, keuangan/HPP, assign teknisi, jurnal.
- **Teknisi:** hanya work order yang di-assign kepadanya — `SELECT/UPDATE` `work_orders` sendiri (progres/catatan/checklist/foto); **DENY** `journal_*`, `payments`, `work_payments`, `expenses`, `accounts`, `products`/HPP, dan work order lain; menu Keuangan, Laba Rugi, HPP tidak tersedia.
- RLS adalah penegakan utama (bukan sekadar sembunyikan menu). Uji negatif lintas usaha + lintas role wajib ada di golden test implementasi.
- Usaha solo/owner turun langsung tidak wajib mengundang akun teknisi terpisah; owner existing di-backfill sebagai `owner`.

## 9. UI / UX Work Mode — Scope Layar (keputusan #9)

| Layar | Status | Ringkasan |
|---|---|---|
| Mode Switcher di halaman kelola pesanan (`/orders`) | **IN** | Segmen `Semua \| Produk \| Jasa & Proyek` (bukan aplikasi/menu terpisah) |
| Dashboard Seller/Owner | **IN** | Banner "Jadwal Hari Ini", filter 4 status kerja, tag nama teknisi di tiap kartu (belum perlu grafik workload) |
| Dashboard Teknisi | **IN** | Komponen daftar/detail pekerjaan yang sama, disaring untuk tugas miliknya; fokus lokasi, kontak PIC, checklist kerja, unggah foto |
| Detail & Update Progres (Seller & Teknisi) | **IN** | Stepper 4 status, assign teknisi, target date/time, penawaran, DP, checklist, foto, keuangan (Owner); teknisi fokus lokasi/PIC/checklist/foto |
| Pelacakan Publik (`/t/{token}`) | **IN** | Halaman publik pembeli memakai token work order; masking PII; status progres + bukti aman |
| Selesai & Serah Terima | **IN** | Foto after wajib ≥1, nama penerima, stempel waktu, rekap checklist selesai, sisa tagihan/pelunasan |
| Katalog Layanan Publik | **BACKLOG** | Tidak diimplementasi di fase ini |
| Detail Layanan Quick-Brief | **BACKLOG** | Tidak diimplementasi di fase ini |

- Acuan desain lokal (project aktif `9722280792257201400`): `design/stitch/detail_update_progres_pekerjaan` / `detail_progres_pekerjaan` (Detail & Update Progres), `design/stitch/pelacakan_pekerjaan_work_mode` (Pelacakan Publik), `design/stitch/pekerjaan_selesai_serah_terima` (Selesai & Serah Terima) — technical spec menetapkan acuan versi final; `design/stitch/katalog_layanan_work_mode` = BACKLOG. Data contoh desain bukan fixture test (no-fabrication); ikon Lucide only.
- Copy Landing v4 tetap memuat "Segera hadir" untuk Work Mode sampai deploy produksi Work Order (keputusan #10).

## 10. Migrasi & langkah berikutnya

- **Urutan dependensi (keputusan #3):** `business_members` dibuat lebih dulu daripada `work_order_core` (karena `work_orders.assigned_technician_id → business_members`).
  - *Catatan penomoran:* draft awal memakai nama `0034_work_order_core.sql` dan `0035_business_members.sql`; karena CLI Supabase menerapkan migrasi berurutan numerik dan dependensi FK mengharuskan `business_members` lebih dulu, penomoran file final mengikuti urutan aplikasi: **`0034_business_members.sql` → `0035_work_order_core.sql` → `0036_work_order_jurnal.sql`** (dependensi `business_members` → `work_order_core` tetap sesuai keputusan founder). Technical spec wajib mengonfirmasi.
- Migrasi bersifat **additive / forward-only** + `supabase gen types` (commit types pada commit yang sama); perluasan whitelist `_journal_event` untuk Tj1–Tj5 melalui migrasi jurnal + golden test; RLS policy baru backward-compatible untuk owner existing (backfill `business_members`).
- Penambahan status/enum/role baru (`work_orders.status`, `payment_status`, `business_members.role`) tercatat sah melalui amendemen v2.9 ini (memenuhi ketentuan ADR/HARD-RULES §2); nilai final enum & transisi ditetapkan technical spec.
- **Langkah berikutnya (wajib urut):** Technical Spec Work Order (payload RPC, kolom tabel lengkap, enum, RLS policy per tabel, golden test matrix + RED proof, phase breakdown: scheduling → field ops → progress → completion → template WA → jurnal, lane & kepemilikan file) → `/ecc-prep` → GATE ACC → PLAN → GATE PLAN ACC → EXECUTE serial (RED-first).
- **Guard wajib sesi implementasi nanti:** RLS negatif (teknisi vs keuangan/HPP/work order lain; lintas usaha 0 baris); jurnal seimbang ganda + immutable + reversi koreksi mundur; DP bukan pendapatan; pengakuan pendapatan hanya `completed` final Owner; token publik masking/rate-limit/no-store/404 parity; no-fabrication & PII masking template WA; evidence staging kanonik + CI 4/4; production deploy/tag terpisah dengan ACC & verify manual.
