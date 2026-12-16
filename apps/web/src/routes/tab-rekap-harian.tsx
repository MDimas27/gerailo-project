// Tab Rekap Harian (0029) — Tutup Kas Hari Ini (rentang WIB — pola G8c) +
// Penerimaan per Metode Bayar (Σ payments per kanal → label jujur TANPA nama
// bank — backlog #115-9) + Kirim Rekap ke WA (link template nol backend) +
// Riwayat Rekap 7 hari (groupingRekapWib — neto reversi; **badge "Seimbang"
// DIHILANGKAN** ruling Q5-i) + tabel rekap bulanan lama (collapsible) +
// footer unduh/cetak (utility tetap — desain tidak menggambarkan; jujur).
// Desain: design/stitch/tab_rekap_harian/code.html (STEP 0 §3d).
import { useMemo } from "react";

import { formatRupiah } from "@gerailo/shared";
import { Input } from "@/components/ui/input";import { TabelLaporan } from "@/components/laporan-shell";
import { Share2 } from "lucide-react";
import {
  groupingRekapWib,
  rekapMetodeBayar,
  formatRekapWa,
  type BarisKasWib,
} from "@/lib/rekap-harian";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";

export type TabRekapHarianProps = {
  businessId: string | undefined;
  bulan: string;
  padaBulan: (nilai: string) => void;
  rekap: {
    isPending: boolean;
    error: unknown;
    data:
      | {
          tanggal: string;
          pendapatan: bigint;
          hpp: bigint;
          laba_kotor: bigint;
          kas_masuk: bigint;
          piutang: bigint;
          uang_muka: bigint;
          beban: bigint;
        }[]
      | undefined;
  };
  rekapTerbuka: boolean;
  padaRekapTerbuka: (nilai: boolean) => void;
  barisRekapBulan: {
    tanggal: string;
    pendapatan: bigint;
    hpp: bigint;
    laba_kotor: bigint;
    kas_masuk: bigint;
    piutang: bigint;
    uang_muka: bigint;
    beban: bigint;
  }[];
  footerGalat: string | null;
  padaUnduhRekap: () => void;
};

const LABEL_HARI = new Intl.DateTimeFormat("id-ID", {
  weekday: "long",
  day: "numeric",
  month: "short",
  timeZone: "UTC",
});

const LABEL_PENUH = new Intl.DateTimeFormat("id-ID", {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "Asia/Jakarta",
});

