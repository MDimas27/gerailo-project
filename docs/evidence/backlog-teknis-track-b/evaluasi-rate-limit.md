# Evaluasi Item 3 — Hardening rate-limit fallback Worker (`#148-4`)

Tanggal: 24 Des 2026 · Status: **EVALUASI TERTULIS — TIDAK DI-FIX** (ACC GATE PREP Q1(a) + Q3 + GATE PLAN T3)
Berkas dievaluasi: `apps/worker/src/index.ts:35-55,143-201`; pemanggil `apps/worker/src/routes/{public-order,qris,katalog,work-order}.ts`.
**Nol perubahan kode di cycle ini** (`git diff apps/worker/src/index.ts` kosong).

## 1. Temuan aktual

`ratelimitInMemory(batas, periodeMs)` (`apps/worker/src/index.ts:36-55`) membuat `const hitung = new Map()` **di dalam closure yang dikembalikan**. State counter hidup di instance closure itu, bukan di modul.

| Baris `index.ts` | Endpoint | Pembuatan limiter | Pemanggilan `deps.ratelimit` per request |
|---|---|---|---|
| `:149` | `GET /api/public/order/:token` | `ratelimitInMemory(30, 60_000)` **inline di dalam handler** | `routes/public-order.ts:33` (1×/request) |
| `:160` | `POST /api/public/order/:token/payment-report` | `ratelimitInMemory(5, 60_000)` **inline di dalam handler** | `routes/public-order.ts:75` (1×/request) |
| `:173` | `GET /api/public/order/:token/qris` | `ratelimitInMemory(30, 60_000)` **inline di dalam handler** | `routes/qris.ts:24` (1×/request) |
| `:182` → `:188` | `GET /api/public/work-order/:token` | `const ratelimitWorkOrderPublik = ratelimitInMemory(30, 60_000)` **satu instance modul** | `routes/work-order.ts:48` (1×/request) |
| `:199` | `GET /api/public/catalog/:slug` | `ratelimitInMemory(30, 60_000)` **inline di dalam handler** | `routes/katalog.ts:25` (1×/request) |

**Konsekuensi penting (lebih keras dari rumusan awal `#148-4`):** pada 4 route `:149/:160/:173/:199`, setiap request membuat instance limiter baru dengan `Map` kosong → `entri` selalu `undefined` → `hitung.set(kunci, {n:1,...})` → selalu mengembalikan `true`. **Ambang 30/menit (atau 5/menit) tidak pernah tercapai dan HTTP 429 tidak dapat dipicu** pada 4 route itu. Komentar `:148` ("fallback in-memory per isolate tetap mengurangi paparan") tidak akurat untuk 4 route tersebut. Hanya route Work Order (`:182`, pola #148-4) yang benar-benar memiliki counter per-isolate.

Ini bertentangan dengan kontrak `docs/API-CONTRACTS.md` (rate limit publik wajib) dan `rules/00` §13/§14. Unit test existing (`apps/worker/tests/{katalog,qris,public-order}-route.test.ts`) menyuntik `ratelimit: vi.fn()` sehingga **tidak menangkap** defek wiring `index.ts`; probe ambang 429 di `#148-4` sebelumnya memakai koneksi keep-alive pada route Work Order yang memang sudah module-scope.

## 2. Keputusan

**TETAP BACKLOG — tidak di-fix di cycle ini**, sesuai ACC Q1(a): perbaikan menyentuh source Worker (`apps/worker/src/index.ts`) → memerlukan **ACC baru + `production.yml` terpisah** (source Worker berubah, bukan staging-only test/comment).

Rencana perbaikan saat ACC terpisah diberikan:
1. Angkat 4 limiter menjadi konstanta module-scope mengikuti pola `:182` (mis. `ratelimitPublicOrderPublik`, `ratelimitPaymentReportPublik`, `ratelimitQrisPublik`, `ratelimitCatalogPublik`), hapus pemanggilan `ratelimitInMemory()` dari dalam handler.
2. Tambah unit test wiring `index.ts` (reuse instance limiter) + probe keep-alive (`https.Agent maxSockets:1` / `curl`) yang membuktikan 429 pada ambang 30/menit dan 5/menit **sebelum** perbaikan (RED probe) → GREEN sesudah.
3. Nyatakan jujur: module-scope tetap **per-isolate** (tidak sinkron antar isolate/edge lokasi), **tidak menggantikan binding Ratelimit Cloudflare**; binding tetap diperlukan untuk enforcement global.
4. Koreksi komentar `:146-149` agar tidak mengklaim perlindungan yang belum ada.
5. Deploy hanya via CI `main` → staging 4/4 → ACC produksi → `production.yml` → tag terpisah.

## 3. Bukti statis (tanpa secret)

```
apps/worker/src/index.ts:36  const hitung = new Map<string, { n: number; reset: number }>();
apps/worker/src/index.ts:149 ratelimit: ratelimitInMemory(30, 60_000),     // inline per request
apps/worker/src/index.ts:160 ratelimit: ratelimitInMemory(5, 60_000),      // inline per request
apps/worker/src/index.ts:173 ratelimit: ratelimitInMemory(30, 60_000),     // inline per request
apps/worker/src/index.ts:182 const ratelimitWorkOrderPublik = ratelimitInMemory(30, 60_000); // module-scope
apps/worker/src/index.ts:199 ratelimit: ratelimitInMemory(30, 60_000),     // inline per request
routes/public-order.ts:33,75 · routes/qris.ts:24 · routes/katalog.ts:25 · routes/work-order.ts:48
```

`git diff apps/worker/src/index.ts` = kosong; Worker staging tetap `d4985cab-07da-4b05-a030-9ec6d3b52783`.
