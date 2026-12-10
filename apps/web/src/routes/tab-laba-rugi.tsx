// Tab Laba Rugi (0029) — kartu Ringkasan Laba Rugi (dipindah dari tab Arus
// Kas, atribut smoke tetap: data-kartu='pnl' + data-nilai/data-angka +
// data-nilai='laba_persen') + rincian beban + **Paling Menguntungkan Bulan
// Ini** dari view v_laba_produk_bulan (0029; margin via formatPersenLabaKotor
// — G8d; label "Terjual N" tanpa satuan — ruling Q5-i) + Unduh CSV (endpoint
// existing /api/export/pnl — JenisExport 'pnl').
// Desain: design/stitch/tab_laba_rugi/code.html (STEP 0 §3b).
import { useState } from "react";
import { Link } from "react-router";
import { Download, TrendingUp } from "lucide-react";

import { formatRupiah, parseRupiah } from "@gerailo/shared";
import { formatPersenLabaKotor } from "@/lib/keuangan-ui";
import { unduhCsv } from "@/lib/unduh-csv";
import { pesanAksi } from "@/lib/form-error";
import { labelQtyTerjual, urutkanProdukTeruntung } from "@/lib/laba-produk";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";

type BarisProdukRest = {
  product_id: string | null;
  nama_produk: string | null;
  qty: string | number | null;
  pendapatan: string | number | null;
  hpp: string | number | null;
  laba: string | number | null;
};

export type TabLabaRugiProps = {
  pnlBulan:
    | {
        pendapatan: bigint;
        hpp: bigint;
        beban: bigint;
        laba_kotor: bigint;
      }
    | undefined;
  labaBersih: bigint;
  labelBulanPnl: string;
};

