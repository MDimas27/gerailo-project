# N2 0027 — Daftar perubahan spec (RED dulu, bukan dihapus diam-diam)

> Prabanding: spec 0026 (`tests/g8-smoke.spec.ts` @ `6b7d137`) vs 0027 (T4b).
> Bukti RED: `red-smoke.txt` — dijalankan **SEBELUM T4 di-push** (koreksi
> urutan anti RED-overtake #114-4, ACC GATE PLAN): bundle pra-0027 = `<hash>`
> (dicatat di red-smoke.txt), elemen hero/mata/Saldo/Dampak belum ada.

| # | Perubahan | Jenis | Baris |
|---|---|---|---|
| 1 | **POLA_TERLARANG diperbarui (ACC GATE PLAN)**: `saldo-kartu-sumber` (/Saldo:\s*Rp/i), `hero-total-saldo` (/Total Saldo Operasional/i), `kalimat-dampak` (/memotong Kas\|Dampak Saldo/i) **DILEPAS** — elemen 0027 kini sah; tersisa `bukti-struk` + `bukti-transfer` (0028) | ubah | POLA_TERLARANG |
| 2 | Baru **CEK19**: hero `[data-hero-saldo]` + `[data-label-hero]` "Total Saldo Operasional Tercatat" + `[data-nilai]` = Σ `v_saldo_akun` REST eksak + `[data-pill-saldo]` per akun (teks memuat `fmt(nilai)`) + caption "Berdasarkan transaksi tercatat di aplikasi" | tambah | CEK19 |
| 3 | Baru **CEK20**: toggle `[data-toggle-saldo]` — klik → teks memuat `Rp ••••` + `[data-nilai]`/`[data-pill-saldo]` count 0 (privasi: angka tak terbaca DOM); klik lagi → `data-nilai` kembali eksak; default TERLIHAT; tidak persisten | tambah | CEK20 |
| 4 | Baru **CEK21**: `[data-saldo='1-1010']` di kartu sumber KEDUA modal (keluar & masuk) — teks eksak `Saldo: <fmt(saldo REST)>` | tambah | CEK21 |
| 5 | Baru **CEK22**: `[data-dampak]` — tampil HANYA bila nominal > 0 (N2; kosong → count 0); teks memuat `menjadi <fmt(saldo±nominal)>` eksak (keluar −25.000; masuk +65.000) | tambah | CEK22 |
| 6 | REST sumber baru: `v_saldo_akun?select=akun_kode,akun_nama,saldo` — harapan dihitung dari data nyata (pola CEK7) | tambah | CEK19 |
| 7 | Mask PII: tanpa href/telepon; angka saldo = data usaha sendiri (seller-side) | dinyatakan | CEK19–22 |

Assert yang **dipertahankan** (tidak dihapus): CEK1/CEK12 modal + absensi
(bocor=0 dengan daftar baru), CEK2–CEK5 pengeluaran, CEK7 angka `data-nilai`
eksak, CEK7b P&L + persen, CEK8 piutang/UMP + N1, CEK9 Catat Lunas,
CEK10 guard, CEK11 navigasi, CEK13–CEK18 modal masuk/T13-T14/pemilih/guard.
