# GREEN-run — Item 1 (`srHeaders()` → `userHeaders()` pada `bank_accounts`)

Tanggal: 24 Des 2026 · Target: staging bundle `index-CFfQ0gfN.js` (tidak berubah) · Worker `d4985cab-07da-4b05-a030-9ec6d3b52783`.

- `green.log` / `green.exit.txt`: **1 passed, 22/22 CEK PASS** (`13.3 dtk`), termasuk **S1b bundle = CI** (`index-CFfQ0gfN.js`) dan **S12 rekening + salin** (`kartu BCA (uji) + tombol Salin → Tersalin`).
- `retest-results.json`: format `docs/evidence/README.md` (`stamp` DDHHMM WIB, `shotDir`, `results[]` 22 entri `lulus:true`), 0 secret/PII.
- `probe-bank-accounts.txt`: konfirmasi `userHeaders()` (JWT owner) **HTTP 200 `array(1)`**, `srHeaders()` tetap **403 `42501`**, anon **401 `42501`** (postur `0038` utuh).
- `ev/`: screenshot CEK3/CEK11/CEK12 + `smoke-results.json`.
- `git diff`: hanya blok `// Rekening aktif (S12)` baris 107-120 (2 header `srHeaders()`→`userHeaders()` + 2 baris komentar alasan `0038`); `store_profiles`, `products` (`srHeaders()` per ACC Q1(b)), dan `jwtDariMagicLink()` tidak berubah.
