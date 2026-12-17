# Verify Manual Founder - GAP Visual Kritis (3 route) -> SEBELUM production gate T7

> **Status: MENUNGGU VERIFY FOUNDER.** Production deploy (`production.yml`) dan tag
> `gap-visual-kritis-production-v1` **DILARANG** sebelum founder menyelesaikan checklist ini
> dan memberikan **"ACC production T7"** (pola #75).
>
> **Staging yang diverifikasi:** https://gerailo-staging.mdimas-jobs.workers.dev
> - bundle **`index-D0FRvC0C.js`** (CI `49939329430` @ `3005739`), CSS `index-qmJz9jJZ.css`
> - Worker staging `846eba26-56be-4e1e-bdef-44d094cd8f02`, rollback `390e4c55-d949-4a02-b043-2317f71b432a`
> - **Wajib: incognito + refresh A-2** (bypass SW/cache PWA - LESSONS #113/#124).
> - Cek bundle: view-source -> cari `index-D0FRvC0C.js`.

## Checklist HP (incognito + refresh A-2)

| # | Cek | Halaman | Harapan | OK |
|---|---|---|---|---|
| V1 | Detail order - header & status pill | `/orders/<id>` (order dengan sisa tagihan) | Judul `#ORD-...` pakai token headline-sm/currency-display; pill status warning kuning lembut rounded-md; status Lunas hijau / Batal merah | [ ] |
| V2 | Detail order - stepper & pill bayar | `/orders/<id>` | Dot tahap aktif 28px (`w-7 h-7`) kuning amber + shadow; pill DP aktif `bg-secondary-container/60 text-primary`; tidak ada hex liar | [ ] |
| V3 | Detail order - pelanggan, kurir, alamat | `/orders/<id>` | Avatar inisial `w-11 h-11` bg-secondary-container; link WA hijau lembut (`bg-emerald-50 text-status-success`); kotak alamat bg-background rounded-lg; tidak ada teks tanda tanya rusak (mis. `? Daftar`, `? Resi`) | [ ] |
| V4 | Detail order - total & callout piutang | `/orders/<id>` (sisa > 0) | Baris total font headline-sm; callout "Sisa Tagihan Belum Lunas" bg-amber-50 rounded-xl tanpa border kotak; nomor/angka benar | [ ] |
| V5 | Detail order - bottom bar aksi | `/orders/<id>` (viewport HP, sisa > 0) | Bar sticky bawah `bg-surface/95 backdrop-blur-lg` + shadow atas; tombol **Tagih WA** bg-secondary-container text-on-secondary-container; **Catat Lunas** `flex-[1.4]` bg-primary-container text-on-primary; klik membuka modal/WA seperti sebelumnya (perilaku tidak berubah) | [ ] |
| V6 | Detail order - tombol Batalkan Pesanan | `/orders/<id>` status bisa batal | Tombol batal bg-error-container/50 text-status-danger rounded-xl; perilaku batal tetap sama (guard existing) | [ ] |
| V7 | Keuangan - tab Piutang & UMP | `/reports/daily` -> chip **Piutang & UMP** | Kartu kiri "Piutang (Sisa Tagihan)" border kiri 4px kuning (status-warning), kartu kanan "UMP (DP Diterima)" border kiri 4px hijau primary; angka piutang kuning, angka UMP hijau; chip filter aktif bg-primary-container teks putih, nonaktif bg-surface border | [ ] |
| V8 | Keuangan - tab Piutang item + aksi + catatan pemula | `/reports/daily` -> tab **Piutang & UMP** | Kartu item rounded-xl shadow-sm; badge status tone kuning/merah; tombol **Tagih via WA** bg-primary-container teks putih, **Catat Lunas** bg-surface-container teks primary (perilaku tetap); catatan pemula bg-secondary-container/40 rounded-xl | [ ] |
| V9 | Keuangan - tab Rekap Harian | `/reports/daily` -> chip **Rekap Harian** | Kartu "Tutup Kas Hari Ini" rounded-xl; label hijau primary; chip jumlah order bg-secondary-container; angka Masuk hijau / Keluar merah 12px; Selisih hijau primary; baris metode bayar polos tanpa kotak border; CTA **Kirim Rekap ke WA** lebar penuh hijau primary-container; kartu riwayat hari rounded-xl + warna status benar | [ ] |
| V10 | Guard FITUR-BARU + cache + console | `/reports/daily` tab Rekap Harian + incognito refresh A-2 | **Tidak ada** badge/teks "Seimbang" di riwayat (FITUR-BARU tetap backlog); bundle aktif `index-D0FRvC0C.js`; tidak ada error console merah; angka & data tidak berubah dibanding sebelum sesi (hanya token/copy presentasi) | [ ] |

**Bukti otomatis pendukung (staging, sudah lulus):**
- RED: `docs/evidence/gap-visual-kritis/red-run/` (39 assertion: 4 PASS / 35 FAIL vs bundle
  pra-implementasi `index-D_nHq2_U.js`; GS-V0 hash cocok; screenshot BEFORE 3 route).
- GREEN: `docs/evidence/gap-visual-kritis/green-run/hasil-green.json` - **39/39 lulus, 0 FAIL**
  vs bundle `index-D0FRvC0C.js` (GS-V1-V14 orders-detail, GS-V15-V24 tab-piutang-ump,
  GS-V25-V33 tab-rekap-harian termasuk guard absensi badge Seimbang).
- Regresi: `tests/g8f2-sweep-tahap-c.spec.ts` 27/27; `scripts/probe-guard-publik-m1x.mjs`
  10/10; `scripts/smoke-tahap-c-ringan.mjs` 18/18; 10 suite hijau pasca #133
  (beranda, pengaturan, billing, g1, m1-auth, m1-extended, onboarding-jenis, m8-t10, m8, m8-p1).
- Angka kanonik CI `49939329430`: pgTAP `Files=32, Tests=942`; Vitest `548 passed (76 file)`.
- Review MERGE: `docs/evidence/gap-visual-kritis/review.json` (CEK1-CEK10).
- Screenshot AFTER desktop+HP: `docs/evidence/gap-visual-kritis/screenshots/`.

**Sign-off founder (setelah selesai):**
- [ ] Semua V1-V10 di atas OK (catat catatan/keluhan bila ada)
- [ ] **"ACC production T7"** diberikan eksplisit -> agent dispatch `production.yml`
      (environment production, approval founder) + health + smoke produksi area terdampak
      + tag `gap-visual-kritis-production-v1` **SEBELUM** commit docs penutup produksi (#75).

**Rollback target produksi:** Worker Version ID saat ini
`6ade1e37-8f55-4859-9c1c-9f06a9609afd` (bundle produksi `index-CW0VtQ-J.js`, G8f-2 Tahap C
+ audit Fase 2, 16 Des 2026). T7 = **nol migrasi DB** (rollback Worker via
`wrangler versions rollback`). Go-Publish tetap gate Track D terpisah.