export function TabRekapHarian({
  businessId,
  bulan,
  padaBulan,
  rekap,
  rekapTerbuka,
  padaRekapTerbuka,
  barisRekapBulan,
  footerGalat,
  padaUnduhRekap,
}: TabRekapHarianProps) {
  // Purity (react-hooks): kalkulasi rentang dilakukan SEKALI di luar render
  // (useMemo dengan anchor tanggalWib — pola beranda G2/rekap G8c).
  const { mulai7Iso, selesaiIso, mulaiHariIso } = useMemo(() => {
    const sekarangAnchor = new Date();
    const mulai7 = new Date(sekarangAnchor.getTime() - 6 * 24 * 60 * 60 * 1000);
    const mulai7Utc = Date.UTC(
      mulai7.getUTCFullYear(),
      mulai7.getUTCMonth(),
      mulai7.getUTCDate(),
    ) - 7 * 60 * 60 * 1000;
    const sekarangWib = new Date(sekarangAnchor.getTime() + 7 * 60 * 60 * 1000);
    const mulaiHariUtc = Date.UTC(
      sekarangWib.getUTCFullYear(),
      sekarangWib.getUTCMonth(),
      sekarangWib.getUTCDate(),
    ) - 7 * 60 * 60 * 1000;
    const selesai = new Date(sekarangAnchor.getTime() + 24 * 60 * 60 * 1000).toISOString();
    return {
      mulai7Iso: new Date(mulai7Utc).toISOString(),
      selesaiIso: selesai,
      mulaiHariIso: new Date(mulaiHariUtc).toISOString(),
    };
  }, []);

  // Kas 7 hari (journal_lines WIB — pola G8c; read-only RLS owner).
  // PAGINASI WAJIB: PGRST default limit 1000 — data uji staging >1000 baris
  // membuat bucket parsial (temuan smoke 0029: UI masuk ≠ REST).
  const kasRows = useQuery({
    queryKey: ["rekap-kas-7hari", businessId, mulai7Iso],
    enabled: Boolean(businessId),
    queryFn: async (): Promise<BarisKasWib[]> => {
      const semuanya: BarisKasWib[] = [];
      const HAL = 1000;
      for (let dari = 0; dari < 20_000; dari += HAL) {
        const { data, error } = await supabase
          .from("journal_lines")
          .select("debit,kredit,tanggal,accounts(kode)")
          .eq("business_id", businessId as string)
          .in("accounts.kode", ["1-1010", "1-1020"])
          .gte("tanggal", mulai7Iso)
          .lt("tanggal", selesaiIso)
          .range(dari, dari + HAL - 1);
        if (error) {
          throw error;
        }
        const halaman = (data ?? []) as unknown as BarisKasWib[];
        semuanya.push(...halaman);
        if (halaman.length < HAL) break;
      }
      return semuanya;
    },
  });
  // Order per hari (created_at) — "N order" jujur (desain "order selesai"
  // tidak bersumber data: tidak ada kolom tanggal_selesai — dinyatakan).
  // PAGINASI sama (bisa >1000 order/7 hari pada data uji).
  const orderRows = useQuery({
    queryKey: ["rekap-order-7hari", businessId, mulai7Iso],
    enabled: Boolean(businessId),
    queryFn: async (): Promise<{ tanggal: string }[]> => {
      const semuanya: { tanggal: string }[] = [];
      const HAL = 1000;
      for (let dari = 0; dari < 20_000; dari += HAL) {
        const { data, error } = await supabase
          .from("orders")
          .select("created_at")
          .eq("business_id", businessId as string)
          .gte("created_at", mulai7Iso)
          .lt("created_at", selesaiIso)
          .range(dari, dari + HAL - 1);
        if (error) {
          throw error;
        }
        const halaman = (data ?? []).map((row: { created_at: string }) => ({ tanggal: row.created_at }));
        semuanya.push(...halaman);
        if (halaman.length < HAL) break;
      }
      return semuanya;
    },
  });

  // Payments hari ini per kanal (Penerimaan per Metode Bayar).
  const paymentRows = useQuery({
    queryKey: ["rekap-payments-hari", businessId, mulaiHariIso],
    enabled: Boolean(businessId),
    queryFn: async (): Promise<{ kanal: string; jumlah: string | number }[]> => {
      const { data, error } = await supabase
        .from("payments")
        .select("kanal,jumlah,created_at")
        .eq("business_id", businessId as string)
        .gte("created_at", mulaiHariIso)
        .lt("created_at", selesaiIso);
      if (error) {
        throw error;
      }
      return (data ?? []) as unknown as { kanal: string; jumlah: string | number }[];
    },
  });

  const sekarang = new Date();
  const hari = groupingRekapWib(
    sekarang,
    kasRows.data ?? [],
    orderRows.data ?? [],
  );
  const hariIni = hari[hari.length - 1] ?? {
    tanggalIso: "",
    masuk: 0n,
    keluar: 0n,
    selisih: 0n,
    order: 0,
  };
  const metode = rekapMetodeBayar(paymentRows.data ?? []);
  const tautanWa = `https://wa.me/?text=${encodeURIComponent(formatRekapWa({
    tanggalWib: LABEL_PENUH.format(sekarang),
    masuk: hariIni.masuk,
    keluar: hariIni.keluar,
    metode,
  }))}`;

  return (
    <>
      {/* Tutup Kas Hari Ini (angka = REST — data-nilai bigint). */}
      {/* R1 Tutup Kas Hari Ini ? SATU kartu (hero strip + 3 kolom + metode bayar di dalam + WA di dalam) */}
      <section className="mb-3 rounded-xl bg-surface p-space-lg shadow-sm space-y-4" data-g8h="r1-hero">
        <div className="flex items-baseline justify-between gap-2 mb-3">
          <div>
            <p data-g8h="r1-label-kas" className="text-[11px] font-bold uppercase tracking-wider text-primary">Tutup Kas Hari Ini</p>
            <p className="mt-0.5 text-headline-sm font-semibold text-on-surface">{LABEL_PENUH.format(sekarang)}</p>
          </div>
          <span data-g8h="r1-chip-order" className="shrink-0 inline-flex items-center rounded-full bg-secondary-container px-2.5 py-1 text-xs font-bold text-primary">
            {hariIni.order} Order
          </span>
        </div>
        <div className="grid grid-cols-3 gap-2 mb-3">
          <div className="rounded-control bg-background px-3 py-2.5">
            <p className="text-[11px] font-semibold text-text-secondary">Masuk</p>
            <p className="mt-0.5 text-[12px] font-bold text-status-success tabular-nums whitespace-nowrap block" data-rekap-masuk data-nilai={hariIni.masuk.toString()}>+{formatRupiah(hariIni.masuk)}</p>
          </div>
          <div className="rounded-control bg-background px-3 py-2.5">
            <p className="text-[11px] font-semibold text-text-secondary">Keluar</p>
            <p className="mt-0.5 text-[12px] font-bold text-status-danger tabular-nums whitespace-nowrap block" data-rekap-keluar data-nilai={hariIni.keluar.toString()}>-{formatRupiah(hariIni.keluar)}</p>
          </div>
          <div className="rounded-control bg-secondary-container/45 px-3 py-2.5 text-right">
            <p className="text-[11px] font-semibold text-text-secondary">Selisih</p>
            <p data-g8h="r1-selisih" className="mt-0.5 text-[12px] font-extrabold text-primary tabular-nums whitespace-nowrap block" data-rekap-selisih data-nilai={hariIni.selisih.toString()}>
              {hariIni.selisih >= 0n ? "+" : ""}{formatRupiah(hariIni.selisih)}
            </p>
          </div>
        </div>
        {/* Penerimaan per Metode Bayar DI DALAM kartu */}
        {paymentRows.isPending ? (
          <div className="border-t border-border pt-3">
            <p className="text-xs text-text-secondary">Memuat penerimaan...</p>
          </div>
        ) : metode.length === 0 ? (
          <div className="border-t border-border pt-3">
            <p className="text-xs text-text-secondary">Belum ada penerimaan hari ini.</p>
          </div>
        ) : (
          <div className="border-t border-border pt-3">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-text-secondary mb-2">Penerimaan per Metode Bayar</p>
            <div className="flex flex-col gap-1.5">
              {metode.map((m) => (
                <div key={m.label} className="flex items-center justify-between text-text-secondary" data-metode-rekap>
                  <span>{m.label}</span>
                  <span className="font-semibold text-on-surface tabular-nums" data-metode-jumlah={m.jumlah.toString()}>{formatRupiah(m.jumlah)}</span>
                </div>
              ))}
            </div>
            {/* Kirim Rekap ke WA DI DALAM kartu */}
            <a data-g8h="r1-cta-wa" className="mt-3 flex w-full min-h-[44px] items-center justify-center gap-2 rounded-xl bg-primary-container px-4 font-label-md font-semibold text-label-md text-on-primary shadow-sm hover:bg-primary" data-kirim-wa href={tautanWa} rel="noreferrer" target="_blank">
              <Share2 className="size-4" /> Kirim Rekap ke WA
            </a>
          </div>
        )}
      </section>

      {/* R3 Riwayat Rekap 7 Hari ? kartu p-4 shadow-sm, tanggal dengan tahun, sub "N order ? N pengeluaran", Selisih text-right */}
      <section className="mb-3" data-g8h="r3-section">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-text-secondary mb-2">Riwayat Rekap 7 Hari</p>
        {kasRows.isPending || orderRows.isPending ? (
          <div className="rounded-card border border-border bg-surface p-4 shadow-sm">
            <p className="text-xs text-text-secondary">Memuat rekap...</p>
          </div>
        ) : (
          <ul className="flex flex-col gap-2">
            {hari.map((h) => (
              <li key={h.tanggalIso} className="rounded-xl bg-surface p-4 shadow-sm space-y-2" data-rekap-hari={h.tanggalIso}>
                <div className="flex items-baseline justify-between gap-2 border-b border-border pb-2 mb-2">
                  <p className="text-sm font-semibold text-on-surface">{LABEL_HARI.format(new Date(h.tanggalIso + "T00:00:00.000Z"))}</p>
                  <p className="text-[11px] text-text-secondary" data-g8h="r3-label">{h.order} order · {h.pengeluaran} pengeluaran</p>
                </div>
                <div data-g8h="r3-grid" className="grid grid-cols-3 gap-1.5 text-[11px]">
                  <span data-g8h="r3-masuk" className="text-status-success" data-hari-masuk={h.masuk.toString()}>Masuk +{formatRupiah(h.masuk)}</span>
                  <span data-g8h="r3-keluar" className="text-status-danger" data-hari-keluar={h.keluar.toString()}>Keluar -{formatRupiah(h.keluar)}</span>
                  <span className="text-on-surface text-right" data-hari-selisih={h.selisih.toString()}>Selisih {h.selisih >= 0n ? "+" : ""}{formatRupiah(h.selisih)}</span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
      {/* Tabel rekap bulanan lama (utility tetap — collapsible). */}
      <section className="no-print">
        <button
          aria-expanded={rekapTerbuka}
          className="flex min-h-12 w-full items-center justify-between gap-2 rounded-card border border-border bg-surface px-4 text-sm font-semibold text-on-surface"
          data-toggle="rekap-harian"
          onClick={() => padaRekapTerbuka(!rekapTerbuka)}
          type="button"
        >
          <span>Rekap Bulanan (tabel)</span>
          <span className="text-xs font-semibold text-primary">
            {rekapTerbuka ? "Tutup" : "Buka"}
          </span>
        </button>
        {rekapTerbuka ? (
          <div className="mt-2 rounded-card border border-border bg-surface p-3" data-tabel-rekap>
            <Input
              aria-label="Periode bulan rekap"
              className="mb-2 w-40"
              type="month"
              value={bulan}
              onChange={(event) => padaBulan(event.target.value)}
            />
            {rekap.isPending ? (
              <p className="text-sm text-text-secondary">Memuat laporan...</p>
            ) : rekap.error ? (
              <p className="text-sm font-medium text-status-danger" role="alert">
                Gagal memuat rekap harian.
              </p>
            ) : barisRekapBulan.length === 0 ? (
              <p className="text-sm text-text-secondary">
                Belum ada aktivitas jurnal pada bulan ini.
              </p>
            ) : (
              <TabelLaporan
                kolom={[
                  "Tanggal",
                  "Penjualan",
                  "HPP",
                  "Laba kotor",
                  "Kas masuk",
                  "Piutang",
                  "UMP",
                  "Beban",
                ]}
              >
                {barisRekapBulan.map((row) => (
                  <tr className="border-b border-border/60" key={row.tanggal}>
                    <td className="px-3 py-2">{row.tanggal}</td>
                    <td className="px-3 py-2">{formatRupiah(row.pendapatan)}</td>
                    <td className="px-3 py-2">{formatRupiah(row.hpp)}</td>
                    <td className="px-3 py-2 font-semibold">
                      {formatRupiah(row.laba_kotor)}
                    </td>
                    <td className="px-3 py-2">{formatRupiah(row.kas_masuk)}</td>
                    <td className="px-3 py-2">{formatRupiah(row.piutang)}</td>
                    <td className="px-3 py-2">{formatRupiah(row.uang_muka)}</td>
                    <td className="px-3 py-2">{formatRupiah(row.beban)}</td>
                  </tr>
                ))}
              </TabelLaporan>
            )}
          </div>
        ) : null}
      </section>

      {/* Footer unduh/cetak (utility tetap). */}
      <footer
        className="mb-2 flex items-center justify-between gap-3 rounded-card border border-border bg-secondary-container/40 p-4 no-print"
        data-footer="unduh"
      >
        <div className="min-w-0">
          <p className="text-sm font-semibold text-on-surface">
            Butuh rekap pembukuan bulanan?
          </p>
          <p className="text-[11px] text-text-secondary">
            Ekspor jurnal, laba rugi &amp; arus kas ke CSV
          </p>
          {footerGalat ? (
            <p className="mt-1 rounded-control bg-status-danger/10 px-2 py-1 text-xs font-medium text-status-danger" role="alert">
              {footerGalat}
            </p>
          ) : null}
        </div>
        <div className="flex shrink-0 flex-col gap-1">
          <button
            className="min-h-9 rounded-control bg-primary px-3 text-xs font-semibold text-white"
            onClick={padaUnduhRekap}
            type="button"
          >
            Unduh CSV
          </button>
          <button
            className="min-h-9 rounded-control border border-border px-3 text-xs font-semibold text-on-surface"
            onClick={() => window.print()}
            type="button"
          >
            Cetak / PDF
          </button>
        </div>
      </footer>
    </>
  );
}
