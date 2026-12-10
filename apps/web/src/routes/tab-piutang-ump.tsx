// Tab Piutang & UMP (0029) — dua kartu ringkasan (Piutang 1-1030 vs UMP
// 2-2010 terpisah — 0015) + filter 4 chip desain (Semua / Jatuh Tempo /
// COD / Bayar Nanti / DP Masuk — count live via saringPiutang) + daftar
// pelanggan (CTA Tagih/Pengingat WA + Catat Lunas = record_payment existing)
// + catatan pemula. Desain: design/stitch/tab_piutang_ump/code.html
// (STEP 0 §3c). Atribut smoke lama tetap: data-kartu='piutang',
// data-nilai='piutang'/'ump' (data-angka), data-piutang-item, data-wa,
// data-jatuh-tempo + baru data-kartu-piutang/data-filter-piutang.
import { useState } from "react";
import { Link } from "react-router";

import { formatRupiah, templatePengingatWa, templateTagihWa, tautanWaPelanggan } from "@gerailo/shared";
import { labelStatusPesanan } from "@/lib/keuangan-ui";
import { tanggalWib } from "@/lib/beranda";
import { cocokFilterPiutang, hitungFilterPiutang, type FilterPiutang } from "@/lib/piutang-filter";
import type { PiutangUmpRow } from "@/hooks/use-reports";

export type TabPiutangUmpProps = {
  piutangItems: PiutangUmpRow[];
  dueDateOrders:
    | {
        data:
          | {
              id: string;
              due_date: string | null;
              metode_bayar: string[];
            }[]
        | undefined;
      };
  totalPiutang: bigint;
  totalUmp: bigint;
  belumLunas: number;
  konfirmasi: string | null;
  galatBayar: string | null;
  lunasi: { isPending: boolean; mutate: (row: PiutangUmpRow) => void };
  setKonfirmasi: (nilai: string | null) => void;
  setGalatBayar: (nilai: string | null) => void;
};

const LABEL_FILTER: [FilterPiutang, string][] = [
  ["SEMUA", "Semua"],
  ["JATUH_TEMPO", "Jatuh Tempo"],
  ["COD", "COD / Bayar Nanti"],
  ["DP_MASUK", "DP Masuk"],
];

