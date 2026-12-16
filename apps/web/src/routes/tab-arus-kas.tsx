// Tab Arus Kas (0029) — TAB DEFAULT halaman Keuangan. Isi: chips periode →
// hero saldo (0027) → kartu Masuk/Keluar → **baris CTA di bawah kartu**
// (putusan founder c) → Riwayat Kas (item klik → bottom-sheet detail —
// usulan founder b; bukti lightbox 0028 tetap hidup).
// Desain: design/stitch/keuangan_sederhana/code.html + token eksak code.html
// (STEP 0 §3a). Murni presentasional — state/query tetap di halaman induk.
import { useState } from "react";
import { Link } from "react-router";
import {
  ArrowDown,
  ArrowUp,
  Camera,
  Eye,
  Info,
  MinusCircle,
  PlusCircle,
  Wallet,
  X,
} from "lucide-react";

import { formatRupiah, formatSaldoTeks, labelRiwayatKas } from "@gerailo/shared";
import type { BuktiRow } from "@/hooks/use-bukti";
import { waktuRelatifWib } from "@/lib/keuangan-ui";
import { tanggalWib, type JenisRentangChips } from "@/lib/beranda";
import type {
  KasRentangRingkas,
  RiwayatKasRow,
  SaldoAkunRow,
} from "@/hooks/use-reports";

export type TabArusKasProps = {
  sembunyiSaldo: boolean;
  padaToggleSaldo: () => void;
  saldoPending: boolean;
  barisSaldo: SaldoAkunRow[];
  totalSaldoOperasional: bigint;
  periode: JenisRentangChips;
  tanggalPilih: string;
  padaPeriode: (nilai: JenisRentangChips) => void;
  padaTanggalPilih: (nilai: string) => void;
  kas: KasRentangRingkas | undefined;
  filterRiwayat: "SEMUA" | "MASUK" | "KELUAR";
  padaFilterRiwayat: (nilai: "SEMUA" | "MASUK" | "KELUAR") => void;
  riwayatTampil: RiwayatKasRow[];
  riwayatPending: boolean;
  buktiRiwayat: Map<string, BuktiRow> | undefined;
  padaBuktiTerbuka: (row: BuktiRow | null) => void;
  padaCatatMasuk: () => void;
  padaCatatKeluar: () => void;
};

