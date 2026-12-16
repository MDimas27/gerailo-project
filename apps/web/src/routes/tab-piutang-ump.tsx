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
import { MessageCircle, Package } from "lucide-react";
import { badgeKondisiPiutang, cocokFilterPiutang, hitungFilterPiutang, type FilterPiutang } from "@/lib/piutang-filter";
import type { PiutangUmpRow } from "@/hooks/use-reports";

export type TabPiutangUmpProps = {
  piutangItems: PiutangUmpRow[];
  /** Info produk ringkas per order (A1) ? opsional, fallback aman. */
  produkByOrder?: Record<string, { nama: string; foto: string | null; total: bigint } | undefined>;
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
  produkByOrder,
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
  const busyLunas = lunasi.isPending;
  const catat = (row: PiutangUmpRow) => lunasi.mutate(row);
  void setGalatBayar;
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
        <div className="rounded-xl border-l-4 border-status-warning bg-surface p-4 shadow-sm">
          <p className="font-label-md text-label-md text-on-surface font-semibold">
            Piutang (Sisa Tagihan)
          </p>
          <p
            className="font-currency-display text-xl text-status-warning font-bold tabular-nums mt-1 block"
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
        <div className="rounded-xl border-l-4 border-primary bg-surface p-4 shadow-sm">
          <p className="font-label-md text-label-md text-on-surface font-semibold">
            UMP (DP Diterima)
          </p>
          <p
            className="font-currency-display text-xl text-primary font-bold tabular-nums mt-1 block"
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
                ? "px-3.5 py-1.5 rounded-full bg-primary-container text-on-primary font-label-md text-label-md shrink-0 shadow-sm"
                : "px-3.5 py-1.5 rounded-full bg-surface text-on-surface-variant font-label-md text-label-md shrink-0 border border-border hover:bg-surface-container"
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
        <ul className="mb-3 flex flex-col gap-3">
          {tampil.map((row) => {
            const dueRow = dueDateOrders.data?.find((d) => d.id === row.order_id);
            const due = dueRow?.due_date;
            const jatuhTempoTanggal = due ? tanggalWib(due) : null;
            const metode = (dueRow?.metode_bayar ?? []).map((m) => m.trim().toUpperCase());
            const info = produkByOrder?.[row.order_id];
            const badge = badgeKondisiPiutang({ jatuhTempo: due ?? null, uangMuka: row.uang_muka, metodeBayar: metode, piutang: row.piutang });
            const toneCls = badge.tone === "danger" ? "bg-[#FEE2E2] text-status-danger" : badge.tone === "warning" ? "bg-[#FEF3C7] text-status-warning" : "bg-surface-container text-text-secondary";
            const teksTagih = templateTagihWa({ namaPelanggan: row.customer_nama, nomorOrder: row.nomor, sisa: row.piutang });
            const tautanTagih = row.piutang > 0n ? tautanWaPelanggan(row.customer_telepon ?? "", teksTagih) : null;
            const teksPengingat = row.piutang > 0n && jatuhTempoTanggal ? templatePengingatWa({ namaPelanggan: row.customer_nama, nomorOrder: row.nomor, sisa: row.piutang, jatuhTempo: jatuhTempoTanggal }) : null;
            const tautanPengingat = teksPengingat ? tautanWaPelanggan(row.customer_telepon ?? "", teksPengingat) : null;
            const total = info?.total ?? (row.piutang + row.uang_muka);
            return (
              <li className="rounded-xl bg-surface p-space-lg shadow-sm flex flex-col space-y-3" data-kartu-piutang data-piutang-item key={row.order_id}>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 gap-3">
                    <span aria-hidden="true" data-g8h="p3-avatar" className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-secondary-container font-bold text-primary">
                      {info?.foto ? <img src={info.foto} alt="" className="size-full object-cover" /> : ((row.customer_nama ?? "").trim().slice(0, 1).toUpperCase() || "—")}
                    </span>
                    <div className="min-w-0">
                      <p data-g8h="p1-nama" className="truncate font-label-lg font-semibold text-on-surface">{(row.customer_nama ?? "").trim() || "—"}</p>
                      <p className="mt-0.5 flex items-center gap-1 text-[11px] text-text-secondary" data-g8h="p1-order">
                        <span data-nomor>#{row.nomor}</span>
                        <span>·</span>
                        <span>{labelStatusPesanan(row.status)}</span>
                      </p>
                    </div>
                  </div>
                  <span data-g8h="p3-badge" className={"shrink-0 rounded px-2 py-0.5 font-label-sm text-[11px] font-semibold " + toneCls}>{badge.label}</span>
                </div>
                <div className="mt-3 flex items-center gap-3 rounded-xl bg-surface-container-low p-2.5" data-g8h="p3-strip">
                  <span className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-surface-container">
                    {info?.foto ? <img src={info.foto} alt="" className="size-full object-cover" /> : <Package className="size-4 text-text-secondary" />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-on-surface">{info?.nama ?? ("Order #" + row.nomor)}</p>
                    <p className="text-[11px] text-text-secondary">{row.uang_muka > 0n ? "DP Diterima" : "Terima barang + bayar"}</p>
                  </div>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <div className="rounded-control bg-surface-container-low px-3 py-2">
                    <p className="text-[11px] text-text-secondary">DP diterima</p>
                    <p className="text-sm font-semibold text-on-surface">{formatRupiah(row.uang_muka)}</p>
                  </div>
                  <div className="rounded-control bg-surface-container-low px-3 py-2">
                    <p className="text-[11px] text-text-secondary">Sisa tagihan</p>
                    <p className="text-sm font-semibold text-status-danger" data-sisa={row.piutang.toString()}>{formatRupiah(row.piutang)}</p>
                  </div>
                </div>
                <div className="mt-2 flex items-center justify-between gap-2 text-xs text-text-secondary">
                  <span>Total produk</span>
                  <span data-g8h="p4-total" className="font-semibold tabular-nums text-on-surface">{formatRupiah(total)}</span>
                </div>
                {jatuhTempoHariIni(due ?? null) ? (
                  <span className="mt-2 inline-block rounded-full bg-status-danger/10 px-2 py-0.5 text-[10px] font-bold text-status-danger" data-jatuh-tempo="HARI_INI">Jatuh Tempo Hari Ini</span>
                ) : null}
                {row.piutang > 0n ? (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {tautanTagih ? (
                      <a data-g8h="p4-tagih" className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-1.5 rounded-lg bg-primary-container px-3 py-2 font-label-md text-label-md text-on-primary shadow-sm" href={tautanTagih} rel="noreferrer" target="_blank">
                        <MessageCircle className="size-3.5" /> Tagih WA
                      </a>
                    ) : null}
                    {tautanPengingat ? (
                      <a className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl border border-border px-3 text-xs font-semibold text-primary hover:bg-surface-container" data-wa="pengingat" href={tautanPengingat} rel="noreferrer" target="_blank">
                        Kirim Pengingat
                      </a>
                    ) : null}
                    {konfirmasi === row.order_id ? (
                      <>
                        <button className="inline-flex min-h-10 items-center gap-1 rounded-xl bg-status-success px-3 text-xs font-semibold text-white" disabled={busyLunas} onClick={() => void catat(row)} type="button">{busyLunas ? "Menyimpan…" : "Ya, catat lunas"}</button>
                        <button className="inline-flex min-h-10 items-center gap-1 rounded-xl border border-border px-3 text-xs font-semibold text-text-secondary" disabled={busyLunas} onClick={() => setKonfirmasi(null)} type="button">Batal</button>
                      </>
                    ) : (
                      <button data-g8h="p4-catat" className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-1.5 rounded-lg bg-surface-container px-3 py-2 font-label-md text-label-md text-primary hover:bg-surface-container-high" disabled={busyLunas} onClick={() => setKonfirmasi(row.order_id)} type="button">Catat Lunas</button>
                    )}
                  </div>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}
      {/* Catatan pemula (mikrocopy eksak desain). */}
      <p className="mb-3 flex items-start gap-2.5 rounded-xl bg-secondary-container/40 p-4 text-xs text-on-surface">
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