export function TabPiutangUmp({
  piutangItems,
  dueDateOrders,
  totalPiutang,
  totalUmp,
  belumLunas,
  konfirmasi,
  galatBayar,
  lunasi,
  setKonfirmasi,
  setGalatBayar,
}: TabPiutangUmpProps) {
  const [filter, setFilter] = useState<FilterPiutang>("SEMUA");
  const sekarang = new Date();
  const counts = hitungFilterPiutang(
    piutangItems.map((row) => ({
      nomor: row.nomor,
      status: row.status,
      jatuhTempo: dueDateOrders.data?.find((d) => d.id === row.order_id)?.due_date ?? null,
      metodeBayar: dueDateOrders.data?.find((d) => d.id === row.order_id)?.metode_bayar ?? [],
      uangMuka: row.uang_muka,
      piutang: row.piutang,
    })),
    sekarang,
  );
  const cocok = (row: PiutangUmpRow): boolean =>
    cocokFilterPiutang(
      {
        nomor: row.nomor,
        status: row.status,
        jatuhTempo: dueDateOrders.data?.find((d) => d.id === row.order_id)?.due_date ?? null,
        metodeBayar: dueDateOrders.data?.find((d) => d.id === row.order_id)?.metode_bayar ?? [],
        uangMuka: row.uang_muka,
        piutang: row.piutang,
      },
      filter,
      sekarang,
    );
  const tampil = filter === "SEMUA" ? piutangItems : piutangItems.filter(cocok);
  const jatuhTempoHariIni = (due: string | null | undefined): boolean =>
    Boolean(due) && tanggalWib(due as string) === tanggalWib(sekarang);

  return (
    <>
      {/* Dua kartu ringkasan ala desain. */}
      <div className="mb-3 grid grid-cols-2 gap-2" data-kartu="piutang">
        <div className="rounded-card border border-border bg-surface p-3">
          <p className="font-label-md text-label-md text-on-surface font-semibold">
            Piutang (Sisa Tagihan)
          </p>
          <p
            className="mt-1 text-lg font-bold text-status-danger"
            data-angka={totalPiutang.toString()}
            data-nilai="piutang"
          >
            {formatRupiah(totalPiutang)}
          </p>
          <p className="text-[11px] text-text-secondary">
            <span data-nilai-count={belumLunas.toString()}>{belumLunas}</span> pelanggan
            belum lunas
          </p>
        </div>
        <div className="rounded-card border border-border bg-surface p-3">
          <p className="font-label-md text-label-md text-on-surface font-semibold">
            UMP (DP Diterima)
          </p>
          <p
            className="mt-1 text-lg font-bold text-on-surface"
            data-angka={totalUmp.toString()}
            data-nilai="ump"
          >
            {formatRupiah(totalUmp)}
          </p>
          <p className="text-[11px] text-text-secondary">Tercatat aman di kas</p>
        </div>
      </div>

      {/* Filter 4 chip desain (count live — bukan angka karangan). */}
      <div className="mb-2 flex flex-wrap gap-1.5" role="group" aria-label="Filter piutang">
        {LABEL_FILTER.map(([nilai, label]) => (
          <button
            aria-pressed={filter === nilai}
            className={
              filter === nilai
                ? "rounded-full bg-primary px-3 py-1.5 text-xs font-semibold text-white"
                : "rounded-full border border-border px-3 py-1.5 text-xs font-semibold text-text-secondary hover:bg-surface-container"
            }
            data-filter-piutang={nilai}
            key={nilai}
            onClick={() => setFilter(nilai)}
            type="button"
          >
            {label} ({counts[nilai]})
          </button>
        ))}
      </div>

      {galatBayar ? (
        <p
          className="mb-2 rounded-control bg-status-danger/10 px-3 py-2 text-sm font-medium text-status-danger"
          role="alert"
        >
          {galatBayar}
        </p>
      ) : null}

      {piutangItems.length === 0 ? (
        <p className="mb-3 text-xs text-text-secondary">Belum ada piutang atau uang muka.</p>
      ) : tampil.length === 0 ? (
        <p className="mb-3 text-xs text-text-secondary">Tidak ada pesanan pada filter ini.</p>
      ) : (
        <ul className="mb-3 flex flex-col gap-2">
          {tampil.map((row) => {
            const due = dueDateOrders.data?.find((d) => d.id === row.order_id)?.due_date;
            const jatuhTempoTanggal = due ? tanggalWib(due) : null;
            const teksTagih = templateTagihWa({
              namaPelanggan: row.customer_nama,
              nomorOrder: row.nomor,
              sisa: row.piutang,
            });
            const tautanTagih =
              row.piutang > 0n
                ? tautanWaPelanggan(row.customer_telepon ?? "", teksTagih)
                : null;
            const teksPengingat =
              row.piutang > 0n && jatuhTempoTanggal
                ? templatePengingatWa({
                    namaPelanggan: row.customer_nama,
                    nomorOrder: row.nomor,
                    sisa: row.piutang,
                    jatuhTempo: jatuhTempoTanggal,
                  })
                : null;
            const tautanPengingat = teksPengingat
              ? tautanWaPelanggan(row.customer_telepon ?? "", teksPengingat)
              : null;
            return (
              <li
                className="rounded-card border border-border p-3"
                data-kartu-piutang
                data-piutang-item
                key={row.order_id}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex min-w-0 gap-2">
                    <span
                      aria-hidden="true"
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-secondary-container font-bold text-on-surface"
                    >
                      {(row.customer_nama ?? "").trim().slice(0, 1).toUpperCase() || "•"}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-on-surface">
                        {(row.customer_nama ?? "").trim() || "•"}
                      </p>
                      <p className="text-[11px] text-text-secondary" data-nomor>
                        {row.nomor}
                      </p>
                    </div>
                  </div>
                  <span
                    className="shrink-0 rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-bold text-primary"
                    data-badge-status
                  >
                    {labelStatusPesanan(row.status)}
                  </span>
                </div>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  <div className="rounded-control bg-surface-container-low px-3 py-1.5">
                    <p className="text-[11px] text-text-secondary">DP diterima</p>
                    <p className="text-sm font-semibold text-on-surface">
                      {formatRupiah(row.uang_muka)}
                    </p>
                  </div>
                  <div className="rounded-control bg-surface-container-low px-3 py-1.5">
                    <p className="text-[11px] text-text-secondary">Sisa tagihan</p>
                    <p className="text-sm font-semibold text-status-danger" data-sisa={row.piutang.toString()}>
                      {formatRupiah(row.piutang)}
                    </p>
                  </div>
                </div>
                {jatuhTempoHariIni(due) ? (
                  <span
                    className="mt-2 inline-block rounded-full bg-status-danger/10 px-2 py-0.5 text-[10px] font-bold text-status-danger"
                    data-jatuh-tempo="HARI_INI"
                  >
                    Jatuh Tempo Hari Ini
                  </span>
                ) : null}
                {row.piutang > 0n ? (
                  <div className="mt-2 flex flex-wrap gap-2">
                    {tautanTagih ? (
                      <a
                        className="flex min-h-9 items-center gap-1 rounded-control bg-primary px-3 text-xs font-semibold text-white"
                        data-wa="tagih"
                        href={tautanTagih}
                        rel="noreferrer"
                        target="_blank"
                      >
                        Tagih via WA
                      </a>
                    ) : null}
                    {tautanPengingat ? (
                      <a
                        className="flex min-h-9 items-center gap-1 rounded-control border border-primary px-3 text-xs font-semibold text-primary hover:bg-secondary-container"
                        data-wa="pengingat"
                        href={tautanPengingat}
                        rel="noreferrer"
                        target="_blank"
                      >
                        Kirim Pengingat WA
                      </a>
                    ) : null}
                    {konfirmasi === row.order_id ? (
                      <>
                        <button
                          className="min-h-9 rounded-control bg-status-success px-3 text-xs font-semibold text-white disabled:opacity-60"
                          data-konfirmasi="lunas"
                          disabled={lunasi.isPending}
                          onClick={() => lunasi.mutate(row)}
                          type="button"
                        >
                          {lunasi.isPending ? "Menyimpan..." : "Ya, catat lunas"}
                        </button>
                        <button
                          className="min-h-9 rounded-control border border-border px-2 text-xs font-semibold text-on-surface"
                          onClick={() => setKonfirmasi(null)}
                          type="button"
                        >
                          Batal
                        </button>
                      </>
                    ) : (
                      <button
                        className="min-h-9 shrink-0 rounded-control border border-primary px-3 text-xs font-semibold text-primary hover:bg-secondary-container"
                        onClick={() => {
                          setGalatBayar(null);
                          setKonfirmasi(row.order_id);
                        }}
                        type="button"
                      >
                        Catat Lunas
                      </button>
                    )}
                  </div>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}

      {/* Catatan pemula (mikrocopy eksak desain). */}
      <p className="mb-3 rounded-control bg-secondary-container/50 px-3 py-2 text-xs text-on-surface">
        Catatan: UMP adalah uang muka (DP) yang sudah Anda terima, sedangkan
        Piutang adalah sisa uang yang masih harus dibayar pembeli saat barang
        tiba (COD) atau proyek selesai.
      </p>

      <Link
        className="mb-2 inline-block text-[11px] font-semibold text-primary"
        data-detail="receivables"
        to="/reports/receivables"
      >
        Lihat detail
      </Link>
    </>
  );
}
