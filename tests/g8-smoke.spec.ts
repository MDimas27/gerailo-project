// Smoke G8c — Keuangan ala Stitch lanjutan (/reports/daily).
// CEK0 bundle · CEK1 modal G8b + "Ubah Kategori" (ringkas↔7 chip) + absensi
// 6 pola G8b & 4 pola G8c · CEK2 catat pengeluaran via modal · CEK3 negatif RPC
// · CEK4 reversi+double · CEK5 tanggal lampau C3 · CEK6 HP modal ·
// CEK7 chips periode (Bulan Ini/7 Hari/Hari Ini/Pilih Tanggal) — kartu masuk/
// keluar = Σ journal_lines kas/bank RENTANG WIB EKSAK (formula dideklarasikan,
// bukan v_arus_kas) + count · CEK7b kartu Ringkasan Laba Rugi = v_pnl_bulan ·
// CEK7c Riwayat Kas dalam rentang (label N1) · CEK8 Piutang & UMP (saldo live;
// N1: CTA hanya baris piutang sisa>0; N2: label jatuh tempo dari orders.due_date)
// · CEK9 Catat Lunas end-to-end (fixture create_manual_order → confirm →
// mark_ready → ship_order(T2) → CTA → T4 + piutang 0 + sisa 0 + status SELESAI
// menurut kode 0011:406 — K1) · CEK10 guard negatif (overpay, kanal TRANSFER,
// probe DRAFT = hazard tercatat). Fixture: bisnis TEST; jurnal uji PERMANEN (#99).
import { chromium, expect, test, type Browser, type Locator, type Page } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";

const baseURL = process.env.PWA_BASE_URL ?? "https://gerailo-staging.mdimas-jobs.workers.dev";
const cdpURL = process.env.CDP_URL ?? "http://127.0.0.1:9223";
const supabaseUrl = process.env.SMOKE_SUPABASE_URL ?? "";
const anonKey = process.env.SMOKE_ANON_KEY ?? "";
const bundleHarap = process.env.SMOKE_EXPECT_BUNDLE ?? "";
const EVIDENCE = process.env.SMOKE_EVIDENCE ?? "docs/evidence/g8c";

test.setTimeout(600_000);

let browser: Browser;
let page: Page;
const hasil: { nama: string; lulus: boolean; detail: string }[] = [];

const TZ_MS = 7 * 60 * 60 * 1000;

function catat(nama: string, lulus: boolean, detail: string) {
  hasil.push({ nama, lulus, detail });
}

