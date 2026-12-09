# Perbandingan berdampingan — 0027 (staging @ `7d6aefe`, bundle `index-BgJvSGJf.js`)

| Kolom | File | Sumber |
|---|---|---|
| BEFORE (0026 terakhir) | `before-0027-keuangan-desktop.png` / `before-0027-keuangan-hp.png` | `docs/evidence/0026/after/` (364.284 / 333.946 B) |
| AFTER (0027) | `after/keuangan-desktop.png` / `after/keuangan-hp.png` | capture staging (402.907 / 367.487 B) |
| Desain (SSoT visual) | `perbandingan-render-desain-hp.png` + `prep-visual/render-desain-*.png` | code.html `c4ff77e1` |

Delta AFTER vs BEFORE (0027):
1. **Hero teal "Total Saldo Operasional Tercatat"** (setelah chips, sebelum kartu
   masuk/keluar — posisi persis desain): label ikon wallet + nominal
   `data-nilai` = Σ REST (2.503.000 = Kas 2.238.000 + Bank 265.000) + 2 pill
   breakdown (nama COA + saldo) + ikon mata + caption info.
2. **Ikon mata** = toggle SEMUA angka saldo (hero + pill + "Saldo: Rp" + Dampak);
   hidden = `Rp ••••` + atribut data dihapus dari DOM; tidak persisten.
3. **"Saldo: Rp…"** di kartu sumber KEDUA modal (keluar & masuk) — nilai per
   akun dari `v_saldo_akun`.
4. **"Dampak Saldo Otomatis"** di kedua modal — kalimat eksak desain; angka =
   saldo akun terpilih ± nominal (live); tampil HANYA bila nominal > 0.

Delta kecil vs desain (dinyatakan jujur, ACC):
- Label hero dirender UPPERCASE oleh CSS `tracking-wider uppercase` desain
  (teks sumber = "Total Saldo Operasional Tercatat" — sama).
- Nama pill = nama COA ("Kas"/"Bank / e-wallet") — desain memakai instance
  ("BCA Operasional/Kas Tunai"); pemetaan ke `bank_accounts` = backlog.
- Tab "Arus Kas/Laba Rugi/…" desain tidak dikembalikan (keputusan G8d N1).

**Putusan G8e (tertulis — diisi di penutup T7)**: bandingkan kolom AFTER vs
desain → delta nyata yang tersisa: (lihat §penutup)

Masih terbuka (bukan scope 0027): "Bukti Transfer / Catatan Kas" + foto →
**0028**; verify manual founder ≤24 jam (incognito + refresh ×2).
