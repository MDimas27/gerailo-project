# RED README — m8-sisa-smoke (T1)

- Bundle: `index-BE65o9jS.js`; mode `SMOKE_DESKTOP=1`, `--workers=1`.
- Exit 1. CEK0 bundle PASS; order uji dibuat via RPC (`order_id`
  `3e5aa826-2b8c-4bd3-8c04-c051fc53c3bf`, SIAP_DIKIRIM, permanen #99 — tidak dihapus).
  Gagal di **baris 172**: exact `"Kirim pesanan"` timeout 30 dtk — detail G8h D3 berubah
  (`Kurir Pengiriman`, `Nomor Resi / Kode`, CTA `Lanjut ke: Kirim`).
- Bukti: `m8-sisa-red.log`, `m8-sisa-red.exit.txt`, `retest-results.json` (CEK0 + order_id).
- T8 update alur kirim ke D3 live; guard PDF/resi lacak/WA/PII dipertahankan.