export function TabLabaRugi({ pnlBulan, labaBersih, labelBulanPnl }: TabLabaRugiProps) {
  const [galatCsv, setGalatCsv] = useState<string | null>(null);
  const persenLabaKotor = formatPersenLabaKotor(
    pnlBulan?.laba_kotor ?? 0n,
    pnlBulan?.pendapatan ?? 0n,
  );
  const bulanWib = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
  }).format(new Date());
  const bulanParam = bulanWib.slice(0, 10);

  // v_laba_produk_bulan (0029) — read-only; security_invoker mengikuti RLS.
  const produk = useQuery({
    queryKey: ["laba-produk-bulan", bulanParam],
    queryFn: async (): Promise<BarisProdukRest[]> => {
      const { data, error } = await supabase
        .from("v_laba_produk_bulan")
        .select("product_id,nama_produk,qty,pendapatan,hpp,laba")
        .eq("bulan", bulanParam.slice(0, 7))
        .order("laba", { ascending: false })
        .limit(10);
      if (error) {
        throw error;
      }
      return (data ?? []) as BarisProdukRest[];
    },
  });

  const produkTeruntung = urutkanProdukTeruntung(
    (produk.data ?? []).slice(0, 3).map((row) => ({
      nama: row.nama_produk ?? "",
      qty: parseRupiah(row.qty ?? "0"),
      pendapatan: parseRupiah(row.pendapatan ?? "0"),
      laba: parseRupiah(row.laba ?? "0"),
    })),
  );

  const unduhLaba = async () => {
    try {
      await unduhCsv("pnl", bulanParam.slice(0, 7));
    } catch (error) {
      setGalatCsv(pesanAksi(error, "Gagal mengunduh CSV. Coba lagi."));
    }
  };

  return (
    <>
      {/* Hero laba bersih ala desain (ikon insights → TrendingUp Lucide). */}
      <section
        className="relative mb-3 overflow-hidden rounded-xl bg-primary-container p-space-lg text-on-primary shadow-md"
        data-hero-laba
      >
        <p
          className="flex items-center gap-1.5 font-label-md text-label-md text-on-primary-container"
          data-label-hero-laba
        >
          <TrendingUp aria-hidden="true" className="h-4 w-4" />
          Laba Bersih (Setelah HPP &amp; Biaya)
        </p>
        <p
          className="mt-1 font-currency-display text-headline-lg font-bold tracking-tight"
          data-nilai={labaBersih.toString()}
        >
          {formatRupiah(labaBersih)}
        </p>
        <p className="mt-2 text-body-sm font-body-sm text-on-primary-container opacity-90">
          Bulan {labelBulanPnl} · mengacu SAK EMKM
        </p>
      </section>

      {/* Kartu P&L rincian (atribut smoke tetap). */}
      <section className="mb-3 rounded-card border border-border bg-surface p-4" data-kartu="pnl">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="text-sm font-semibold text-on-surface">
            Rincian Hitungan Laba Rugi Otomatis
          </h2>
          <div className="flex items-baseline gap-2">
            {persenLabaKotor ? (
              <span
                className="rounded-full bg-status-success/10 px-2 py-0.5 text-[10px] font-bold text-status-success"
                data-nilai="laba_persen"
              >
                Margin Kotor {persenLabaKotor}
              </span>
            ) : null}
            <span className="text-[11px] text-text-secondary">{labelBulanPnl}</span>
            <Link
              className="text-[11px] font-semibold text-primary"
              data-detail="pnl"
              to="/reports/pnl"
            >
              Lihat detail
            </Link>
          </div>
        </div>
        <dl className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1.5 text-sm">
          <div className="flex items-baseline justify-between gap-2">
            <dt className="text-text-secondary">Pendapatan</dt>
            <dd
              className="font-semibold text-on-surface"
              data-angka={(pnlBulan?.pendapatan ?? 0n).toString()}
              data-nilai="pendapatan"
            >
              {formatRupiah(pnlBulan?.pendapatan ?? 0n)}
            </dd>
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <dt className="text-text-secondary">HPP (Modal)</dt>
            <dd
              className="font-semibold text-on-surface"
              data-angka={(pnlBulan?.hpp ?? 0n).toString()}
              data-nilai="hpp"
            >
              {formatRupiah(pnlBulan?.hpp ?? 0n)}
            </dd>
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <dt className="text-text-secondary">Laba Kotor</dt>
            <dd
              className="font-semibold text-on-surface"
              data-angka={(pnlBulan?.laba_kotor ?? 0n).toString()}
              data-nilai="laba_kotor"
            >
              {formatRupiah(pnlBulan?.laba_kotor ?? 0n)}
            </dd>
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <dt className="text-text-secondary">Biaya operasional</dt>
            <dd
              className="font-semibold text-on-surface"
              data-angka={(pnlBulan?.beban ?? 0n).toString()}
              data-nilai="beban"
            >
              {formatRupiah(pnlBulan?.beban ?? 0n)}
            </dd>
          </div>
          <div className="col-span-2 flex items-baseline justify-between gap-2 border-t border-border/60 pt-1.5">
            <dt className="font-semibold text-on-surface">Laba Bersih</dt>
            <dd
              className="text-base font-bold text-on-surface"
              data-angka={labaBersih.toString()}
              data-nilai="laba_bersih"
            >
              {formatRupiah(labaBersih)}
            </dd>
          </div>
        </dl>
        <p className="mt-2 text-[10px] text-text-secondary">
          Laba bersih = laba kotor − biaya operasional · mengacu SAK EMKM
        </p>
      </section>

      {/* Paling Menguntungkan Bulan Ini — v_laba_produk_bulan (0029). */}
      <section className="mb-3 rounded-card border border-border bg-surface p-4" data-kartu="produk">
        <h2 className="text-sm font-semibold text-on-surface">
          Paling Menguntungkan Bulan Ini
        </h2>
        {produk.isPending ? (
          <p className="mt-2 text-xs text-text-secondary">Memuat daftar produk...</p>
        ) : produk.error ? (
          <p className="mt-2 text-xs font-medium text-status-danger" role="alert">
            Gagal memuat daftar produk teruntung.
          </p>
        ) : produkTeruntung.length === 0 ? (
          <p className="mt-2 text-xs text-text-secondary">
            Belum ada produk terkirim bulan ini — daftar terisi otomatis saat ada
            order dikirim.
          </p>
        ) : (
          <ul className="mt-2 flex flex-col gap-2">
            {produkTeruntung.map((row) => (
              <li
                className="flex items-center justify-between gap-3 rounded-control border border-border p-2.5"
                data-produk-teruntung
                data-nama={row.nama}
                data-qty={row.qty.toString()}
                data-laba={row.laba.toString()}
                key={row.nama}
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-on-surface">
                    {row.nama}
                  </p>
                  <p className="text-[11px] text-text-secondary">
                    {labelQtyTerjual(row.qty)}
                    {formatPersenLabaKotor(row.laba, row.pendapatan)
                      ? ` • Margin ${formatPersenLabaKotor(row.laba, row.pendapatan)}`
                      : ""}
                  </p>
                </div>
                <span className="shrink-0 text-sm font-bold text-status-success">
                  +{formatRupiah(row.laba)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Unduh CSV Laba Rugi — endpoint existing JenisExport 'pnl'. */}
      <section className="mb-3 rounded-card border border-border bg-surface p-4 no-print" data-kartu="unduh-laba">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-sm font-semibold text-on-surface">
              Unduh Laporan Laba Rugi
            </p>
            <p className="text-[11px] text-text-secondary">
              Siap buka di Excel / Google Sheets
            </p>
            {galatCsv ? (
              <p className="mt-1 rounded-control bg-status-danger/10 px-2 py-1 text-xs font-medium text-status-danger" role="alert">
                {galatCsv}
              </p>
            ) : null}
          </div>
          <a
            className="flex min-h-9 shrink-0 items-center gap-1 rounded-control bg-primary px-3 text-xs font-semibold text-white"
            data-unduh-csv
            href={`/api/export/pnl?bulan=${bulanParam.slice(0, 7)}`}
            onClick={(event) => {
              event.preventDefault();
              void unduhLaba();
            }}
            rel="noreferrer"
            target="_blank"
          >
            <Download aria-hidden="true" className="h-4 w-4" />
            CSV
          </a>
        </div>
      </section>
    </>
  );
}
