# RED README — g8f2-sweep (T1)

- Bundle: `index-BE65o9jS.js`; mode `SMOKE_DESKTOP=1`, `--workers=1`.
- Exit 1 (2 tests: Tahap A PASS, Tahap B FAIL).
  - Tahap A (`G8f-2 RED Tahap A: computed-style GS1-GS10`) **PASS** 43.4 dtk;
    `hasil-red.json` 31 hasil parsial lulus (termasuk GS0/GS0b? lihat file).
  - Tahap B (`G8f-2 RED Tahap B: GS11-GS14 + auth ringan`) GAGAL di **baris 318**:
    locator CTA katalog `div[class*='bg-surface-container-low'] a, ... button` timeout
    30 dtk — kelas katalog berubah di G8i (strip `bg-[#edf4ff]/70`, bukan kelas lama).
- Bukti: `g8f2-sweep-red.log`, `g8f2-sweep-red.exit.txt`, `hasil-red.json` (31 hasil).
- T9 update selector/assert Tahap A/B live; tidak menyentuh `g8f2-sweep-tahap-c.spec.ts`.