export function TabArusKas({
  sembunyiSaldo,
  padaToggleSaldo,
  saldoPending,
  barisSaldo,
  totalSaldoOperasional,
  periode,
  tanggalPilih,
  padaPeriode,
  padaTanggalPilih,
  kas,
  filterRiwayat,
  padaFilterRiwayat,
  riwayatTampil,
  riwayatPending,
  buktiRiwayat,
  padaBuktiTerbuka,
  padaCatatMasuk,
  padaCatatKeluar,
}: TabArusKasProps) {
  const [sheetRow, setSheetRow] = useState<RiwayatKasRow | null>(null);
  const totalMasuk = kas?.masuk ?? 0n;
  const totalKeluar = kas?.keluar ?? 0n;
  const buktiSheet = sheetRow ? buktiRiwayat?.get(sheetRow.entryId) : undefined;

  return (
    <>
      {/* Chips periode (desain: hanya tab Arus Kas & Laba Rugi). */}
      <div className="mb-2 flex items-center gap-1.5 overflow-x-auto no-scrollbar -mx-gutter px-gutter py-0.5" role="group" aria-label="Periode keuangan">
        {(
          [
            ["BULAN_INI", `Bulan Ini (${new Intl.DateTimeFormat("id-ID", { month: "short" }).format(new Date())})`],
            ["7_HARI", "7 Hari Terakhir"],
            ["HARI_INI", "Hari Ini"],
            ["PILIH_TANGGAL", "Pilih Tanggal"],
          ] as const
        ).map(([nilai, label]) => (
          <button
            aria-pressed={periode === nilai}
            className={
              periode === nilai
                ? "rounded-full bg-primary px-3 py-1.5 text-xs font-semibold text-white"
                : "rounded-full border border-border px-3 py-1.5 text-xs font-semibold text-text-secondary hover:bg-surface-container"
            }
            data-chip-periode={nilai}
            key={nilai}
            onClick={() => padaPeriode(nilai)}
            type="button"
          >
            {label}
          </button>
        ))}
      </div>
      {periode === "PILIH_TANGGAL" ? (
        <input
          aria-label="Pilih tanggal periode"
          className="mb-2 min-h-11 rounded-control border border-border bg-surface px-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary-container"
          onChange={(event) => padaTanggalPilih(event.target.value)}
          type="date"
          value={tanggalPilih}
        />
      ) : null}

      {/* 0027 — hero Total Saldo Operasional (posisi per desain: setelah
          chips, sebelum kartu masuk/keluar). N3: toggle mata = SEMUA angka
          saldo; default TERLIHAT; tidak persisten; hidden = "Rp ••••" +
          atribut data dihapus dari DOM. N1: saldo negatif jujur ("-Rp…").
          N4 0026: hero = arus kas termasuk T13 modal (financing). */}
      {saldoPending ? null : (
        <section
          className="relative mb-3 overflow-hidden rounded-xl bg-primary-container p-space-lg text-on-primary shadow-md"
          data-hero-saldo
        >
          <div className="flex items-center justify-between gap-2">
            <p
              className="flex items-center gap-1.5 font-label-md text-label-md text-on-primary-container"
              data-label-hero
            >
              <Wallet aria-hidden="true" className="h-4 w-4" />
              Total Saldo Operasional Tercatat
            </p>
            <button
              aria-label="Sembunyikan saldo"
              aria-pressed={sembunyiSaldo}
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-on-primary/10 text-on-primary hover:bg-on-primary/20"
              data-toggle-saldo
              onClick={padaToggleSaldo}
              type="button"
            >
              <Eye aria-hidden="true" className="h-4 w-4" />
            </button>
          </div>
          <p
            className="mt-1 font-currency-display text-headline-lg font-bold tracking-tight"
            data-nilai={sembunyiSaldo ? undefined : totalSaldoOperasional.toString()}
          >
            {sembunyiSaldo ? "Rp ••••" : formatSaldoTeks(totalSaldoOperasional)}
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            {barisSaldo.map((row) => (
              <span
                className="flex items-center gap-1.5 rounded-lg bg-on-primary/10 px-2.5 py-1 backdrop-blur-sm text-on-primary font-label-sm text-label-sm"
                data-pill-saldo={sembunyiSaldo ? undefined : row.saldo.toString()}
                key={row.akun_kode}
              >
                <span
                  aria-hidden="true"
                  className={`h-1.5 w-1.5 rounded-full ${row.akun_kode === "1-1020" ? "bg-secondary-fixed" : "bg-tertiary-fixed"}`}
                />
                {row.akun_nama}:{" "}
                <strong className="font-semibold">
                  {sembunyiSaldo ? "Rp ••••" : formatSaldoTeks(row.saldo)}
                </strong>
              </span>
            ))}
          </div>
          <p className="mt-2 flex items-center gap-1.5 text-body-sm font-body-sm text-on-primary-container opacity-90">
            <Info aria-hidden="true" className="h-3.5 w-3.5" />
            Berdasarkan transaksi tercatat di aplikasi.
          </p>
        </section>
      )}

      {/* Kartu Masuk/Keluar (Σ journal_lines rentang WIB — pola G8c). */}
      <div className="mb-3 grid grid-cols-2 gap-2">
        <div
          className="rounded-card border border-border bg-surface p-3"
          data-kartu="inflow"
        >
          <div className="flex items-center justify-between gap-2">
            <p className="font-label-md text-label-md text-on-surface font-semibold">
              Uang Masuk
            </p>
            <span
              aria-hidden="true"
              className="flex h-8 w-8 items-center justify-center rounded-full bg-status-success/10 text-status-success"
              data-arah="masuk"
            >
              <ArrowDown className="h-4 w-4" />
            </span>
          </div>
          <p
            className="mt-1 text-lg font-bold text-status-success"
            data-nilai={totalMasuk.toString()}
          >
            {formatRupiah(totalMasuk)}
          </p>
          <p className="text-[11px] text-text-secondary">
            <span data-nilai-count={(kas?.nMasuk ?? 0).toString()}>
              {kas?.nMasuk ?? 0}
            </span>{" "}
            transaksi masuk
          </p>
        </div>
        <div
          className="rounded-card border border-border bg-surface p-3"
          data-kartu="outflow"
        >
          <div className="flex items-center justify-between gap-2">
            <p className="font-label-md text-label-md text-on-surface font-semibold">
              Uang Keluar
            </p>
            <span
              aria-hidden="true"
              className="flex h-8 w-8 items-center justify-center rounded-full bg-status-danger/10 text-status-danger"
              data-arah="keluar"
            >
              <ArrowUp className="h-4 w-4" />
            </span>
          </div>
          <p
            className="mt-1 text-lg font-bold text-status-danger"
            data-nilai={totalKeluar.toString()}
          >
            {formatRupiah(totalKeluar)}
          </p>
          <p className="text-[11px] text-text-secondary">
            <span data-nilai-count={(kas?.nKeluar ?? 0).toString()}>
              {kas?.nKeluar ?? 0}
            </span>{" "}
            transaksi keluar
          </p>
        </div>
      </div>

      {/* Baris CTA — DI BAWAH kartu Masuk/Keluar (putusan founder c). */}
      <div className="mb-3 grid grid-cols-2 gap-2" data-cta-bar>
        <button
          className="flex min-h-12 items-center justify-center gap-2 rounded-card bg-primary px-4 font-label-lg text-label-lg text-on-primary hover:bg-primary-container"
          data-cta="catat-masuk"
          onClick={padaCatatMasuk}
          type="button"
        >
          <PlusCircle aria-hidden="true" className="h-5 w-5" />
          Catat Masuk
        </button>
        <button
          className="flex min-h-12 items-center justify-center gap-2 rounded-card border border-status-danger/40 bg-surface px-4 text-sm font-bold text-status-danger hover:bg-status-danger/10"
          data-cta="catat-keluar"
          onClick={padaCatatKeluar}
          type="button"
        >
          <MinusCircle aria-hidden="true" className="h-5 w-5" />
          Catat Keluar
        </button>
      </div>

      {/* Riwayat Kas (item klik → bottom-sheet; filter SEMUA/MASUK/KELUAR). */}
      <section className="mb-3 rounded-card border border-border bg-surface p-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-on-surface">Riwayat Kas Terbaru</h2>
          <Link
            className="text-xs font-semibold text-primary"
            data-detail="cashflow"
            to="/reports/cashflow"
          >
            Lihat Semua
          </Link>
        </div>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {(
            [
              ["SEMUA", "Semua"],
              ["MASUK", "Uang Masuk"],
              ["KELUAR", "Uang Keluar"],
            ] as const
          ).map(([nilai, label]) => (
            <button
              aria-pressed={filterRiwayat === nilai}
              className={
                filterRiwayat === nilai
                  ? "rounded-full bg-primary px-3 py-1 text-[11px] font-semibold text-white"
                  : "rounded-full border border-border px-3 py-1 text-[11px] font-semibold text-text-secondary hover:bg-surface-container"
              }
              data-filter-riwayat={nilai}
              key={nilai}
              onClick={() => padaFilterRiwayat(nilai)}
              type="button"
            >
              {label}
            </button>
          ))}
        </div>
        {riwayatPending ? (
          <p className="mt-2 text-xs text-text-secondary">Memuat riwayat kas...</p>
        ) : riwayatTampil.length === 0 ? (
          <p className="mt-2 text-xs text-text-secondary">
            Belum ada transaksi kas pada periode ini.
          </p>
        ) : (
          <ul className="mt-2 flex flex-col gap-2">
            {riwayatTampil.map((row) => (
              <li
                className="flex cursor-pointer items-center justify-between gap-3 rounded-card border border-border bg-surface p-2"
                data-riwayat-item
                key={row.id}
                onClick={() => setSheetRow(row)}
                role="button"
                tabIndex={0}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    setSheetRow(row);
                  }
                }}
              >
                <div className="flex min-w-0 items-start gap-2">
                  <span
                    aria-hidden="true"
                    className={
                      row.arah === "masuk"
                        ? "flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-status-success/10 text-status-success"
                        : "flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-status-danger/10 text-status-danger"
                    }
                    data-arah-item={row.arah}
                  >
                    {row.arah === "masuk" ? (
                      <ArrowDown className="h-4 w-4" />
                    ) : (
                      <ArrowUp className="h-4 w-4" />
                    )}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-on-surface" data-label>
                      {labelRiwayatKas({
                        arah: row.arah,
                        akunNama: row.akunNama,
                        kejadian: row.kejadian,
                        orderNomor: row.orderNomor,
                        reversiDariId: row.reversiDariId,
                        keterangan: row.keterangan,
                        akunLawanKode: row.akunLawanKode,
                      })}
                    </p>
                    <p className="mt-0.5 flex flex-wrap items-center gap-1 text-[11px] text-text-secondary">
                      <span
                        className="rounded-full bg-secondary-container px-1.5 py-0.5 text-[10px] font-semibold text-on-surface"
                        data-chip-akun
                      >
                        {row.akunNama}
                      </span>
                      <span data-waktu-relatif>{waktuRelatifWib(row.tanggal)}</span>
                      {/* 0028 — chip "Bukti terlampir" (klik = lightbox signed URL). */}
                      {buktiRiwayat?.get(row.entryId) ? (
                        <button
                          className="flex min-h-5 items-center gap-0.5 rounded-full border border-border px-1.5 py-0.5 text-[10px] font-semibold text-primary hover:bg-surface-container"
                          data-bukti-chip
                          onClick={(event) => {
                            event.stopPropagation();
                            padaBuktiTerbuka(buktiRiwayat?.get(row.entryId) ?? null);
                          }}
                          type="button"
                        >
                          <Camera aria-hidden="true" className="h-3 w-3" />
                          Bukti terlampir
                        </button>
                      ) : null}
                    </p>
                  </div>
                </div>
                <span
                  className={
                    row.arah === "masuk"
                      ? "shrink-0 text-sm font-bold text-status-success"
                      : "shrink-0 text-sm font-bold text-status-danger"
                  }
                >
                  {row.arah === "masuk" ? "+" : "-"}
                  {formatRupiah(row.jumlah)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Bottom-sheet detail riwayat (usulan founder b — murni UI, data existing). */}
      {sheetRow ? (
        <div
          className="fixed inset-0 z-[60] flex items-end"
          data-sheet-riwayat
          role="dialog"
          aria-label="Detail transaksi kas"
        >
          <button
            aria-label="Tutup detail"
            className="absolute inset-0 bg-inverse-surface/40"
            onClick={() => setSheetRow(null)}
            type="button"
          />
          <div className="relative w-full rounded-t-2xl bg-surface p-4 pb-8 shadow-lg">
            <div className="mb-2 flex items-center justify-between gap-2">
              <p className="font-label-lg text-label-lg font-semibold text-on-surface">
                Detail Transaksi
              </p>
              <button
                aria-label="Tutup"
                className="flex h-9 w-9 items-center justify-center rounded-full text-on-surface hover:bg-surface-container"
                data-sheet-tutup
                onClick={() => setSheetRow(null)}
                type="button"
              >
                <X aria-hidden="true" className="h-5 w-5" />
              </button>
            </div>
            <dl className="flex flex-col gap-2 text-sm">
              <div className="flex items-baseline justify-between gap-2">
                <dt className="text-text-secondary">Kejadian</dt>
                <dd className="font-semibold text-on-surface" data-sheet-kejadian>
                  {labelRiwayatKas({
                    arah: sheetRow.arah,
                    akunNama: sheetRow.akunNama,
                    kejadian: sheetRow.kejadian,
                    orderNomor: sheetRow.orderNomor,
                    reversiDariId: sheetRow.reversiDariId,
                    keterangan: sheetRow.keterangan,
                    akunLawanKode: sheetRow.akunLawanKode,
                  })}
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <dt className="text-text-secondary">Tanggal</dt>
                <dd className="font-semibold text-on-surface" data-sheet-tanggal>
                  {tanggalWib(sheetRow.tanggal)} · {waktuRelatifWib(sheetRow.tanggal)}
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <dt className="text-text-secondary">Akun</dt>
                <dd className="font-semibold text-on-surface" data-sheet-akun>
                  {sheetRow.akunNama}
                </dd>
              </div>
              {sheetRow.keterangan ? (
                <div className="flex items-baseline justify-between gap-2">
                  <dt className="text-text-secondary">Keterangan</dt>
                  <dd className="font-semibold text-on-surface" data-sheet-keterangan>
                    {sheetRow.keterangan}
                  </dd>
                </div>
              ) : null}
              <div className="flex items-baseline justify-between gap-2 border-t border-border/60 pt-2">
                <dt className="font-semibold text-on-surface">Nominal</dt>
                <dd
                  className={`text-base font-bold ${sheetRow.arah === "masuk" ? "text-status-success" : "text-status-danger"}`}
                  data-sheet-jumlah={sheetRow.jumlah.toString()}
                >
                  {sheetRow.arah === "masuk" ? "+" : "-"}
                  {formatRupiah(sheetRow.jumlah)}
                </dd>
              </div>
            </dl>
            <div className="mt-3 flex flex-wrap gap-2">
              {buktiSheet ? (
                <button
                  className="flex min-h-9 items-center gap-1 rounded-control border border-primary px-3 text-xs font-semibold text-primary hover:bg-secondary-container"
                  data-sheet-bukti
                  onClick={() => {
                    setSheetRow(null);
                    padaBuktiTerbuka(buktiSheet);
                  }}
                  type="button"
                >
                  <Camera aria-hidden="true" className="h-4 w-4" />
                  Lihat bukti
                </button>
              ) : null}
              {sheetRow.orderNomor && sheetRow.orderId ? (
                <Link
                  className="flex min-h-9 items-center rounded-control bg-primary px-3 text-xs font-semibold text-white"
                  data-sheet-pesanan
                  onClick={() => setSheetRow(null)}
                  to={`/orders/${sheetRow.orderId}`}
                >
                  Lihat pesanan
                </Link>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
