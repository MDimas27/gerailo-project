# Laporan Penutup — G8i K1–K14 (Fidelity Katalog Publik) — 15 Des 2026

**Verdict review**: MERGE (`docs/evidence/g8i/review.json`)
**Tag**: `g8i-production-v1` → `9ee5851` (SEBELUM docs, #75)

## 1. Hasil vs DoD
- K1–K14 terimplementasi; T15 GS15–GS34 **13/13 GREEN (229 assertion, 45.9 dtk)** di staging.
- Device katalog `e8c955c3`: 13/13 CEK (interaksi share/toast/galeri/empty state) + AFTER screenshot HP/desktop/device.
- Device buyer `/t/:token`: **7/8 PASS** — masking `0812-****-0001`, stepper 5 tahap, chip kurir uppercase + resi/lacak, rotasi token lama 404 → baru 200. **CEK-B7 share WA = N/A** (ruling founder Opsi 1: pre-existing M8).
- Produksi live & health OK (`{"status":"ok","service":"gerailo-worker"}`).

## 2. Bukti
- CI staging: `49334199755` @ `c10b41c` 4/4 — bundle `index-DBCTLfqT.js`, Worker `72a185b4-2463-4028-b0fc-737c50a6e8a2`.
- CI produksi: `49347234255` (quality + deploy-production success, approval founder) — bundle **`index-D46-o4_2.js`**, Worker **`93e4bac6-2dd6-4a8a-9093-27cbe6f168f4`**, rollback `4b56045f-77b5-4e96-9f3f-d8ccc66f6ac9` (G8h).
- Migrasi: **nol** ("Remote database is up to date.").
- Angka kanonik: pgTAP **Files=29, Tests=879** · Vitest **504** (67 file) · lint/typecheck/build/mojibake hijau.
- Evidence: `docs/evidence/g8i/` — `review.json`, `t15-green-run/` (NDJSON 229 baris), `after/`, `verify-device-buyer.md`, `buyer-device-results.json`, `retest-results.json`, `red-run/`, `device-diagnosis/`.

## 3. Deviasi dari plan
- T15 awalnya 2/13 → 12 titik spek pra-final diperbaiki (Lucide, px, getAttribute, locator, guard data-state) + fixture TEST- (`scripts/setup-g8i-fixture.mjs`).
- 1 bug aplikasi nyata ditemukan & diperbaiki: CTA produk katalog kurang `text-label-md` (`07e2eba`).
- Fixture T15 + harness (`restWrite`, NDJSON) ditambahkan agar T15 bisa jalan & diaudit.
- `design/stitch/` diperbarui founder 15 Des (layar M1 + pembaruan) — commit terpisah, bukan bagian G8i.

## 4. Utang/backlog
- **CEK-B7**: CTA WA buyer `/t/:token` bergantung `store_profiles.kontak` (RPC `jsonb_strip_nulls`) — perbaikan = cycle DB M8 terpisah.
- Kelas desain `font-currency-body` (tabular-nums) belum ada di `index.css` (harga memakai Inter 18px).
- Guard `katalog-icons.test.ts` cakupan 1 file — perluas semua routes (utang M1 K8).
- RED per-part lemah (GS0 bundle mismatch) — ditutup oleh device diagnosis; jadikan pelajaran untuk cycle berikut.
- `#121` LESSONS tidak pernah ditulis (plan merujuk); jangan renumber.

## 5. Rekomendasi sesi berikut
- Verify manual founder ≤24 jam (HP incognito + refresh ×2) untuk katalog + `/t/:token`.
- Commit `design/stitch/` 15 Des (ACC) → `/ecc-prep` M1 (layar Stitch lokal: `halaman_masuk_login`, `halaman_daftar_akun_register`, `verifikasi_kode_otp_email`, `empty_state_toko_baru`).
- Device test berikutnya: **reload via CDP dulu** (temuan cache PWA).