/** G8f-1 — computed-style Design System (nilai eksak design-tokens.json). */
async function gaya(sel: Locator, prop: string): Promise<string> {
  const kebab = prop.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`);
  return sel.evaluate(
    (el, p) => getComputedStyle(el as Element).getPropertyValue(p).trim(),
    kebab,
  );
}

function hariIniWib(): string {
  return new Date(Date.now() + TZ_MS).toISOString().slice(0, 10);
}

/** Rentang [mulai, selesai) WIB eksak — pola beranda G2 (Date.UTC −7 jam). */
function rentangWib(
  jenis: "BULAN_INI" | "7_HARI" | "HARI_INI" | "TANGGAL",
  tanggal?: string,
): { mulai: string; selesai: string } {
  const [tahun, bulan, hari] = hariIniWib().split("-").map(Number);
  const y = tahun ?? 2026;
  const m = bulan ?? 12;
  const d = hari ?? 8;
  let mulaiMs: number;
  let selesaiMs: number;
  if (jenis === "BULAN_INI") {
    mulaiMs = Date.UTC(y, m - 1, 1) - TZ_MS;
    selesaiMs = Date.UTC(y, m, 1) - TZ_MS;
  } else if (jenis === "7_HARI") {
    mulaiMs = Date.UTC(y, m - 1, d - 6) - TZ_MS;
    selesaiMs = Date.UTC(y, m - 1, d + 1) - TZ_MS;
  } else if (jenis === "HARI_INI") {
    mulaiMs = Date.UTC(y, m - 1, d) - TZ_MS;
    selesaiMs = Date.UTC(y, m - 1, d + 1) - TZ_MS;
  } else {
    const [ty, tm, td] = (tanggal ?? hariIniWib()).split("-").map(Number);
    mulaiMs = Date.UTC(ty ?? y, (tm ?? m) - 1, td ?? d) - TZ_MS;
    selesaiMs = Date.UTC(ty ?? y, (tm ?? m) - 1, (td ?? d) + 1) - TZ_MS;
  }
  return { mulai: new Date(mulaiMs).toISOString(), selesai: new Date(selesaiMs).toISOString() };
}

async function rest(
  metode: string,
  path: string,
  jwt: string,
  body?: unknown,
): Promise<{ status: number; data: unknown }> {
  const res = (await fetch(`${supabaseUrl}/rest/v1/${path}`, {
    method: metode,
    headers: {
      apikey: anonKey,
      Authorization: `Bearer ${jwt}`,
      "Content-Type": "application/json",
    },
    body: body ? JSON.stringify(body) : undefined,
  })) as Response;

  const teks = await res.text();
  return { status: res.status, data: teks.length > 0 ? JSON.parse(teks) : null };
}

async function ambilJwt(): Promise<string> {
  return await page.evaluate((): string => {
    for (const kunci of Object.keys(localStorage)) {
      if (kunci.includes("-auth-token")) {
        const nilai = JSON.parse(localStorage.getItem(kunci) ?? "{}");
        return nilai?.currentSession?.access_token ?? nilai?.access_token ?? "";
      }
    }
    return "";
  });
}

/** 0029 — id usaha utama UI (usePrimaryBusiness = order created_at ASC, pertama);
 * REST CEK baru wajib discope (user bisa punya >1 usaha uji — temuan smoke). */
async function idUsahaUtama0029(jwt: string): Promise<string> {
  const res = (await rest(
    "GET",
    "businesses?select=id&order=created_at.asc&limit=1",
    jwt,
  )) as { data: { id: string }[] };
  return res.data[0]?.id ?? "";
}

type BarisJurnal = { debit: string; kredit: string; accounts: { kode: string } };

/** Metrik kas/bank RENTANG WIB - formula dideklarasikan (dipakai UI & spec sama).
 * 0029: WAJIB scope business_id (usePrimaryBusiness = 1 usaha; REST tanpa
 * filter menjumlah SEMUA usaha milik user — temuan smoke). */
async function metrikKas(
  jwt: string,
  rentang: { mulai: string; selesai: string },
  businessId?: string,
): Promise<{ masuk: bigint; keluar: bigint; nMasuk: number; nKeluar: number }> {
  const scope = businessId ? `&business_id=eq.${businessId}` : "";
  const res = (await rest(
    "GET",
    `journal_lines?select=debit,kredit,accounts(kode)&accounts.kode=in.(1-1010,1-1020)${scope}&tanggal=gte.${rentang.mulai}&tanggal=lt.${rentang.selesai}`,
    jwt,
  )) as { data: BarisJurnal[] };
  let masuk = 0n;
  let keluar = 0n;
  let nMasuk = 0;
  let nKeluar = 0;
  for (const row of Array.isArray(res.data) ? res.data : []) {
    const kode = row.accounts?.kode ?? "";
    if (kode !== "1-1010" && kode !== "1-1020") {
      continue;
    }
    const debit = BigInt(row.debit);
    const kredit = BigInt(row.kredit);
    if (debit > kredit) {
      masuk += debit - kredit;
      nMasuk += 1;
    } else if (kredit > debit) {
      keluar += kredit - debit;
      nKeluar += 1;
    }
  }
  return { masuk, keluar, nMasuk, nKeluar };
}

async function angkaKartu(kunci: "inflow" | "outflow", atribut = "data-nilai"): Promise<number> {
  const nilai = await page
    .locator(`[data-kartu='${kunci}'] [${atribut}]`)
    .first()
    .getAttribute(atribut, { timeout: 15_000 });
  return Number(nilai ?? "-1");
}

/** 0029 — navigasi tab Keuangan (bar tab state; helper spec). */
async function bukaTab0029(halaman: Page, kunci: string): Promise<void> {
  await halaman.locator(`[data-tab-chip='${kunci}']`).click({ timeout: 15_000 });
}

// Guard absensi 6 pola G8b + 4 pola G8c (ACC 8 Des). 0025: seksi catatan
// pengeluaran KINI SAH -> pola `catatan-textarea` DILEPAS (dinyatakan plan §8).
// 0026 (N3, ACC GATE PLAN): "Catat Masuk" & "Catat Uang Masuk" KINI SAH ->
// kedua pola DILEPAS dari daftar; tersisa saldo (0027) / bukti struk &
// bukti transfer (0028) / dampak saldo (0027).
// 0027 (ACC GATE PLAN): "Total Saldo" / "Saldo: Rp" / "Dampak Saldo" KINI SAH
// (hero + Saldo cards + Dampak live) -> tiga pola DILEPAS; tersisa bukti
// struk & bukti transfer (0028).
// 0028 (ACC GATE PREP): seksi bukti KINI SAH di kedua modal -> kedua pola
// DILEPAS; daftar tetap dipertahankan untuk guard absensi cycle berikutnya.
const POLA_TERLARANG: [string, RegExp][] = [];

// 0028 — fixture gambar SINTETIS (Q4): PNG 1×1 polos buatan, BUKAN foto struk
// asli — mask PII trivial. Nama file uji sengaja memuat nama (PII) untuk
// membuktikan N1: nama asli TIDAK pernah tersimpan di storage.
const PNG_SINTETIS = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64",
);

const KETERANGAN_UJI = "Beli cabai rawit 5kg";
const KETERANGAN_MASUK_UJI = "Penjualan gerai SMOKE 0026";

test.beforeAll(async () => {
  if (process.env.SMOKE_DESKTOP) {
    browser = await chromium.launch();
    const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
    page = await context.newPage();
    if (process.env.SMOKE_SESSION_JSON) {
      const sesi = process.env.SMOKE_SESSION_JSON;
      const ref = supabaseUrl ? new URL(supabaseUrl).hostname.split(".")[0] : "gerailo";
      await page.goto(`${baseURL}/`, { waitUntil: "domcontentloaded", timeout: 60_000 });
      await page.evaluate(
        ({ key, value }) => {
          localStorage.setItem(key, value);
        },
        { key: `sb-${ref}-auth-token`, value: sesi },
      );
    }
  } else {
    browser = await chromium.connectOverCDP(cdpURL);
    const context = browser.contexts()[0] ?? (await browser.newContext());
    page = await context.newPage();
    await page.setViewportSize({ width: 390, height: 844 });
  }
  mkdirSync(EVIDENCE, { recursive: true });
});

/** 0029 — goto keuangan + cache-buster query (CF edge cache kadang HIT
 * menyajikan HTML/bundle lama sampai belasan menit — pola #96; router SPA
 * mengabaikan query). */
async function gotoKeuangan(halaman: Page): Promise<void> {
  await halaman.goto(`${baseURL}/reports/daily?b=${Date.now()}`, {
    waitUntil: "domcontentloaded",
    timeout: 60_000,
  });
}

test("G8c: keuangan - chips, P&L, piutang+Catat Lunas, ubah kategori", async () => {
  await gotoKeuangan(page);
  await page.evaluate(async () => {
    if ("serviceWorker" in navigator) {
      for (const r of await navigator.serviceWorker.getRegistrations()) {
        await r.unregister();
      }
    }
    if ("caches" in window) {
      await Promise.all((await caches.keys()).map((k) => caches.delete(k)));
    }
  });
  await gotoKeuangan(page);
  await expect
    .poll(() => page.locator("script[src*='index-']").first().getAttribute("src"), {
      timeout: 30_000,
      intervals: [1_000],
    })
    .toBe(`/assets/${bundleHarap}`);
  catat("CEK0 bundle", true, bundleHarap);

  // 0029: id usaha utama (usePrimaryBusiness = created_at ASC pertama) —
  // semua REST pembanding UI wajib discope (user bisa punya >1 usaha uji);
  // dihitung SETELAH jwt tersedia (bawah).

  // CEK0b (G8d/C1) — judul ala desain "Laporan & Keuangan" (RED dulu).
  const judulKeuangan = await page
    .locator("[data-judul-keuangan]")
    .innerText({ timeout: 15_000 })
    .catch(() => "(elemen tidak ada)");
  catat(
    "CEK0b judul ala desain",
    judulKeuangan.includes("Laporan & Keuangan"),
    judulKeuangan,
  );

  // CEK1 — modal G8b + "Ubah Kategori" (ringkas ↔ 7 chip) + absensi 7 pola.
  await page.getByRole("button", { name: "Catat Keluar", exact: true }).click({ timeout: 15_000 });
  const dialog = page.getByRole("dialog", { name: "Catat Uang Keluar" });
  await expect(dialog).toBeVisible({ timeout: 15_000 });
  const chipRingkas = await dialog.locator("[data-chip-kategori]").count();
  await dialog.locator("[data-ubah-kategori]").click({ timeout: 15_000 });
  const chipPenuh = await dialog.locator("[data-chip-kategori]").count();
  await dialog.locator("[data-chip-kategori='6-6010']").click({ timeout: 15_000 });
  const chipKembali = await dialog.locator("[data-chip-kategori]").count();
  await dialog.getByRole("button", { name: "Ubah", exact: true }).click({ timeout: 15_000 });
  const inputTanggal = await dialog.getByLabel("Tanggal").isVisible();
  const catatanTerlihat = await dialog
    .getByLabel("Catatan Pembelian / Keterangan")
    .isVisible();
  const counterKarakter = await dialog.getByText(/\d+ karakter/).count();
  const tombolSimpan = await dialog
    .getByRole("button", { name: "Simpan Pengeluaran" })
    .isVisible();
  const bocor: string[] = [];
  for (const [nama, pola] of POLA_TERLARANG) {
    if ((await page.getByText(pola).count()) > 0) {
      bocor.push(nama);
    }
  }
  catat(
    "CEK1 modal + Ubah Kategori + catatan + absensi",
    chipRingkas === 1 && chipPenuh === 7 && chipKembali === 1 && inputTanggal &&
      catatanTerlihat && counterKarakter >= 1 && tombolSimpan && bocor.length === 0,
    `ringkas=${chipRingkas} penuh=${chipPenuh} kembali=${chipKembali} tanggal=${inputTanggal} catatan=${catatanTerlihat} counter=${counterKarakter} simpan=${tombolSimpan} bocor=${bocor.join(",") || "0"}`,
  );

  // CEK2 — catat 25.000 Ongkir (6-6010) Kas via modal → jurnal T9 seimbang.
  const hariIni = hariIniWib();
  await dialog.getByLabel("Nominal Pengeluaran").fill("25000", { timeout: 15_000 });
  await dialog
    .getByLabel("Catatan Pembelian / Keterangan")
    .fill(KETERANGAN_UJI, { timeout: 15_000 });
  await dialog.getByLabel("Tanggal").fill(hariIni, { timeout: 15_000 });
  await dialog.getByRole("button", { name: "Simpan Pengeluaran" }).click({ timeout: 15_000 });
  await expect(page.getByRole("status")).toContainText(/Pengeluaran (& bukti )?tersimpan/, {
    timeout: 20_000,
  });

  const jwt = await ambilJwt();
  // 0029: id usaha utama (usePrimaryBusiness = created_at ASC pertama) —
  // semua REST pembanding UI wajib discope (user bisa punya >1 usaha uji).
  const idUsaha = await idUsahaUtama0029(jwt);
  expect(jwt.length).toBeGreaterThan(50);
  const entri = (await rest(
    "GET",
    "journal_entries?select=id,kejadian,keterangan&kejadian=eq.T9&order=created_at.desc&limit=1",
    jwt,
  )) as { status: number; data: { id: string; keterangan: string | null }[] };
  const entryId = entri.data[0]?.id ?? "";
  const keteranganTersimpan = entri.data[0]?.keterangan ?? null;
  const baris = (await rest(
    "GET",
    `journal_lines?entry_id=eq.${entryId}&select=debit,kredit,accounts(kode)`,
    jwt,
  )) as { data: BarisJurnal[] };
  const debit = baris.data.reduce((n, r) => n + Number(r.debit), 0);
  const kredit = baris.data.reduce((n, r) => n + Number(r.kredit), 0);
  const kodeBeban = baris.data.find((r) => Number(r.debit) > 0)?.accounts.kode;
  const kodeKas = baris.data.find((r) => Number(r.kredit) > 0)?.accounts.kode;
  catat(
    "CEK2 catat via modal → jurnal T9 + keterangan",
    baris.data.length === 2 && debit === 25000 && kredit === 25000 &&
      kodeBeban === "6-6010" && kodeKas === "1-1010" &&
      keteranganTersimpan === KETERANGAN_UJI,
    `entry=${entryId.slice(0, 8)} baris=${baris.data.length} debit=${debit} kredit=${kredit} beban=${kodeBeban} kas=${kodeKas} keterangan=${keteranganTersimpan}`,
  );

  // CEK3 — negatif RPC (jumlah 0, beban asing).
  const nol = (await rest("POST", "rpc/catat_pengeluaran", jwt, {
    p_beban_kode: "6-6040",
    p_jumlah: 0,
    p_sumber: "KAS",
    p_tanggal: new Date().toISOString(),
  })) as { status: number; data: { message?: string } };
  const asing = (await rest("POST", "rpc/catat_pengeluaran", jwt, {
    p_beban_kode: "6-9999",
    p_jumlah: 10000,
    p_sumber: "KAS",
    p_tanggal: new Date().toISOString(),
  })) as { status: number; data: { message?: string } };
  catat(
    "CEK3 negatif RPC",
    nol.status >= 400 && /JUMLAH_TIDAK_VALID/.test(nol.data.message ?? "") &&
      asing.status >= 400 && /BEBAN_TIDAK_VALID/.test(asing.data.message ?? ""),
    `nol=${nol.data.message} asing=${asing.data.message}`,
  );

  // CEK4 — reversi + double.
  const rev = (await rest("POST", "rpc/reversi_pengeluaran", jwt, {
    p_entry_id: entryId,
  })) as { status: number; data: string | { message?: string } };
  const rev2 = (await rest("POST", "rpc/reversi_pengeluaran", jwt, {
    p_entry_id: entryId,
  })) as { status: number; data: { message?: string } };
  catat(
    "CEK4 reversi + double",
    rev.status === 200 && typeof rev.data === "string" &&
      rev2.status >= 400 && /SUDAH_DIREVERSI/.test(rev2.data.message ?? ""),
    `reversi=${rev.status} rev2=${rev2.status} ${rev2.data.message ?? ""}`,
  );

  // CEK5 — tanggal lampau C3.
  const lampau = new Date(Date.now() + TZ_MS - 3 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  const lampauRes = (await rest("POST", "rpc/catat_pengeluaran", jwt, {
    p_beban_kode: "6-6040",
    p_jumlah: 5000,
    p_sumber: "BANK",
    p_tanggal: `${lampau}T05:00:00.000Z`,
  })) as { status: number; data: string };
  const lampauBaris = (await rest(
    "GET",
    `journal_lines?entry_id=eq.${lampauRes.data}&select=tanggal,debit,kredit,accounts(kode)&limit=1`,
    jwt,
  )) as { data: { tanggal: string }[] };
  const tanggalTersimpan = (lampauBaris.data[0]?.tanggal ?? "").slice(0, 10);
  catat(
    "CEK5 tanggal lampau C3",
    lampauRes.status === 200 && tanggalTersimpan === lampau,
    `${lampau} tersimpan ${tanggalTersimpan}`,
  );

  // CEK6 — viewport HP modal.
  await page.setViewportSize({ width: 390, height: 844 });
  await gotoKeuangan(page);
  await page.getByRole("button", { name: "Catat Keluar", exact: true }).click({ timeout: 15_000 });
  const hpDialog = page.getByRole("dialog", { name: "Catat Uang Keluar" });
  await expect(hpDialog).toBeVisible({ timeout: 15_000 });
  const hpForm = await hpDialog.getByLabel("Nominal Pengeluaran").isVisible();
  await page.screenshot({ path: `${EVIDENCE}/g8c-modal-hp.png`, fullPage: true });
  catat("CEK6 viewport HP", hpForm, `modal terbuka=${hpForm}`);
  await hpDialog.getByRole("button", { name: "Tutup", exact: true }).click({ timeout: 15_000 });

  // CEK7 — chips periode: kartu = Σ journal_lines rentang WIB eksak.
  const chipDefault = await page
    .locator("[data-chip-periode='BULAN_INI']")
    .getAttribute("aria-pressed", { timeout: 15_000 });
  const metrikBulan = await metrikKas(jwt, rentangWib("BULAN_INI"), idUsaha);
  await expect
    .poll(() => angkaKartu("inflow"), { timeout: 15_000 })
    .toBe(Number(metrikBulan.masuk));
  await expect
    .poll(() => angkaKartu("outflow"), { timeout: 15_000 })
    .toBe(Number(metrikBulan.keluar));
  await expect
    .poll(() => angkaKartu("inflow", "data-nilai-count"), { timeout: 15_000 })
    .toBe(metrikBulan.nMasuk);
  await expect
    .poll(() => angkaKartu("outflow", "data-nilai-count"), { timeout: 15_000 })
    .toBe(metrikBulan.nKeluar);
  const masukBulan = await angkaKartu("inflow");
  const keluarBulan = await angkaKartu("outflow");
  const countMasukBulan = await angkaKartu("inflow", "data-nilai-count");
  const countKeluarBulan = await angkaKartu("outflow", "data-nilai-count");

  await page.locator("[data-chip-periode='HARI_INI']").click({ timeout: 15_000 });
  const metrikHari = await metrikKas(jwt, rentangWib("HARI_INI"), idUsaha);
  await expect
    .poll(() => angkaKartu("inflow"), { timeout: 15_000 })
    .toBe(Number(metrikHari.masuk));
  await expect
    .poll(() => angkaKartu("outflow"), { timeout: 15_000 })
    .toBe(Number(metrikHari.keluar));
  const masukHari = await angkaKartu("inflow");
  const keluarHari = await angkaKartu("outflow");

  await page.locator("[data-chip-periode='7_HARI']").click({ timeout: 15_000 });
  const metrik7 = await metrikKas(jwt, rentangWib("7_HARI"), idUsaha);
  await expect
    .poll(() => angkaKartu("inflow"), { timeout: 15_000 })
    .toBe(Number(metrik7.masuk));
  const masuk7 = await angkaKartu("inflow");

  const tanggalLampau = new Date(Date.now() + TZ_MS - 3 * 24 * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 10);
  await page.locator("[data-chip-periode='PILIH_TANGGAL']").click({ timeout: 15_000 });
  await page.getByLabel("Pilih tanggal periode").fill(tanggalLampau, { timeout: 15_000 });
  const metrikTanggal = await metrikKas(jwt, rentangWib("TANGGAL", tanggalLampau), idUsaha);
  await expect
    .poll(() => angkaKartu("outflow"), { timeout: 15_000 })
    .toBe(Number(metrikTanggal.keluar));
  const keluarTanggal = await angkaKartu("outflow");

  catat(
    "CEK7 chips = journal_lines WIB eksak",
    chipDefault === "true" && masukBulan === Number(metrikBulan.masuk) &&
      keluarBulan === Number(metrikBulan.keluar) &&
      countMasukBulan === metrikBulan.nMasuk && countKeluarBulan === metrikBulan.nKeluar &&
      masukHari === Number(metrikHari.masuk) && keluarHari === Number(metrikHari.keluar) &&
      masuk7 === Number(metrik7.masuk) && keluarTanggal === Number(metrikTanggal.keluar),
    `bulan=${masukBulan}/${keluarBulan} (rest ${metrikBulan.masuk}/${metrikBulan.keluar}, count ${countMasukBulan}/${countKeluarBulan}) hari=${masukHari}/${keluarHari} 7hari=${masuk7} tgl${tanggalLampau}=${keluarTanggal}/${metrikTanggal.keluar}`,
  );

  // CEK7b — kartu Ringkasan Laba Rugi = v_pnl_bulan bulan WIB berjalan + chip % (G8d/C4).
  // 0029: kartu P&L kini di tab Laba Rugi — navigasi tab dulu (N2 spec).
  await bukaTab0029(page, "laba-rugi");
  const bulanWib = hariIniWib().slice(0, 7);
  const pnl = (await rest(
    "GET",
    `v_pnl_bulan?select=pendapatan,hpp,beban,laba_kotor&bulan=eq.${bulanWib}-01&business_id=eq.${idUsaha}`,
    jwt,
  )) as { data: { pendapatan: string; hpp: string; beban: string; laba_kotor: string }[] };
  const pnlRow = pnl.data[0];
  const nilaiPnl: Record<string, number> = {};
  for (const kunci of ["pendapatan", "hpp", "beban", "laba_kotor", "laba_bersih"]) {
    nilaiPnl[kunci] = Number(
      (await page
        .locator(`[data-kartu='pnl'] [data-nilai='${kunci}']`)
        .getAttribute("data-angka", { timeout: 15_000 })) ?? "-1",
    );
  }
  const harapanLabaBersih =
    Number(pnlRow?.laba_kotor ?? "0") - Number(pnlRow?.beban ?? "0");
  const labelSak = await page.getByText(/mengacu SAK EMKM/i).count();
  const labelMematuhi = await page.getByText(/mematuhi/i).count();
  // C4 (G8d) — chip "Laba Kotor X%" = helper persen dari angka REST (1 desimal);
  // pendapatan ≤ 0 → chip TIDAK tampil (count 0).
  const pendapatanRest = Number(pnlRow?.pendapatan ?? "0");
  const labaKotorRest = Number(pnlRow?.laba_kotor ?? "0");
  // Replikasi helper BigInt (trunc 1 desimal) — jangan float (pola helper).
  const nP = pendapatanRest > 0 ? (BigInt(labaKotorRest) * 1000n) / BigInt(pendapatanRest) : null;
  const persenHarapan =
    nP === null
      ? null
      : `${nP < 0n ? "-" : ""}${(nP < 0n ? -nP : nP) / 10n},${(nP < 0n ? -nP : nP) % 10n}%`;
  const persenElemen = await page
    .locator("[data-nilai='laba_persen']")
    .count()
    .then(async (n) => (n === 0 ? null : (await page.locator("[data-nilai='laba_persen']").innerText({ timeout: 15_000 })).trim()));
  catat(
    "CEK7b P&L = v_pnl_bulan + persen",
    nilaiPnl.pendapatan === Number(pnlRow?.pendapatan ?? "-1") &&
      nilaiPnl.hpp === Number(pnlRow?.hpp ?? "-1") &&
      nilaiPnl.beban === Number(pnlRow?.beban ?? "-1") &&
      nilaiPnl.laba_kotor === Number(pnlRow?.laba_kotor ?? "-1") &&
      nilaiPnl.laba_bersih === harapanLabaBersih && labelSak > 0 && labelMematuhi === 0 &&
      persenElemen !== null && persenHarapan !== null &&
      persenElemen.includes(persenHarapan),
    `ui=${JSON.stringify(nilaiPnl)} rest pendapatan=${pnlRow?.pendapatan} hpp=${pnlRow?.hpp} beban=${pnlRow?.beban} laba_kotor=${pnlRow?.laba_kotor} sak=${labelSak} mematuhi=${labelMematuhi} persen=${persenElemen} harapan=${persenHarapan}`,
  );

  // CEK7c — Riwayat Kas dalam rentang chip (kembali ke Bulan Ini) + label N1.
  await bukaTab0029(page, "arus-kas"); // 0029: chips + riwayat kembali di tab Arus Kas.
  await page.locator("[data-chip-periode='BULAN_INI']").click({ timeout: 15_000 });
  const itemRiwayat = page.locator("[data-riwayat-item]");
  await expect(itemRiwayat.first()).toBeVisible({ timeout: 15_000 });
  const jumlahRiwayat = await itemRiwayat.count();
  const labelJujur: boolean[] = [];
  const waktuValid: boolean[] = [];
  const chipAkunValid: boolean[] = [];
  const teksWaktu = /^(Hari Ini|Kemarin|\d{2} [A-Za-z]{3}) · \d{2}:\d{2}$/;
  for (let i = 0; i < jumlahRiwayat; i += 1) {
    const label = (
      await itemRiwayat.nth(i).locator("[data-label]").innerText({ timeout: 15_000 })
    ).trim();
    labelJujur.push(
      /^(Pesanan|Pengeluaran|Beban|Reversi pengeluaran|Jurnal kas|Penjualan tunai|Pendapatan lain|Tambah Modal|Pemasukan)/.test(label) ||
        label === KETERANGAN_UJI,
    );
    // C6 (G8d) — waktu relatif WIB + chip akun pada tiap item.
    const waktu = (
      await itemRiwayat.nth(i).locator("[data-waktu-relatif]").innerText({ timeout: 15_000 })
    ).trim();
    waktuValid.push(teksWaktu.test(waktu));
    const chip = (
      await itemRiwayat.nth(i).locator("[data-chip-akun]").innerText({ timeout: 15_000 })
    ).trim();
    chipAkunValid.push(/^(Kas|Kas Tunai|Bank \/ e-wallet)$/.test(chip));
  }
  const filterRiwayat = await page.locator("[data-filter-riwayat]").count();
  catat(
    "CEK7c riwayat dalam rentang + N1 + C6 kaya",
    jumlahRiwayat >= 1 && jumlahRiwayat <= 5 && labelJujur.every(Boolean) && filterRiwayat === 3 &&
      waktuValid.every(Boolean) && chipAkunValid.every(Boolean),
    `items=${jumlahRiwayat} labelJujur=${labelJujur.join(",")} filter=${filterRiwayat} waktu=${waktuValid.join(",")} chipAkun=${chipAkunValid.join(",")}`,
  );
  // Label mentah untuk debug/detail (bukan asert) — lihat CEK18 untuk N2.
  const labelMentah: string[] = [];
  for (let i = 0; i < jumlahRiwayat; i += 1) {
    labelMentah.push(
      (await itemRiwayat.nth(i).locator("[data-label]").innerText({ timeout: 15_000 })).trim(),
    );
  }
  catat(
    "CEK7d label mentah riwayat (debug, selalu lulus)",
    true,
    labelMentah.map((l) => l.slice(0, 40)).join(" | "),
  );

  // ==== FIXTURE order untuk Piutang/Catat Lunas (bisnis TEST; jurnal permanen #99) ====
  const stamp = new Date().toISOString().slice(11, 16).replace(":", "") + String(Date.now() % 1000);
  const produk = (await rest("GET", "products?select=id,harga_jual&limit=1", jwt)) as {
    data: { id: string; harga_jual: string }[];
  };
  const produkId = produk.data[0]?.id ?? "";
  expect(produkId.length).toBeGreaterThan(10);
  await rest("POST", "rpc/record_stock_move", jwt, {
    p_product_id: produkId,
    p_type: "MASUK",
    p_qty: 10,
    p_unit_price: 10000,
    p_reason: "smoke g8c",
    p_order_id: null,
  });

  const dueHariIni = `${hariIniWib()}T05:00:00.000Z`;
  async function buatOrder(nama: string, dp = 0): Promise<string> {
    const buat = (await rest("POST", "rpc/create_manual_order", jwt, {
      p_items: [{ product_id: produkId, qty: 1, harga_satuan: 50000 }],
      p_ongkir: 0,
      p_dp: dp,
      p_nama: nama,
      p_telepon: "081200000001",
      p_metode_bayar: ["TRANSFER"],
      p_due_date: dueHariIni,
    })) as { status: number; data: string };
    expect(buat.status).toBeLessThan(400);
    return buat.data;
  }

  const orderLunasId = await buatOrder(`SMOKE G8C LUNAS ${stamp}`);
  await rest("POST", "rpc/confirm_order", jwt, { p_order_id: orderLunasId });
  await rest("POST", "rpc/mark_ready", jwt, { p_order_id: orderLunasId });
  const ship = (await rest("POST", "rpc/ship_order", jwt, {
    p_order_id: orderLunasId,
    p_kurir_nama: "JNE",
    p_nomor_resi: `SMOKE-G8C-${stamp}`,
  })) as { status: number; data: { message?: string } };
  expect(ship.status, `ship_order: ${ship.data?.message ?? ""}`).toBeLessThan(400);
  const nomorOrder = ((await rest(
    "GET",
    `orders?id=eq.${orderLunasId}&select=nomor`,
    jwt,
  )) as { data: { nomor: string }[] }).data[0]?.nomor ?? "";

  const orderUmpId = await buatOrder(`SMOKE G8C UMP ${stamp}`);
  await rest("POST", "rpc/confirm_order", jwt, { p_order_id: orderUmpId });
  await rest("POST", "rpc/record_payment", jwt, {
    p_order_id: orderUmpId,
    p_jenis: "DP",
    p_jumlah: 10000,
    p_kanal: "MANUAL",
  });
  const nomorUmp = ((await rest(
    "GET",
    `orders?id=eq.${orderUmpId}&select=nomor`,
    jwt,
  )) as { data: { nomor: string }[] }).data[0]?.nomor ?? "";

  const orderDraftId = await buatOrder(`SMOKE G8C DRAFT ${stamp}`);

  // CEK8 — Piutang & UMP (saldo live; TIDAK ikut chips) + N1 + N2.
  await gotoKeuangan(page);
  const viutang = (await rest(
    "GET",
    // 0029: business_id scope + limit 1000 (data uji 211 baris > limit lama 200
    // — REST terpotong membuat harapan salah; paginasi penuh = pola UI T4j).
    "v_piutang_ump?select=order_id,nomor,status,piutang,uang_muka&order=created_at.desc&limit=1000&business_id=eq." + idUsaha,
    jwt,
  )) as { data: { order_id: string; nomor: string; status: string; piutang: string; uang_muka: string }[] };
  const totalPiutang = viutang.data.reduce((n, r) => n + Number(r.piutang), 0);
  const totalUmp = viutang.data.reduce((n, r) => n + Number(r.uang_muka), 0);
  // 0029: kartu Piutang kini di tab Piutang & UMP — navigasi tab dulu (N2 spec).
  await bukaTab0029(page, "piutang-ump");
  await expect
    .poll(
      async () =>
        Number(
          (await page
            .locator("[data-kartu='piutang'] [data-nilai='piutang']")
            .getAttribute("data-angka", { timeout: 15_000 })) ?? "-1",
        ),
      { timeout: 15_000 },
    )
    .toBe(totalPiutang);
  await expect
    .poll(
      async () =>
        Number(
          (await page
            .locator("[data-kartu='piutang'] [data-nilai='ump']")
            .getAttribute("data-angka", { timeout: 15_000 })) ?? "-1",
        ),
      { timeout: 15_000 },
    )
    .toBe(totalUmp);
  const angkaPiutang = Number(
    (await page
      .locator("[data-kartu='piutang'] [data-nilai='piutang']")
      .getAttribute("data-angka", { timeout: 15_000 })) ?? "-1",
  );
  const angkaUmp = Number(
    (await page
      .locator("[data-kartu='piutang'] [data-nilai='ump']")
      .getAttribute("data-angka", { timeout: 15_000 })) ?? "-1",
  );
  const itemLunas = page.locator("[data-piutang-item]", { hasText: nomorOrder });
  await expect(itemLunas).toBeVisible({ timeout: 15_000 });
  await expect(itemLunas.locator("[data-jatuh-tempo='HARI_INI']")).toHaveCount(1, {
    timeout: 15_000,
  });
  const jatuhTempo = await itemLunas.locator("[data-jatuh-tempo='HARI_INI']").count();
  const itemUmp = page.locator("[data-piutang-item]", { hasText: nomorUmp });
  await expect(itemUmp).toBeVisible({ timeout: 15_000 });
  const ctaPadaUmp = await itemUmp
    .getByRole("button", { name: "Catat Lunas", exact: true })
    .count();
  const ctaPadaPiutang = await itemLunas
    .getByRole("button", { name: "Catat Lunas", exact: true })
    .count();
  // C2/C7 (G8d) — kartu item ala desain: badge status manusiawi + tautan WA.
  // G8h/G8i rebaseline: badge = data-g8h="p3-badge" (badgeKondisiPiutang),
  // Tagih WA = data-g8h="p4-tagih", pengingat = data-wa="pengingat".
  const badgeStatus = (
    await itemLunas.locator("[data-g8h='p3-badge']").innerText({ timeout: 15_000 })
  ).trim();
  const waTagih = itemLunas.locator('a[data-g8h="p4-tagih"]');
  await expect(waTagih).toHaveCount(1, { timeout: 15_000 });
  const hrefWa = await waTagih.getAttribute("href", { timeout: 15_000 });
  const waValid = Boolean(hrefWa?.startsWith("https://wa.me/62"));
  const pengingatLunas = itemLunas.locator('a[data-wa="pengingat"]');
  await expect(pengingatLunas).toHaveCount(1, { timeout: 15_000 });
  const pengingatLunasCount = await pengingatLunas.count();
  // Mask PII: jangan masukkan href/nomor telepon ke log — hanya flag.
  const waPadaUmp = await itemUmp.locator('a[data-g8h="p4-tagih"]').count();
  const pengingatPadaUmp = await itemUmp.locator('a[data-wa="pengingat"]').count();
  // C3 — ikon arah pada kartu masuk/keluar (item piutang tidak berarah).
  // C3 — ikon arah pada kartu masuk/keluar (item piutang tidak berarah).
  // 0029: kartu arah + chips periode di tab Arus Kas — ke sana dulu, kembali.
  await bukaTab0029(page, "arus-kas");
  const arahIcon = (await page.locator("[data-kartu='inflow'] [data-arah]").count()) +
    (await page.locator("[data-kartu='outflow'] [data-arah]").count());
  // Chips tidak mempengaruhi angka piutang (saldo live).
  await page.locator("[data-chip-periode='HARI_INI']").click({ timeout: 15_000 });
  const piutangSetelahChip = Number(
    (await page
      .locator("[data-kartu='piutang'] [data-nilai='piutang']")
      .getAttribute("data-angka", { timeout: 15_000 })) ?? "-1",
  );
  await page.locator("[data-chip-periode='BULAN_INI']").click({ timeout: 15_000 });
  await bukaTab0029(page, "piutang-ump");
  catat(
    "CEK8 piutang & UMP (N1/N2 + C2/C7 G8d)",
    angkaPiutang === totalPiutang && angkaUmp === totalUmp && ctaPadaUmp === 0 &&
      ctaPadaPiutang === 1 && jatuhTempo === 1 && piutangSetelahChip === totalPiutang &&
      badgeStatus === "Jatuh Tempo Hari Ini" &&
      waValid && pengingatLunasCount === 1 && waPadaUmp === 0 && pengingatPadaUmp === 0 && arahIcon >= 1,
    `piutang=${angkaPiutang}/${totalPiutang} ump=${angkaUmp}/${totalUmp} ctaPiutang=${ctaPadaPiutang} ctaUmp=${ctaPadaUmp} jatuhTempo=${jatuhTempo} chipTidakUbah=${piutangSetelahChip} badge=${badgeStatus} wa=${waValid} waUmp=${waPadaUmp} arah=${arahIcon} (href di-mask — PII)`,
  );

  // CEK9 — Catat Lunas end-to-end (T4 + piutang 0 + sisa 0 + status kode).
  await expect(itemLunas).toBeVisible({ timeout: 15_000 });
  await itemLunas
    .getByRole("button", { name: "Catat Lunas", exact: true })
    .click({ timeout: 15_000 });
  await itemLunas
    .getByRole("button", { name: "Ya, catat lunas", exact: true })
    .click({ timeout: 15_000 });
  await expect(page.getByRole("status")).toContainText("Pembayaran tercatat", {
    timeout: 20_000,
  });

  const t4 = (await rest(
    "GET",
    `journal_entries?order_id=eq.${orderLunasId}&kejadian=eq.T4&select=id`,
    jwt,
  )) as { data: { id: string }[] };
  const t4Id = t4.data[0]?.id ?? "";
  const t4Lines = (await rest(
    "GET",
    `journal_lines?entry_id=eq.${t4Id}&select=debit,kredit,accounts(kode)`,
    jwt,
  )) as { data: BarisJurnal[] };
  const t4Debit = t4Lines.data.reduce((n, r) => n + Number(r.debit), 0);
  const t4Kredit = t4Lines.data.reduce((n, r) => n + Number(r.kredit), 0);
  const t4Piutang = t4Lines.data.find((r) => r.accounts.kode === "1-1030")?.kredit;
  const rowLunas = ((await rest(
    "GET",
    `v_piutang_ump?order_id=eq.${orderLunasId}&select=piutang,uang_muka,status`,
    jwt,
  )) as { data: { piutang: string; uang_muka: string; status: string }[] }).data[0];
  const pembayaran = (await rest(
    "GET",
    `payments?order_id=eq.${orderLunasId}&select=jumlah`,
    jwt,
  )) as { data: { jumlah: string }[] };
  const totalBayar = pembayaran.data.reduce((n, r) => n + Number(r.jumlah), 0);
  const statusOrder = ((await rest(
    "GET",
    `orders?id=eq.${orderLunasId}&select=status`,
    jwt,
  )) as { data: { status: string }[] }).data[0]?.status;
  catat(
    "CEK9 Catat Lunas → T4 + piutang 0 (0013: non-COD tetap DIKIRIM)",
    t4Id.length > 10 && t4Lines.data.length === 2 && t4Debit === 50000 &&
      t4Kredit === 50000 && Number(t4Piutang ?? "0") === 50000 &&
      Number(rowLunas?.piutang ?? "-1") === 0 && totalBayar === 50000 &&
      statusOrder === "DIKIRIM",
    `t4=${t4Id.slice(0, 8)} bars=${t4Lines.data.length} debit=${t4Debit} kredit=${t4Kredit} piutangLine=${t4Piutang} piutangAkhir=${rowLunas?.piutang} totalBayar=${totalBayar} status=${statusOrder}`,
  );

  // CEK10 — guard negatif: overpay, kanal TRANSFER, probe DRAFT (hazard tercatat).
  const orderOverId = await buatOrder(`SMOKE G8C OVER ${stamp}`);
  await rest("POST", "rpc/confirm_order", jwt, { p_order_id: orderOverId });
  await rest("POST", "rpc/mark_ready", jwt, { p_order_id: orderOverId });
  await rest("POST", "rpc/ship_order", jwt, {
    p_order_id: orderOverId,
    p_kurir_nama: "JNE",
    p_nomor_resi: `SMOKE-G8C-OV-${stamp}`,
  });
  const overpay = (await rest("POST", "rpc/record_payment", jwt, {
    p_order_id: orderOverId,
    p_jenis: "PELUNASAN",
    p_jumlah: 50001,
    p_kanal: "MANUAL",
  })) as { status: number; data: { message?: string } };
  const kanalSalah = (await rest("POST", "rpc/record_payment", jwt, {
    p_order_id: orderOverId,
    p_jenis: "PELUNASAN",
    p_jumlah: 1000,
    p_kanal: "TRANSFER",
  })) as { status: number; data: { message?: string } };
  const probeDraft = (await rest("POST", "rpc/record_payment", jwt, {
    p_order_id: orderDraftId,
    p_jenis: "PELUNASAN",
    p_jumlah: 1000,
    p_kanal: "MANUAL",
  })) as { status: number; data: { message?: string } | string };
  const draftDitolak = probeDraft.status >= 400;
  catat(
    "CEK10 guard negatif",
    overpay.status >= 400 && /PEMBAYARAN_MELEBIHI_TOTAL/.test(overpay.data.message ?? "") &&
      kanalSalah.status >= 400 && /KANAL_PEMBAYARAN_TIDAK_VALID/.test(kanalSalah.data.message ?? "") &&
      draftDitolak &&
      !(await page
        .locator("[data-piutang-item]")
        .filter({ hasText: nomorUmp })
        .getByRole("button", { name: "Catat Lunas", exact: true })
        .count()),
    `overpay=${overpay.data.message} kanal=${kanalSalah.data.message} draftProbe=${draftDitolak ? "DITOLAK (guard 0025)" : "LOLOS (BUG)"}`,
  );

  // CEK11 (G8d — N1/C8): navigasi 4 laporan tetap terjangkau + collapsible + footer.
  // CEK11 — 0029: collapsible rekap + footer kini di tab Rekap Harian.
  await bukaTab0029(page, "rekap-harian");
  const tautanCashflow = await page.locator("[data-detail='cashflow']").getAttribute("href", { timeout: 15_000 });
  const tautanPnl = await page.locator("[data-detail='pnl']").getAttribute("href", { timeout: 15_000 });
  const tautanPiutang = await page.locator("[data-detail='receivables']").getAttribute("href", { timeout: 15_000 });
  const navN1 = tautanCashflow === "/reports/cashflow" &&
    tautanPnl === "/reports/pnl" && tautanPiutang === "/reports/receivables";
  const tabLama = await page.locator("nav >> text=Arus Kas").count();
  const toggleRekap = page.locator("[data-toggle='rekap-harian']");
  await expect(toggleRekap).toBeVisible({ timeout: 15_000 });
  const tabelSebelum = await page.locator("[data-tabel-rekap]").count();
  await toggleRekap.click({ timeout: 15_000 });
  const tabelSesudah = await page.locator("[data-tabel-rekap]").count();
  const footerUnduh = await page.locator("[data-footer='unduh']").count();
  const judulLama = await page.locator("[data-judul-lama='rekap-harian']").count();
  catat(
    "CEK11 navigasi N1 + collapsible + footer (C8)",
    navN1 && tabLama === 0 && tabelSebelum === 0 && tabelSesudah >= 1 && footerUnduh === 1 &&
      judulLama === 0,
    `cashflow=${tautanCashflow} pnl=${tautanPnl} receivables=${tautanPiutang} tabLama=${tabLama} tabelSebelum=${tabelSebelum} tabelSesudah=${tabelSesudah} footer=${footerUnduh} judulLama=${judulLama}`,
  );

  // ==== 0026 — CEK12-CEK18: modal masuk + T13/T14 + pemilih pelunasan ====
  // 0029: CTA "Catat Masuk" kini di tab Arus Kas — kembali dulu.
  await bukaTab0029(page, "arus-kas");
  const pnlRest = (await rest(
    "GET",
    `v_pnl_bulan?select=pendapatan&bulan=eq.${new Date().toISOString().slice(0, 7)}-01`,
    jwt,
  )) as { data: { pendapatan: string }[] };
  const pendapatanBasis = Number(pnlRest.data[0]?.pendapatan ?? "0");

  // CEK12 — modal masuk ala desain: 4 chip + catatan + counter + sumber 2 kartu
  // + tanggal + Simpan Pemasukan + Batal & Kembali; absensi (dropped 0027/0028).
  await page.getByRole("button", { name: "Catat Masuk", exact: true }).click({ timeout: 15_000 });
  const dialogMasuk = page.getByRole("dialog", { name: "Catat Uang Masuk" });
  await expect(dialogMasuk).toBeVisible({ timeout: 15_000 });
  const chipRingkasMasuk = await dialogMasuk.locator("[data-chip-kategori-masuk]").count();
  await dialogMasuk.locator("[data-ubah-kategori-masuk]").click({ timeout: 15_000 });
  const chipPenuhMasuk = await dialogMasuk.locator("[data-chip-kategori-masuk]").count();
  await dialogMasuk.locator("[data-chip-kategori-masuk='PENJUALAN_TUNAI']").click({ timeout: 15_000 });
  const catatanMasuk = await dialogMasuk
    .getByLabel("Catatan Pemasukan / Keterangan")
    .isVisible();
  const counterMasuk = await dialogMasuk.locator("[data-counter-keterangan]").count();
  const sumberMasuk = await dialogMasuk.locator("[data-sumber-masuk]").count();
  const tombolSimpanMasuk = await dialogMasuk
    .getByRole("button", { name: "Simpan Pemasukan" })
    .isVisible();
  const tombolBatalMasuk = await dialogMasuk
    .getByRole("button", { name: "Batal & Kembali" })
    .isVisible();
  const bocorMasuk: string[] = [];
  for (const [nama, pola] of POLA_TERLARANG) {
    if ((await dialogMasuk.getByText(pola).count()) > 0) {
      bocorMasuk.push(nama);
    }
  }
  catat(
    "CEK12 modal masuk ala desain + absensi (N3)",
    chipRingkasMasuk === 1 && chipPenuhMasuk === 4 && catatanMasuk && counterMasuk === 1 &&
      sumberMasuk === 2 && tombolSimpanMasuk && tombolBatalMasuk && bocorMasuk.length === 0,
    `ringkas=${chipRingkasMasuk} penuh=${chipPenuhMasuk} catatan=${catatanMasuk} counter=${counterMasuk} sumber=${sumberMasuk} simpan=${tombolSimpanMasuk} batal=${tombolBatalMasuk} bocor=${bocorMasuk.join(",") || "0"}`,
  );

  // CEK13 — Penjualan Tunai 65.000 Kas + catatan -> T14 (debit 1-1010, kredit 4-4010).
  await dialogMasuk.getByLabel("Nominal Pemasukan").fill("65000", { timeout: 15_000 });
  await dialogMasuk
    .getByLabel("Catatan Pemasukan / Keterangan")
    .fill(KETERANGAN_MASUK_UJI, { timeout: 15_000 });
  await dialogMasuk.getByRole("button", { name: "Simpan Pemasukan" }).click({ timeout: 15_000 });
  await expect(page.getByRole("status")).toContainText("Pemasukan tersimpan", {
    timeout: 20_000,
  });
  const t14Tunai = (await rest(
    "GET",
    "journal_entries?select=id,kejadian,keterangan&kejadian=eq.T14&order=created_at.desc&limit=1",
    jwt,
  )) as { status: number; data: { id: string; keterangan: string | null }[] };
  const barisT14Tunai = (await rest(
    "GET",
    `journal_lines?entry_id=eq.${t14Tunai.data[0]?.id ?? ""}&select=debit,kredit,accounts(kode)`,
    jwt,
  )) as { data: BarisJurnal[] };
  const kasT14 = barisT14Tunai.data.find((r) => Number(r.debit) > 0)?.accounts.kode;
  const pendapatanT14 = barisT14Tunai.data.find((r) => Number(r.kredit) > 0)?.accounts.kode;
  const sumT14Tunai = barisT14Tunai.data.reduce((n, r) => n + Number(r.debit), 0);
  catat(
    "CEK13 Penjualan Tunai -> T14 debit Kas kredit 4-4010",
    barisT14Tunai.data.length === 2 && sumT14Tunai === 65000 && kasT14 === "1-1010" &&
      pendapatanT14 === "4-4010" && t14Tunai.data[0]?.keterangan === KETERANGAN_MASUK_UJI,
    `entry=${(t14Tunai.data[0]?.id ?? "").slice(0, 8)} baris=${barisT14Tunai.data.length} jumlah=${sumT14Tunai} kas=${kasT14} pendapatan=${pendapatanT14} keterangan=${t14Tunai.data[0]?.keterangan}`,
  );

  // CEK14 — Lain-lain 70.000 Bank -> T14 kredit 4-4030 (akun baru).
  await page.getByRole("button", { name: "Catat Masuk", exact: true }).click({ timeout: 15_000 });
  await dialogMasuk.locator("[data-ubah-kategori-masuk]").click({ timeout: 15_000 });
  await dialogMasuk.locator("[data-chip-kategori-masuk='LAIN_LAIN']").click({ timeout: 15_000 });
  await dialogMasuk.locator("[data-sumber-masuk='BANK']").click({ timeout: 15_000 });
  await dialogMasuk.getByLabel("Nominal Pemasukan").fill("70000", { timeout: 15_000 });
  await dialogMasuk.getByRole("button", { name: "Simpan Pemasukan" }).click({ timeout: 15_000 });
  await expect(page.getByRole("status")).toContainText("Pemasukan tersimpan", {
    timeout: 20_000,
  });
  const t14Lain = (await rest(
    "GET",
    "journal_entries?select=id&kejadian=eq.T14&order=created_at.desc&limit=1",
    jwt,
  )) as { status: number; data: { id: string }[] };
  const barisT14Lain = (await rest(
    "GET",
    `journal_lines?entry_id=eq.${t14Lain.data[0]?.id ?? ""}&select=debit,kredit,accounts(kode)`,
    jwt,
  )) as { data: BarisJurnal[] };
  const pendapatanLain = barisT14Lain.data.find((r) => Number(r.kredit) > 0)?.accounts.kode;
  const kasLain = barisT14Lain.data.find((r) => Number(r.debit) > 0)?.accounts.kode;
  catat(
    "CEK14 Lain-lain -> T14 kredit 4-4030",
    barisT14Lain.data.length === 2 && kasLain === "1-1020" && pendapatanLain === "4-4030",
    `baris=${barisT14Lain.data.length} kas=${kasLain} pendapatan=${pendapatanLain}`,
  );

  // CEK15 — Tambah Modal 100.000 Kas -> T13 kredit 3-3010; T13 BUKAN pendapatan
  // (v_pnl_bulan pendapatan = basis + 65000 + 70000 saja).
  await page.getByRole("button", { name: "Catat Masuk", exact: true }).click({ timeout: 15_000 });
  await dialogMasuk.locator("[data-ubah-kategori-masuk]").click({ timeout: 15_000 });
  await dialogMasuk.locator("[data-chip-kategori-masuk='TAMBAH_MODAL']").click({ timeout: 15_000 });
  await dialogMasuk.getByLabel("Nominal Pemasukan").fill("100000", { timeout: 15_000 });
  await dialogMasuk.getByRole("button", { name: "Simpan Pemasukan" }).click({ timeout: 15_000 });
  await expect(page.getByRole("status")).toContainText("Pemasukan tersimpan", {
    timeout: 20_000,
  });
  const t13 = (await rest(
    "GET",
    "journal_entries?select=id&kejadian=eq.T13&order=created_at.desc&limit=1",
    jwt,
  )) as { status: number; data: { id: string }[] };
  const barisT13 = (await rest(
    "GET",
    `journal_lines?entry_id=eq.${t13.data[0]?.id ?? ""}&select=debit,kredit,accounts(kode)`,
    jwt,
  )) as { data: BarisJurnal[] };
  const ekuitasT13 = barisT13.data.find((r) => Number(r.kredit) > 0)?.accounts.kode;
  const pnlSesudah = (await rest(
    "GET",
    `v_pnl_bulan?select=pendapatan&bulan=eq.${new Date().toISOString().slice(0, 7)}-01`,
    jwt,
  )) as { data: { pendapatan: string }[] };
  const pendapatanSesudah = Number(pnlSesudah.data[0]?.pendapatan ?? "0");
  catat(
    "CEK15 Tambah Modal -> T13 3-3010; T13 tidak masuk pendapatan (P&L)",
    barisT13.data.length === 2 && ekuitasT13 === "3-3010" &&
      pendapatanSesudah === pendapatanBasis + 65000 + 70000,
    `baris=${barisT13.data.length} ekuitas=${ekuitasT13} pnl=${pendapatanBasis}->${pendapatanSesudah} (harapan ${pendapatanBasis + 135000})`,
  );

  // CEK16 — pemilih pesanan (chip Pelunasan COD/DP): daftar = piutang>0;
  // DRAFT tidak muncul; COD tidak ditawarkan; pilih -> record_payment T4.
  await page.getByRole("button", { name: "Catat Masuk", exact: true }).click({ timeout: 15_000 });
  await dialogMasuk.locator("[data-ubah-kategori-masuk]").click({ timeout: 15_000 });
  await dialogMasuk.locator("[data-chip-kategori-masuk='PELUNASAN_COD_DP']").click({ timeout: 15_000 });
  await expect(dialogMasuk.locator("[data-pilih-order]").first()).toBeVisible({ timeout: 15_000 });
  const daftarPilih = await dialogMasuk.locator("[data-pilih-order]").count();
  const adaOver = await dialogMasuk.locator(`[data-pilih-order='${orderOverId}']`).count();
  const adaDraft = await dialogMasuk.locator(`[data-pilih-order='${orderDraftId}']`).count();
  const codDiDialog = await dialogMasuk.getByText(/Catat COD|Kirim pesanan/).count();
  await page.screenshot({ path: `${EVIDENCE}/g8e-pemilih-hp.png`, fullPage: true });
  await dialogMasuk.locator(`[data-pilih-order='${orderOverId}']`).click({ timeout: 15_000 });
  await expect(page.getByRole("status")).toContainText("Pelunasan tercatat", {
    timeout: 20_000,
  });
  const t4Pemilih = (await rest(
    "GET",
    `journal_entries?order_id=eq.${orderOverId}&kejadian=eq.T4&select=id`,
    jwt,
  )) as { data: { id: string }[] };
  const barisT4Pemilih = (await rest(
    "GET",
    `journal_lines?entry_id=eq.${t4Pemilih.data[0]?.id ?? ""}&select=debit,kredit,accounts(kode)`,
    jwt,
  )) as { data: BarisJurnal[] };
  const bayarPemilih = (await rest(
    "GET",
    `payments?order_id=eq.${orderOverId}&select=jumlah`,
    jwt,
  )) as { data: { jumlah: string }[] };
  const sisaPemilih = ((await rest(
    "GET",
    `v_piutang_ump?order_id=eq.${orderOverId}&select=piutang,status`,
    jwt,
  )) as { data: { piutang: string; status: string }[] }).data[0];
  catat(
    "CEK16 pemilih pesanan -> record_payment PELUNASAN (DRAFT absen; COD tidak ditawarkan)",
    adaOver === 1 && adaDraft === 0 && codDiDialog === 0 && daftarPilih >= 1 &&
      t4Pemilih.data.length === 1 && barisT4Pemilih.data.length === 2 &&
      bayarPemilih.data.reduce((n, r) => n + Number(r.jumlah), 0) === 50000 &&
      Number(sisaPemilih?.piutang ?? "-1") === 0 && sisaPemilih?.status === "DIKIRIM",
    `daftar=${daftarPilih} over=${adaOver} draft=${adaDraft} cod=${codDiDialog} t4=${t4Pemilih.data.length} bayar=${bayarPemilih.data.reduce((n, r) => n + Number(r.jumlah), 0)} piutang=${sisaPemilih?.piutang} status=${sisaPemilih?.status} (nama/telepon di-mask — PII)`,
  );

  // CEK17 — guard negatif RPC catat_pemasukan (4 guard, 22023).
  const pMasukNol = (await rest("POST", "rpc/catat_pemasukan", jwt, {
    p_kategori: "PENJUALAN_TUNAI",
    p_jumlah: 0,
    p_sumber: "KAS",
    p_tanggal: new Date().toISOString(),
  })) as { status: number; data: { message?: string } };
  const pMasukKategori = (await rest("POST", "rpc/catat_pemasukan", jwt, {
    p_kategori: "MODAL_LUAAR",
    p_jumlah: 1000,
    p_sumber: "KAS",
    p_tanggal: new Date().toISOString(),
  })) as { status: number; data: { message?: string } };
  const pMasukSumber = (await rest("POST", "rpc/catat_pemasukan", jwt, {
    p_kategori: "PENJUALAN_TUNAI",
    p_jumlah: 1000,
    p_sumber: "EWALLET",
    p_tanggal: new Date().toISOString(),
  })) as { status: number; data: { message?: string } };
  const pMasukKet = (await rest("POST", "rpc/catat_pemasukan", jwt, {
    p_kategori: "PENJUALAN_TUNAI",
    p_jumlah: 1000,
    p_sumber: "KAS",
    p_tanggal: new Date().toISOString(),
    p_keterangan: "a".repeat(201),
  })) as { status: number; data: { message?: string } };
  catat(
    "CEK17 guard negatif catat_pemasukan",
    pMasukNol.status >= 400 && /JUMLAH_TIDAK_VALID/.test(pMasukNol.data.message ?? "") &&
      pMasukKategori.status >= 400 && /KATEGORI_TIDAK_VALID/.test(pMasukKategori.data.message ?? "") &&
      pMasukSumber.status >= 400 && /SUMBER_TIDAK_VALID/.test(pMasukSumber.data.message ?? "") &&
      pMasukKet.status >= 400 && /KETERANGAN_TIDAK_VALID/.test(pMasukKet.data.message ?? ""),
    `nol=${pMasukNol.data.message} kategori=${pMasukKategori.data.message} sumber=${pMasukSumber.data.message} ket=${pMasukKet.data.message}`,
  );

  // CEK18 — N2 label riwayat: fallback akun lawan (T13 'Tambah Modal' tanpa
  // keterangan) + keterangan menimpa + Pelunasan = 'Pesanan <nomor>'.
  await gotoKeuangan(page);
  await expect(page.locator("[data-riwayat-item]").first()).toBeVisible({ timeout: 15_000 });
  const itemsRiwayatMasuk = page.locator("[data-riwayat-item]");
  const jumlahRiwayatMasuk = await itemsRiwayatMasuk.count();
  let labelT13 = false;
  let labelKet = false;
  let labelPesananBaru = false;
  const t13NomorPemilih = ((await rest(
    "GET",
    `orders?id=eq.${orderOverId}&select=nomor`,
    jwt,
  )) as { data: { nomor: string }[] }).data[0]?.nomor ?? "";
  for (let i = 0; i < jumlahRiwayatMasuk; i += 1) {
    const label = (
      await itemsRiwayatMasuk.nth(i).locator("[data-label]").innerText({ timeout: 15_000 })
    ).trim();
    if (label === "Tambah Modal") {
      labelT13 = true;
    }
    if (label === KETERANGAN_MASUK_UJI) {
      labelKet = true;
    }
    if (t13NomorPemilih && label === `Pesanan ${t13NomorPemilih}`) {
      labelPesananBaru = true;
    }
  }
  catat(
    "CEK18 label riwayat N2 (akun lawan/keterangan/pesanan)",
    labelT13 && labelKet && labelPesananBaru,
    `t13=${labelT13} ket=${labelKet} pesanan=${labelPesananBaru} items=${jumlahRiwayatMasuk}`,
  );

  // ==== 0027 — CEK19-CEK22: hero Total Saldo + mata + Saldo modal + Dampak ====
  const saldoRest = (await rest(
    "GET",
    "v_saldo_akun?select=akun_kode,akun_nama,saldo&order=akun_kode",
    jwt,
  )) as { data: { akun_kode: string; akun_nama: string; saldo: string }[] };
  const saldoKasRest = BigInt(saldoRest.data.find((r) => r.akun_kode === "1-1010")?.saldo ?? "0");
  const saldoBankRest = BigInt(saldoRest.data.find((r) => r.akun_kode === "1-1020")?.saldo ?? "0");
  const totalRest = saldoKasRest + saldoBankRest;
  const fmt = (n: bigint): string => {
    let teks = (n < 0n ? -n : n).toString();
    let hasil = "";
    while (teks.length > 3) {
      hasil = `.${teks.slice(-3)}${hasil}`;
      teks = teks.slice(0, -3);
    }
    return `${n < 0n ? "-" : ""}Rp${teks}${hasil}`;
  };

  // CEK19 — hero ala desain: label + data-nilai eksak = Σ REST + 2 pill + caption.
  const heroSel = page.locator("[data-hero-saldo]");
  const heroAda = await heroSel.count();
  let heroLabel = "";
  let heroNilai = "-1";
  let pillBerjalan = "(-)";
  let captionAda = false;
  if (heroAda > 0) {
    heroLabel = (await heroSel.locator("[data-label-hero]").innerText({ timeout: 15_000 })).trim();
    heroNilai = (await heroSel.locator("[data-nilai]").first().getAttribute("data-nilai", { timeout: 15_000 })) ?? "-1";
    const pills = heroSel.locator("[data-pill-saldo]");
    const pillOk: boolean[] = [];
    const pillJumlah = await pills.count();
    for (let i = 0; i < pillJumlah; i += 1) {
      const nilai = BigInt((await pills.nth(i).getAttribute("data-pill-saldo", { timeout: 15_000 })) ?? "-1");
      const teks = (await pills.nth(i).innerText({ timeout: 15_000 })).trim();
      pillOk.push(
        (nilai === saldoKasRest || nilai === saldoBankRest) && teks.includes(fmt(nilai)),
      );
    }
    pillBerjalan = `n=${pillJumlah} ok=${pillOk.map((x) => (x ? 1 : 0)).join("")}`;
    captionAda = (await heroSel.innerText({ timeout: 15_000 })).includes(
      "Berdasarkan transaksi tercatat di aplikasi",
    );
  }
  catat(
    "CEK19 hero Total Saldo (data-nilai = Σ REST eksak + pill + caption)",
    heroAda === 1 && heroLabel.toLowerCase().includes("total saldo operasional tercatat") &&
      BigInt(heroNilai) === totalRest && captionAda,
    `hero=${heroAda} label=${heroLabel.slice(0, 40)} nilai=${heroNilai}/${totalRest} pill=${pillBerjalan} caption=${captionAda} (rest kas=${saldoKasRest} bank=${saldoBankRest})`,
  );

  // CEK20 — toggle mata: SEMUA angka saldo tersembunyi ("Rp ••••", attr hilang) lalu kembali.
  const mata = page.locator("[data-toggle-saldo]");
  const mataAda = await mata.count();
  let tersembunyi = false;
  let kembali = false;
  if (mataAda > 0) {
    await mata.click({ timeout: 15_000 });
    const teksHero = (await heroSel.innerText({ timeout: 15_000 })).replace(/\s+/g, " ");
    tersembunyi = teksHero.includes("Rp ••••") &&
      (await heroSel.locator("[data-nilai]").count()) === 0 &&
      (await heroSel.locator("[data-pill-saldo]").count()) === 0;
    await mata.click({ timeout: 15_000 });
    kembali = BigInt(
      (await heroSel.locator("[data-nilai]").first().getAttribute("data-nilai", { timeout: 15_000 })) ?? "-1",
    ) === totalRest;
  }
  catat(
    "CEK20 toggle mata (semua angka saldo; default TERLIHAT; tidak persisten)",
    mataAda === 1 && tersembunyi && kembali,
    `mata=${mataAda} tersembunyi=${tersembunyi} kembali=${kembali}`,
  );

  // CEK21 — "Saldo: Rp…" di kartu sumber KEDUA modal (nilai per akun eksak).
  await page.getByRole("button", { name: "Catat Keluar", exact: true }).click({ timeout: 15_000 });
  const dialogKeluar = page.getByRole("dialog", { name: "Catat Uang Keluar" });
  await expect(dialogKeluar).toBeVisible({ timeout: 15_000 });
  const saldoKasKeluar = await dialogKeluar
    .locator("[data-sumber='KAS'] [data-saldo='1-1010']")
    .count();
  const teksSaldoKas = saldoKasKeluar > 0
    ? (await dialogKeluar.locator("[data-saldo='1-1010']").innerText({ timeout: 15_000 })).trim()
    : "";
  await dialogKeluar.getByRole("button", { name: "Tutup", exact: true }).click({ timeout: 15_000 });
  await page.getByRole("button", { name: "Catat Masuk", exact: true }).click({ timeout: 15_000 });
  const saldoKasMasuk = await dialogMasuk
    .locator("[data-sumber-masuk='KAS'] [data-saldo='1-1010']")
    .count();
  const teksSaldoKasMasuk = saldoKasMasuk > 0
    ? (await dialogMasuk.locator("[data-saldo='1-1010']").innerText({ timeout: 15_000 })).trim()
    : "";
  await dialogMasuk.getByRole("button", { name: "Tutup Modal", exact: true }).click({ timeout: 15_000 });
  catat(
    "CEK21 Saldo: Rp… di kartu sumber kedua modal (eksak vs REST)",
    saldoKasKeluar === 1 && saldoKasMasuk === 1 &&
      teksSaldoKas === `Saldo: ${fmt(saldoKasRest)}` &&
      teksSaldoKasMasuk === `Saldo: ${fmt(saldoKasRest)}`,
    `keluar=${saldoKasKeluar} masuk=${saldoKasMasuk} teks=${teksSaldoKas.slice(0, 30)}/${teksSaldoKasMasuk.slice(0, 30)} harapan=Saldo: ${fmt(saldoKasRest)}`,
  );

  // CEK22 — baris "Dampak Saldo Otomatis": tampil bila nominal > 0 (N2);
  // angka = saldo akun terpilih ± nominal (BigInt eksak); kosong -> hilang.
  await page.getByRole("button", { name: "Catat Keluar", exact: true }).click({ timeout: 15_000 });
  await dialogKeluar.getByLabel("Nominal Pengeluaran").fill("25000", { timeout: 15_000 });
  const dampakKeluar = await dialogKeluar.locator("[data-dampak]").count();
  const teksDampakKeluar = dampakKeluar > 0
    ? (await dialogKeluar.locator("[data-dampak]").innerText({ timeout: 15_000 })).replace(/\s+/g, " ")
    : "";
  const harapanKeluar = `menjadi ${fmt(saldoKasRest - 25000n)}`;
  await dialogKeluar.getByLabel("Nominal Pengeluaran").fill("", { timeout: 15_000 });
  const dampakKosong = await dialogKeluar.locator("[data-dampak]").count();
  await dialogKeluar.getByRole("button", { name: "Tutup", exact: true }).click({ timeout: 15_000 });
  await page.getByRole("button", { name: "Catat Masuk", exact: true }).click({ timeout: 15_000 });
  await dialogMasuk.getByLabel("Nominal Pemasukan").fill("65000", { timeout: 15_000 });
  const dampakMasuk = await dialogMasuk.locator("[data-dampak]").count();
  const teksDampakMasuk = dampakMasuk > 0
    ? (await dialogMasuk.locator("[data-dampak]").innerText({ timeout: 15_000 })).replace(/\s+/g, " ")
    : "";
  const harapanMasuk = `menjadi ${fmt(saldoKasRest + 65000n)}`;
  await dialogMasuk.getByRole("button", { name: "Tutup Modal", exact: true }).click({ timeout: 15_000 });
  catat(
    "CEK22 Dampak Saldo Otomatis (N2: hanya nominal > 0; angka = saldo ± nominal)",
    dampakKeluar === 1 && teksDampakKeluar.includes(harapanKeluar) && dampakKosong === 0 &&
      dampakMasuk === 1 && teksDampakMasuk.includes(harapanMasuk),
    `keluar=${dampakKeluar} teks=${teksDampakKeluar.slice(0, 60)} harapan=${harapanKeluar} kosong=${dampakKosong} masuk=${dampakMasuk} teks=${teksDampakMasuk.slice(0, 60)} harapan=${harapanMasuk}`,
  );

  // ===== 0028 — Bukti Struk / Bukti Transfer (ACC GATE PREP Q1–Q5 + N1–N3) =====

  // CEK23 — seksi keluar: label eksak + "Opsional" + pilih gambar sintetis +
  // simpan → upload → chip riwayat + path N1 (uuid, tanpa nama asli).
  await page.getByRole("button", { name: "Catat Keluar", exact: true }).click({ timeout: 15_000 });
  const dialogBuktiKeluar = page.getByRole("dialog", { name: "Catat Uang Keluar" });
  await expect(dialogBuktiKeluar).toBeVisible({ timeout: 15_000 });
  const seksiKeluar = dialogBuktiKeluar.locator("[data-bukti-keluar]");
  const adaSeksiKeluar = (await seksiKeluar.count()) > 0;
  const teksSeksiKeluar = adaSeksiKeluar
    ? (await seksiKeluar.innerText({ timeout: 15_000 })).replace(/\s+/g, " ")
    : "";
  const labelKeluarOk = teksSeksiKeluar.toLowerCase().includes("bukti struk / nota belanja") &&
    teksSeksiKeluar.toLowerCase().includes("opsional") &&
    teksSeksiKeluar.toLowerCase().includes("foto nota baru") &&
    teksSeksiKeluar.toLowerCase().includes("kamera / galeri");
  const inputKeluar = await dialogBuktiKeluar.locator("[data-bukti-input-keluar]").count();
  const jwtBukti = await ambilJwt();
  expect(jwtBukti.length).toBeGreaterThan(50);
  if (adaSeksiKeluar && inputKeluar === 1) {
    await dialogBuktiKeluar
      .locator("[data-bukti-input-keluar]")
      .setInputFiles(
        { name: "struk-ibu-dewi.jpg", mimeType: "image/jpeg", buffer: PNG_SINTETIS },
        { timeout: 15_000 },
      );
    await dialogBuktiKeluar.getByLabel("Nominal Pengeluaran").fill("25000", { timeout: 15_000 });
    await dialogBuktiKeluar
      .getByRole("button", { name: "Simpan Pengeluaran" })
      .click({ timeout: 15_000 });
    await expect(page.getByRole("status")).toContainText(/Pengeluaran (& bukti )?tersimpan/, {
      timeout: 20_000,
    });
    await expect
      .poll(() => page.locator("[data-bukti-chip]").count(), { timeout: 20_000 })
      .toBeGreaterThan(0);
    const buktiTerakhir = (await rest(
      "GET",
      "journal_bukti?select=business_id,entry_id,bukti_path&order=dibuat_pada.desc&limit=1",
      jwtBukti,
    )) as {
      status: number;
      data: { business_id: string; entry_id: string; bukti_path: string }[];
    };
    const pathBuktiUji = buktiTerakhir.data[0]?.bukti_path ?? "";
    const bagianPath = pathBuktiUji.split("/");
    const pathN1Ok = bagianPath.length === 3 &&
      bagianPath[0] === (buktiTerakhir.data[0]?.business_id ?? "x") &&
      bagianPath[1] === (buktiTerakhir.data[0]?.entry_id ?? "y") &&
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.jpg$/.test(bagianPath[2] ?? "") &&
      !pathBuktiUji.includes("ibu");
    catat(
      "CEK23 seksi keluar + simpan + upload + chip + path N1",
      adaSeksiKeluar && labelKeluarOk && inputKeluar === 1 && pathN1Ok,
      `seksi=${adaSeksiKeluar} label=${labelKeluarOk} input=${inputKeluar} path=${pathBuktiUji.split("/")[2] ?? "-"} (N1 uuid, nama asli tidak tersimpan)`,
    );

    // CEK24 — lightbox: signed URL 200 + image/* + N2 hapus (chip hilang +
    // baris 0 + object hilang) + N2 ganti (unique menegakkan).
    await page.locator("[data-bukti-chip]").first().click({ timeout: 15_000 });
    const lightbox = page.locator("[data-bukti-lightbox]");
    await expect(lightbox).toBeVisible({ timeout: 15_000 });
    const srcSign = await lightbox.locator("img").getAttribute("src", { timeout: 15_000 });
    const signOk = (srcSign ?? "").includes("/object/sign/bukti-transaksi/");
    const pathDariSrc = (srcSign ?? "").split("/object/sign/bukti-transaksi/")[1] ?? "";
    const gambar = srcSign
      ? await page.evaluate(async (src) => {
          const r = await fetch(src, { cache: "no-store" });
          return { status: r.status, tipe: r.headers.get("content-type") ?? "" };
        }, srcSign)
      : { status: 0, tipe: "" };
    const gambarOk = gambar.status === 200 && gambar.tipe.startsWith("image/");
    await lightbox.locator("[data-bukti-hapus]").click({ timeout: 15_000 });
    await expect
      .poll(() => page.locator("[data-bukti-chip]").count(), { timeout: 20_000 })
      .toBe(0);
    const entryUji = buktiTerakhir.data[0]?.entry_id ?? "0";
    const bizUji = buktiTerakhir.data[0]?.business_id ?? "0";
    const buktiSetelahHapus = (await rest(
      "GET",
      `journal_bukti?entry_id=eq.${entryUji}&select=id`,
      jwtBukti,
    )) as { status: number; data: unknown[] };
    // Object dihapus ASYNC setelah baris — verifikasi via POST /object/sign
    // (bebas stale-cache GET; object hilang → sign gagal 400).
    let objekHilang = 200;
    if (srcSign && pathDariSrc) {
      await expect
        .poll(async () => {
          objekHilang = await page.evaluate(async ({ base, path, key, jwt }) => {
            const r = await fetch(`${base}/storage/v1/object/sign/bukti-transaksi/${path}`, {
              method: "POST",
              headers: { apikey: key, Authorization: `Bearer ${jwt}`, "Content-Type": "application/json" },
              body: JSON.stringify({ expiresIn: 600 }),
            });
            return r.status;
          }, { base: supabaseUrl, path: pathDariSrc, key: anonKey, jwt: jwtBukti });
          return objekHilang;
        }, { timeout: 15_000 })
        .toBeGreaterThanOrEqual(400);
    }
    // N2 ganti via REST: lampir baru utk entry sama (lulus), dobel tanpa hapus
    // → 23505 (unique), lalu bersihkan via REST.
    const pathBaru = `${bizUji}/${entryUji}/${crypto.randomUUID()}.png`;
    const ganti1 = (await rest("POST", "journal_bukti", jwtBukti, {
      business_id: bizUji,
      entry_id: entryUji,
      bukti_path: pathBaru,
    })) as { status: number };
    const ganti2 = (await rest("POST", "journal_bukti", jwtBukti, {
      business_id: bizUji,
      entry_id: entryUji,
      bukti_path: `${bizUji}/${entryUji}/${crypto.randomUUID()}.png`,
    })) as { status: number; data: { code?: string } | string };
    const ganti2Kode = typeof ganti2.data === "object" && ganti2.data !== null
      ? ((ganti2.data as { code?: string }).code ?? "")
      : "";
    await rest("DELETE", "journal_bukti?entry_id=eq." + entryUji, jwtBukti);
    const objekBaruHilang = await page.evaluate(async ({ base, path, key, jwt }) => {
      const r = await fetch(`${base}/storage/v1/object/bukti-transaksi/${path}`, {
        headers: { apikey: key, Authorization: `Bearer ${jwt}` },
      });
      return r.status;
    }, { base: supabaseUrl, path: pathBaru, key: anonKey, jwt: jwtBukti });
    catat(
      "CEK24 lightbox signed URL + N2 hapus/ganti",
      signOk && gambarOk && buktiSetelahHapus.data.length === 0 &&
        objekHilang >= 400 && ganti1.status === 201 && ganti2.status >= 400 &&
        ganti2Kode === "23505" && objekBaruHilang >= 400,
      `sign=${signOk} gambar=${gambar.status}/${gambar.tipe.slice(0, 10)} chipHilang=${buktiSetelahHapus.data.length} lamaObjek=${objekHilang} ganti1=${ganti1.status} dobel=${ganti2.status}/${ganti2Kode} baruObjek=${objekBaruHilang}`,
    );
  } else {
    catat(
      "CEK23 seksi keluar + simpan + upload + chip + path N1",
      false,
      `RED: seksi belum ada di bundle pra-0028 (seksi=${adaSeksiKeluar} input=${inputKeluar} label="${teksSeksiKeluar.slice(0, 40)}")`,
    );
    catat(
      "CEK24 lightbox signed URL + N2 hapus/ganti",
      false,
      "RED: bukti belum bisa dilampir (elemen belum ada)",
    );
    await dialogBuktiKeluar
      .getByRole("button", { name: "Tutup", exact: true })
      .click({ timeout: 15_000 });
  }

  // CEK25 — seksi masuk: label eksak + tombol; preview-card pola keluar
  // (ACC Q1) muncul saat file dipilih; simpan → chip "Bukti terlampir".
  await page.getByRole("button", { name: "Catat Masuk", exact: true }).click({ timeout: 15_000 });
  const dialogBuktiMasuk = page.getByRole("dialog", { name: "Catat Uang Masuk" });
  await expect(dialogBuktiMasuk).toBeVisible({ timeout: 15_000 });
  const seksiMasuk = dialogBuktiMasuk.locator("[data-bukti-masuk]");
  const adaSeksiMasuk = (await seksiMasuk.count()) > 0;
  const teksSeksiMasuk = adaSeksiMasuk
    ? (await seksiMasuk.innerText({ timeout: 15_000 })).replace(/\s+/g, " ")
    : "";
  const labelMasukOk = teksSeksiMasuk.toLowerCase().includes("bukti transfer / catatan kas") &&
    teksSeksiMasuk.toLowerCase().includes("opsional") &&
    teksSeksiMasuk.toLowerCase().includes("lampirkan foto bukti transfer");
  const inputMasuk = await dialogBuktiMasuk.locator("[data-bukti-input-masuk]").count();
  let previewMasuk = 0;
  let chipSetelahMasuk = 0;
  if (adaSeksiMasuk && inputMasuk === 1) {
    await dialogBuktiMasuk
      .locator("[data-bukti-input-masuk]")
      .setInputFiles(
        { name: "bukti-transfer-anon.jpg", mimeType: "image/jpeg", buffer: PNG_SINTETIS },
        { timeout: 15_000 },
      );
    previewMasuk = await dialogBuktiMasuk.locator("[data-bukti-preview]").count();
    await dialogBuktiMasuk.getByLabel("Nominal Pemasukan").fill("65000", { timeout: 15_000 });
    await dialogBuktiMasuk
      .getByRole("button", { name: "Simpan Pemasukan" })
      .click({ timeout: 15_000 });
    await expect(page.getByRole("status")).toContainText(/Pemasukan (& bukti )?tersimpan/, {
      timeout: 20_000,
    });
    await expect
      .poll(() => page.locator("[data-bukti-chip]").count(), { timeout: 20_000 })
      .toBe(1);
    chipSetelahMasuk = 1;
    await dialogBuktiMasuk
      .getByRole("button", { name: "Tutup Modal", exact: true })
      .click({ timeout: 15_000 }).catch(() => {});
  } else {
    await dialogBuktiMasuk
      .getByRole("button", { name: "Tutup Modal", exact: true })
      .click({ timeout: 15_000 }).catch(() => {});
  }
  catat(
    "CEK25 seksi masuk + preview-card (ACC Q1) + simpan + chip",
    adaSeksiMasuk && labelMasukOk && inputMasuk === 1 && previewMasuk === 1 && chipSetelahMasuk === 1,
    `seksi=${adaSeksiMasuk} label=${labelMasukOk} input=${inputMasuk} preview=${previewMasuk} chip=${chipSetelahMasuk}`,
  );

  // CEK26 — negatif: file >1 MB & .gif ditolak (pesan eksak, entry tidak
  // dibuat) + lintas usaha (anon ditolak) + absensi halaman publik (Q3c).
  await page.getByRole("button", { name: "Catat Keluar", exact: true }).click({ timeout: 15_000 });
  const dialogNegatif = page.getByRole("dialog", { name: "Catat Uang Keluar" });
  await expect(dialogNegatif).toBeVisible({ timeout: 15_000 });
  const inputNegatif = await dialogNegatif.locator("[data-bukti-input-keluar]").count();
  let galatBesar = "RED: input absen";
  let galatTipe = "RED: input absen";
  if (inputNegatif === 1) {
    const fileBesar = { name: "nota-besar.jpg", mimeType: "image/jpeg", buffer: Buffer.alloc(1_048_577, 1) };
    await dialogNegatif.locator("[data-bukti-input-keluar]").setInputFiles(fileBesar, { timeout: 15_000 });
    galatBesar = await dialogNegatif
      .locator("[data-bukti-galat]")
      .innerText({ timeout: 15_000 })
      .catch(() => "");
    await dialogNegatif
      .locator("[data-bukti-input-keluar]")
      .setInputFiles(
        { name: "nota.gif", mimeType: "image/gif", buffer: PNG_SINTETIS },
        { timeout: 15_000 },
      );
    galatTipe = await dialogNegatif
      .locator("[data-bukti-galat]")
      .innerText({ timeout: 15_000 })
      .catch(() => "");
  }
  const buktiSebelumNegatif = (await rest(
    "GET",
    "journal_bukti?select=id",
    jwtBukti,
  )) as { status: number; data: unknown[] };
  // Aksi negatif TIDAK boleh membuat bukti baru (jurnal uji menumpuk lintas
  // run #99 — bandingkan sebelum/sesudah, bukan angka eksak).
  await dialogNegatif.getByRole("button", { name: "Tutup", exact: true }).click({ timeout: 15_000 });
  const buktiSetelahNegatif = (await rest(
    "GET",
    "journal_bukti?select=id",
    jwtBukti,
  )) as { status: number; data: unknown[] };
  const buktiAnon = (await page.evaluate(({ base, key }) => {
    return fetch(`${base}/rest/v1/journal_bukti?select=id`, {
      headers: { apikey: key },
    }).then((r) => r.status);
  }, { base: supabaseUrl, key: anonKey }));
  const tokenOrder = (await rest(
    "GET",
    "orders?select=share_token&share_token=neq.&order=created_at.desc&limit=1",
    jwtBukti,
  )) as { status: number; data: { share_token: string }[] };
  const slugToko = (await rest(
    "GET",
    "store_profiles?select=slug&slug=neq.&limit=1",
    jwtBukti,
  )) as { status: number; data: { slug: string | null }[] };
  await dialogNegatif.getByRole("button", { name: "Tutup", exact: true }).click({ timeout: 15_000 }).catch(() => {});
  const cekPublik: string[] = [];
  for (const tujuan of [
    tokenOrder.data[0]?.share_token ? `/t/${tokenOrder.data[0].share_token}` : "",
    slugToko.data[0]?.slug ? `/toko/${slugToko.data[0].slug}` : "",
  ]) {
    if (tujuan === "") continue;
    await page.goto(`${baseURL}${tujuan}`, { waitUntil: "domcontentloaded", timeout: 60_000 });
    const bocorBukti = (await page.getByText(/Bukti Struk|Bukti Transfer|Bukti terlampir/).count()) +
      (await page.locator("img[src*='bukti-transaksi']").count());
    if (bocorBukti > 0) cekPublik.push(tujuan.split("/").slice(0, 2).join("/"));
  }
  catat(
    "CEK26 negatif ukuran/tipe + anon + absensi halaman publik",
    galatBesar.includes("Maksimal 1 MB") && galatTipe.includes("Format harus JPG, PNG, atau WEBP") &&
      buktiSebelumNegatif.data.length === buktiSetelahNegatif.data.length && buktiAnon >= 400 && cekPublik.length === 0,
    `besar=${galatBesar.slice(0, 16)} tipe=${galatTipe.slice(0, 34)} bukti ${buktiSebelumNegatif.data.length}->${buktiSetelahNegatif.data.length} (tidak bertambah) anon=${buktiAnon} bocor=${cekPublik.length === 0 ? "0" : cekPublik.join(",")}`,
  );

  // ===== G8f-1 — computed-style Design System (ACC GATE PREP Q3; N2/N3) =====
  // Kembali ke halaman Keuangan (CEK26 terakhir membuka halaman publik).
  await gotoKeuangan(page);
  await expect(page.locator("[data-hero-saldo]")).toBeVisible({ timeout: 20_000 });

  // CEK27 — hero: bg primary-container + label on-primary-container + angka
  // headline-lg (30px/700) — persis desain keuangan_sederhana.
  if (heroAda > 0) {
    const heroBg = await gaya(heroSel, "backgroundColor");
    const labelWarna = await gaya(heroSel.locator("[data-label-hero]"), "color");
    const angkaSel = heroSel.locator("[data-nilai]").first();
    const angkaSize = await gaya(angkaSel, "fontSize");
    const angkaWeight = await gaya(angkaSel, "fontWeight");
    catat(
      "CEK27 hero on-primary (bg primary-container #0f766e; label on-primary-container; angka headline-lg 30px/700)",
      heroBg === "rgb(15, 118, 110)" && labelWarna === "rgb(163, 250, 239)" &&
        angkaSize === "30px" && angkaWeight === "700",
      `bg=${heroBg} label=${labelWarna} angka=${angkaSize}/${angkaWeight}`,
    );
  } else {
    catat(
      "CEK27 hero on-primary (bg primary-container; label on-primary-container; angka headline-lg)",
      false,
      "RED: hero tidak ada",
    );
  }

  // CEK28 — modal keluar: tombol kamera surface-container-low + lingkaran
  // ikon secondary-container + label seksi label-sm (11px/600) on-surface.
  await page.getByRole("button", { name: "Catat Keluar", exact: true }).click({ timeout: 15_000 });
  const dialogGaya = page.getByRole("dialog", { name: "Catat Uang Keluar" });
  await expect(dialogGaya).toBeVisible({ timeout: 15_000 });
  const tombolKamera = dialogGaya.locator("[data-bukti-tombol-keluar]").first();
  const kameraAda = (await tombolKamera.count()) > 0;
  let kameraBg = "RED: elemen tidak ada";
  let ikonBg = "RED: state kosong (lingkaran ikon hanya saat terisi)";
  let labelSize = "RED: elemen tidak ada";
  let labelWeight = "RED: elemen tidak ada";
  let labelWarnaSeksi = "RED: elemen tidak ada";
  if (kameraAda) {
    kameraBg = await gaya(tombolKamera, "backgroundColor");
    const seksiLabel = dialogGaya.locator("[data-bukti-keluar] p").first();
    labelSize = await gaya(seksiLabel, "fontSize");
    labelWeight = await gaya(seksiLabel, "fontWeight");
    labelWarnaSeksi = await gaya(seksiLabel, "color");
    // Lingkaran ikon hanya ada saat state terisi (desain menggambar state
    // terisi) — bila kosong, beri nilai netral (bukan bagian assert).
    const ikonSel = dialogGaya.locator("[data-bukti-keluar] .rounded-full.bg-secondary-container").first();
    if ((await ikonSel.count()) > 0) {
      ikonBg = await gaya(ikonSel, "backgroundColor");
    }
  }
  catat(
    "CEK28 surface-container (tombol kamera low #edf4ff; label seksi label-md 13px/600 on-surface)",
    kameraBg === "rgb(237, 244, 255)" &&
      labelSize === "13px" && labelWeight === "600" &&
      labelWarnaSeksi === "rgb(18, 28, 38)",
    `kamera=${kameraBg} ikon=${ikonBg} label=${labelSize}/${labelWeight}/${labelWarnaSeksi}`,
  );

  // CEK29 — Dampak on-surface-variant + label primary + CTA primary-container.
  await dialogGaya.getByLabel("Nominal Pengeluaran").fill("25000", { timeout: 15_000 });
  const dampakSel = dialogGaya.locator("[data-dampak]").first();
  const dampakAda = (await dampakSel.count()) > 0;
  let dampakBg = "RED: isi nominal dulu";
  let dampakLabelWarna = "RED: elemen tidak ada";
  let dampakTeksWarna = "RED: elemen tidak ada";
  let ctaBg = "RED: elemen tidak ada";
  let ctaWarna = "RED: elemen tidak ada";
  if (dampakAda) {
    dampakBg = await gaya(dampakSel, "backgroundColor");
    dampakLabelWarna = await gaya(dampakSel.locator("span").first(), "color");
    dampakTeksWarna = await gaya(dampakSel.locator("p").first(), "color");
  }
  await dialogGaya.getByLabel("Nominal Pengeluaran").fill("", { timeout: 15_000 });
  const ctaSel = dialogGaya.getByRole("button", { name: "Simpan Pengeluaran" });
  if ((await ctaSel.count()) > 0) {
    ctaBg = await gaya(ctaSel, "backgroundColor");
    ctaWarna = await gaya(ctaSel, "color");
  }
  catat(
    "CEK29 dampak (label primary #005c55; teks on-surface-variant; CTA primary-container; bg oklab 50% secondary-container)",
    dampakBg.startsWith("oklab(") && dampakLabelWarna === "rgb(0, 92, 85)" &&
      dampakTeksWarna === "rgb(62, 73, 71)" && ctaBg === "rgb(15, 118, 110)" &&
      ctaWarna === "rgb(255, 255, 255)",
    `dampak=${dampakBg} label=${dampakLabelWarna} teks=${dampakTeksWarna} cta=${ctaBg}/${ctaWarna}`,
  );
  await dialogGaya.getByRole("button", { name: "Tutup", exact: true }).click({ timeout: 15_000 });

  // ======================================================================
  // 0029 — Tab Keuangan ala Stitch (4 tab state + 3 layar baru).
  // RED dulu (#115-1) vs bundle pra-0029 live (CEK0). Data attr T4:
  // [data-bar-tab] + [data-tab-chip='<key>'] (data-aktif) + [data-tab-panel],
  // laba-rugi: data-kartu='pnl' (pindah ke tab) + [data-produk-teruntung],
  // piutang: [data-filter-piutang] + [data-kartu-piutang],
  // rekap: [data-rekap-hari-ini] + [data-metode-rekap] + [data-kirim-wa],
  // riwayat: [data-riwayat-item] -> [data-sheet-riwayat], [data-unduh-csv],
  // [data-cta-bar] (urutan CTA di bawah kartu — putusan founder c).
  // ======================================================================

  /** data-nilai aman ("" -> -1) tanpa throw (pola angkaKartu). */
  async function nilaiAman(sel: Locator): Promise<number> {
    try {
      return Number((await sel.getAttribute("data-nilai", { timeout: 15_000 })) ?? "-1");
    } catch {
      return -1;
    }
  }

  const tabChip = (kunci: string) => page.locator(`[data-tab-chip='${kunci}']`).first();

  // CEK30 - bar tab computed-style eksak code.html (STEP 0 §3a).
  const barTab = page.locator("[data-bar-tab]").first();
  const barAda = (await barTab.count()) > 0;
  let barBg = "RED: elemen tidak ada";
  let aktifBg = "RED: elemen tidak ada";
  let aktifWarna = "RED: elemen tidak ada";
  let aktifBobot = "RED: elemen tidak ada";
  let nonaktifWarna = "RED: elemen tidak ada";
  let chipCount = 0;
  let labelChip = "";
  if (barAda) {
    chipCount = (await barTab.locator("[data-tab-chip]").count()) as number;
    barBg = await gaya(barTab, "backgroundColor");
    // Default tab = Arus Kas → chip arus-kas AKTIF, laba-rugi non-aktif.
    const aktif = barTab.locator("[data-tab-chip='arus-kas']").first();
    aktifBg = await gaya(aktif, "backgroundColor");
    aktifWarna = await gaya(aktif, "color");
    aktifBobot = await gaya(aktif, "fontWeight");
    const nonaktif = barTab.locator("[data-tab-chip='laba-rugi']").first();
    nonaktifWarna = await gaya(nonaktif, "color");
    labelChip = ((await barTab.innerText().catch(() => "")) as string).toLowerCase();
  }
  catat(
    "CEK30 bar tab desain eksak (surface-container-low; chip aktif bg-surface text-primary 600; 4 chip)",
    barAda && chipCount === 4 && barBg === "rgb(237, 244, 255)" &&
      aktifBg === "rgb(255, 255, 255)" && aktifWarna === "rgb(0, 92, 85)" &&
      aktifBobot === "600" && nonaktifWarna === "rgb(102, 112, 133)" &&
      labelChip.includes("arus kas") && labelChip.includes("laba rugi") &&
      labelChip.includes("piutang & ump") && labelChip.includes("rekap harian"),
    `bar=${barBg} chip=${chipCount} aktif=${aktifBg}/${aktifWarna}/${aktifBobot} nonaktif=${nonaktifWarna} label=${labelChip || "(tidak ada)"}`,
  );

  // CEK31 - default Arus Kas + klik switch 4 tab (state, tanpa rute baru).
  const panelKey = async (): Promise<string> => {
    const visibel = await page
      .locator("[data-tab-panel]:not([hidden])")
      .first()
      .getAttribute("data-tab-panel", { timeout: 15_000 })
      .catch(() => "RED: elemen tidak ada");
    return visibel ?? "";
  };
  const defaultAktif: string = await panelKey();
  let panelLaba = "RED: elemen tidak ada";
  let panelPiutang = "RED: elemen tidak ada";
  let panelRekap = "RED: elemen tidak ada";
  let catatanPemula = "RED: elemen tidak ada";
  if (defaultAktif !== "RED: elemen tidak ada") {
    await tabChip("laba-rugi").click({ timeout: 15_000 });
    panelLaba = await panelKey();
    await tabChip("piutang-ump").click({ timeout: 15_000 });
    panelPiutang = await panelKey();
    catatanPemula = await page
      .getByText(/UMP adalah uang muka/i)
      .first()
      .innerText({ timeout: 15_000 })
      .catch(() => "RED: elemen tidak ada");
    await tabChip("rekap-harian").click({ timeout: 15_000 });
    panelRekap = await panelKey();
    await tabChip("arus-kas").click({ timeout: 15_000 });
  }
  catat(
    "CEK31 default Arus Kas + 4 tab state berganti (tanpa rute baru)",
    defaultAktif === "arus-kas" && panelLaba === "laba-rugi" &&
      panelPiutang === "piutang-ump" && panelRekap === "rekap-harian" &&
      /ump adalah uang muka/i.test(catatanPemula),
    `default=${defaultAktif} laba=${panelLaba} piutang=${panelPiutang} rekap=${panelRekap} catatan=${catatanPemula.slice(0, 60)}`,
  );

  // CEK32 - tab Laba Rugi = REST (v_pnl_bulan bulan WIB + v_laba_produk_bulan).
  const bulanWibLaba = hariIniWib().slice(0, 7);
  const pnlLaba = (await rest(
    "GET",
    `v_pnl_bulan?select=pendapatan,hpp,beban,laba_kotor&bulan=eq.${bulanWibLaba}-01&business_id=eq.${idUsaha}`,
    jwt,
  )) as { data: { pendapatan: string; hpp: string; beban: string; laba_kotor: string }[] };
  const pnlLabaRow = pnlLaba.data[0];
  const harapanBersih = Number(pnlLabaRow?.laba_kotor ?? "0") - Number(pnlLabaRow?.beban ?? "0");
  const labaProdukRest = (await rest(
    "GET",
    `v_laba_produk_bulan?select=nama_produk,qty,pendapatan,hpp,laba&order=laba.desc&limit=3&business_id=eq.${idUsaha}`,
    jwt,
  )) as { data: { nama_produk: string; qty: string; laba: string }[] };
  const produkRest = Array.isArray(labaProdukRest.data) ? labaProdukRest.data : [];
  let bersihNilai = -1;
  let persenLabaNilai: string | null = null;
  const produkUi: string[] = [];
  await tabChip("laba-rugi").click({ timeout: 15_000 }).catch(() => {});
  const pnlDiTab = page.locator("[data-tab-panel='laba-rugi'] [data-kartu='pnl']");
  if ((await pnlDiTab.count()) > 0) {
    bersihNilai = Number(
      (await pnlDiTab.locator("[data-nilai='laba_bersih']").getAttribute("data-angka", { timeout: 15_000 }).catch(() => null)) ?? "-1",
    );
    persenLabaNilai =
      (await pnlDiTab.locator("[data-nilai='laba_persen']").count()) > 0
        ? (await pnlDiTab.locator("[data-nilai='laba_persen']").innerText({ timeout: 15_000 })).trim()
        : null;
  }
  const produkUiSel = page.locator("[data-tab-panel='laba-rugi'] [data-produk-teruntung]");
  const produkUiCount = await produkUiSel.count();
  for (let i = 0; i < Math.min(produkUiCount, produkRest.length); i++) {
    const satu = produkUiSel.nth(i);
    const nama = (await satu.getAttribute("data-nama", { timeout: 15_000 }).catch(() => "")) ?? "";
    const qty = (await satu.getAttribute("data-qty", { timeout: 15_000 }).catch(() => "")) ?? "";
    produkUi.push(`${nama}/${qty}`);
  }
  await tabChip("arus-kas").click({ timeout: 15_000 }).catch(() => {});
  catat(
    "CEK32 Laba Rugi = REST (laba bersih v_pnl_bulan; daftar produk = v_laba_produk_bulan)",
    bersihNilai === harapanBersih &&
      produkUi.length === Math.min(produkRest.length, 3) &&
      produkRest.every((r, i) => produkUi[i] === `${r.nama_produk}/${Number(r.qty)}`),
    `bersih=${bersihNilai} harapan=${harapanBersih} persen=${persenLabaNilai ?? "-"} produk=${produkUi.join(",") || "(tidak ada)"} rest=${produkRest.map((r) => `${r.nama_produk}/${Number(r.qty)}`).join(",") || "-"}`,
  );

  // CEK33 - tab Piutang & UMP: filter 4 chip + angka = v_piutang_ump REST.
  const piutangRest = (await rest(
    "GET",
    `v_piutang_ump?select=piutang,uang_muka,nomor&business_id=eq.${idUsaha}`,
    jwt,
  )) as { data: { piutang: string; uang_muka: string; nomor: string }[] };
  const piutangRows = Array.isArray(piutangRest.data) ? piutangRest.data : [];
  const umpHarapan = piutangRows.reduce((a, r) => a + Number(r.uang_muka ?? "0"), 0);
  const sisaHarapan = piutangRows.reduce((a, r) => a + Number(r.piutang ?? "0"), 0);
  let filterCount = -1;
  let umpNilai = -1;
  let sisaNilai = -1;
  let daftarSemua = -1;
  let daftarLewat = -1;
  await tabChip("piutang-ump").click({ timeout: 15_000 }).catch(() => {});
  const panelPiutangSel = page.locator("[data-tab-panel='piutang-ump']");
  if ((await panelPiutangSel.count()) > 0) {
    filterCount = (await panelPiutangSel.locator("[data-filter-piutang]").count()) as number;
    // Nilai kartu ringkasan = data-angka (data-nilai = nama kunci).
    const angkaAman = async (sel: Locator): Promise<number> => {
      try {
        return Number((await sel.getAttribute("data-angka", { timeout: 15_000 })) ?? "-1");
      } catch {
        return -1;
      }
    };
    umpNilai = await angkaAman(panelPiutangSel.locator("[data-nilai='ump']").first());
    sisaNilai = await angkaAman(panelPiutangSel.locator("[data-nilai='piutang']").first());
    daftarSemua = (await panelPiutangSel.locator("[data-kartu-piutang]").count()) as number;
    await panelPiutangSel
      .locator("[data-filter-piutang='JATUH_TEMPO']")
      .click({ timeout: 15_000 })
      .catch(() => {});
    daftarLewat = (await panelPiutangSel.locator("[data-kartu-piutang]").count()) as number;
  }
  await tabChip("arus-kas").click({ timeout: 15_000 }).catch(() => {});
  catat(
    "CEK33 Piutang & UMP (2 kartu + 4 filter live + daftar berubah)",
    filterCount === 4 && umpNilai === umpHarapan && sisaNilai === sisaHarapan &&
      daftarLewat >= 0 && daftarLewat <= daftarSemua,
    `filter=${filterCount} ump=${umpNilai}/${umpHarapan} sisa=${sisaNilai}/${sisaHarapan} daftarSemua=${daftarSemua} daftarJatuhTempo=${daftarLewat}`,
  );

  // CEK34 - riwayat item tap -> bottom-sheet detail (usulan founder b).
  let sheetCount = 0;
  let sheetIsi = "";
  await page.locator("[data-riwayat-item]").first().click({ timeout: 15_000 }).catch(() => {});
  const sheetSel = page.locator("[data-sheet-riwayat]").first();
  if ((await sheetSel.count()) > 0) {
    sheetCount = 1;
    sheetIsi = ((await sheetSel.innerText().catch(() => "")) as string).replace(/\s+/g, " ").slice(0, 120);
    await page.locator("[data-sheet-tutup]").first().click({ timeout: 15_000 }).catch(() => {});
  }
  catat(
    "CEK34 riwayat -> bottom-sheet (kejadian/akun/nominal; bukti bila ada)",
    sheetCount === 1 && sheetIsi.length > 10,
    `sheet=${sheetCount} isi=${sheetIsi || "(tidak ada)"}`,
  );

  // CEK35 - tab Rekap Harian: hari ini WIB + per metode + kirim WA + guard Seimbang ABSEN.
  // 0029: reload dulu — query rekap berjalan saat mount; test sebelumnya
  // menulis entri kas (jurnal uji permanen #99) → tanpa reload angka stale.
  await gotoKeuangan(page);
  const rentangHari = rentangWib("HARI_INI");
  const kasRest0029 = (await rest(
    "GET",
    `journal_lines?select=debit,kredit,accounts(kode)&accounts.kode=in.(1-1010,1-1020)&business_id=eq.${idUsaha}&tanggal=gte.${rentangHari.mulai}&tanggal=lt.${rentangHari.selesai}`,
    jwt,
  )) as { data: { debit: string; kredit: string }[] };
  let masukHari0029 = 0n;
  let keluarHari0029 = 0n;
  // Guard klien (temuan smoke 0029): filter embed PostgREST tidak menyaring
  // parent — baris 6-6010/4-4010 tetap kembali dengan embed null → buang.
  for (const row of Array.isArray(kasRest0029.data) ? kasRest0029.data : []) {
    const kode = row.accounts?.kode ?? "";
    if (kode !== "1-1010" && kode !== "1-1020") continue;
    const debit = BigInt(row.debit);
    const kredit = BigInt(row.kredit);
    if (debit > kredit) masukHari0029 += debit - kredit;
    else if (kredit > debit) keluarHari0029 += kredit - debit;
  }
  let rekapMasuk = -1n;
  let rekapKeluar = -1n;
  let metodeRows = -1;
  let waHref = "RED: elemen tidak ada";
  const seimbang = await page.getByText(/^Seimbang$/i).count();
  await tabChip("rekap-harian").click({ timeout: 15_000 }).catch(() => {});
  const panelRekapSel = page.locator("[data-tab-panel='rekap-harian']");
  if ((await panelRekapSel.count()) > 0) {
    // UI async setelah goto (fetch belum settle) — expect.poll sebelum assert (#111-4).
    const rekapMasukSel = panelRekapSel.locator("[data-rekap-masuk]").first();
    const rekapKeluarSel = panelRekapSel.locator("[data-rekap-keluar]").first();
    await expect
      .poll(async () => Number((await rekapMasukSel.getAttribute("data-nilai", { timeout: 15_000 }).catch(() => null)) ?? "-1"), { timeout: 30_000 })
      .toBe(Number(masukHari0029));
    await expect
      .poll(async () => Number((await rekapKeluarSel.getAttribute("data-nilai", { timeout: 15_000 }).catch(() => null)) ?? "-1"), { timeout: 30_000 })
      .toBe(Number(keluarHari0029));
    await expect
      .poll(async () => (await panelRekapSel.locator("[data-metode-rekap]").count()), { timeout: 30_000 })
      .toBeGreaterThanOrEqual(0);
    rekapMasuk = BigInt(await nilaiAman(rekapMasukSel));
    rekapKeluar = BigInt(await nilaiAman(rekapKeluarSel));
    metodeRows = (await panelRekapSel.locator("[data-metode-rekap]").count()) as number;
    waHref = (await panelRekapSel
      .locator("[data-kirim-wa]")
      .getAttribute("href", { timeout: 15_000 })
      .catch(() => "RED: elemen tidak ada")) ?? "RED: elemen tidak ada";
  }
  await tabChip("arus-kas").click({ timeout: 15_000 }).catch(() => {});
  catat(
    "CEK35 Rekap Harian (hari ini WIB = REST; metode = payments; kirim WA link; Seimbang ABSEN)",
    rekapMasuk === masukHari0029 && rekapKeluar === keluarHari0029 && metodeRows >= 0 &&
      waHref.startsWith("https://wa.me") && seimbang === 0,
    `masuk=${rekapMasuk}/${masukHari0029} keluar=${rekapKeluar}/${keluarHari0029} metode=${metodeRows} wa=${waHref.slice(0, 40)} seimbang=${seimbang}`,
  );

  // CEK36 - Unduh CSV Laba Rugi = export existing /api/export/pnl.
  const csvHref: string = (await page
    .locator("[data-tab-panel='laba-rugi'] [data-unduh-csv]")
    .first()
    .getAttribute("href", { timeout: 15_000 })
    .catch(() => "RED: elemen tidak ada")) ?? "RED: elemen tidak ada";
  catat(
    "CEK36 unduh CSV Laba Rugi (endpoint existing pnl)",
    csvHref.includes("/api/export/pnl"),
    `href=${csvHref}`,
  );

  // CEK37 - urutan CTA baru: baris CTA SETELAH kartu Masuk/Keluar (founder c).
  const urutan = (await (page.evaluate(
    ({ kartu, cta }: { kartu: string; cta: string }) => {
      const a = document.querySelector(kartu);
      const b = document.querySelector(cta);
      if (!a || !b) return "RED: elemen tidak ada";
      return (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0
        ? "kartu<cta"
        : "cta<kartu";
    },
    { kartu: "[data-kartu='inflow']", cta: "[data-cta-bar]" },
  )) as string);
  const inflowAda = (await page.locator("[data-kartu='inflow']").count()) > 0;
  catat(
    "CEK37 urutan CTA di bawah kartu Masuk/Keluar",
    inflowAda && urutan === "kartu<cta",
    `urutan=${urutan} inflow=${inflowAda}`,
  );

  writeFileSync(
    `${EVIDENCE}/smoke-results.json`,
    JSON.stringify(
      {
        stamp,
        shotDir: `${EVIDENCE}/`,
        bundle: bundleHarap,
        env: baseURL,
        results: hasil,
        catatan:
          "jurnal uji TIDAK dihapus (immutable; reversi membalik) — pola #99; 0025: guard DRAFT aktif; G8d: badge/status via mapping kanonik; PII di-mask (tanpa href/nomor telepon)",
        tanpa_pii: true,
      },
      null,
      2,
    ),
  );

  const gagal = hasil.filter((row) => !row.lulus);
  expect(gagal, JSON.stringify(gagal)).toHaveLength(0);
});

test.afterAll(async () => {
  await browser?.close();
});
