# N2 — Daftar perubahan spec (RED dulu, bukan dihapus diam-diam)

> Prabanding: spec 0025 (`tests/g8-smoke.spec.ts` @ `dc89de9`/`d08e7be`) vs
> G8d (T2). Bukti RED: `red-smoke.txt` (gagal pertama di
> `[data-waktu-relatif]` — elemen baru belum ada di bundle pra-G8d
> `index-pAKsqopv.js`).

| # | Perubahan | Jenis | Baris |
|---|---|---|---|
| 1 | Baru **CEK0b**: judul ala desain `[data-judul-keuangan]` = "Laporan & Keuangan" (C1) | tambah | setelah CEK0 |
| 2 | CEK7b + **chip persen** `[data-nilai='laba_persen']` — harapan dihitung dari angka REST (trunc 1 desimal); pendapatan ≤ 0 → elemen TIDAK ada (C4/N3) | tambah | CEK7b |
| 3 | CEK7c + `[data-waktu-relatif]` (format "Hari Ini · HH:MM" / "Kemarin · HH:MM" / "DD MMM · HH:MM") + `[data-chip-akun]` ("Kas Tunai"/"Bank / e-wallet") (C6) | tambah | CEK7c |
| 4 | CEK8 + `[data-badge-status]` (mapping kanonik), **`a[data-wa='tagih']`** href wa.me/62 (UMP tanpa WA), `[data-arah]` (C2/C7/C3) | tambah | CEK8 |
| 5 | Baru **CEK11**: navigasi N1 (`[data-detail='cashflow|pnl|receivables']` → rute), tab lama hilang, `[data-toggle='rekap-harian']` → `[data-tabel-rekap]` muncul, footer `[data-footer='unduh']`, judul lama hilang (C8) | tambah | sebelum write |
| 6 | Mask PII: detail/log TIDAK memuat href WA/nomor telepon (hanya flag wa=true) | ubah | CEK8/CEK11 |
| 7 | Header komentar + catatan smoke: sumber status kanonik `0013` (menggantikan komentar 0011:406) | ubah | write catatan |

Assert yang **dipertahankan** (tidak dihapus): CEK2 keterangan, CEK7 angka
`data-nilai` eksak, CEK8 piutang/UMP eksak + N1 (UMP tanpa CTA), CEK9 Catat
Lunas end-to-end, CEK10 guard, absensi 4 pola.
