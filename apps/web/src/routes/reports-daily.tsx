import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, Navigate } from "react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  ArrowDown,
  ArrowUp,
  MinusCircle,
  PlusCircle,
  Wallet,
  Eye,
  Info,
  PiggyBank,
  TrendingUp,
  Camera,
  X,
} from "lucide-react";

import {
  CHIP_KATEGORI_PENGELUARAN,
  CHIP_QUICK,
  SUMBER_PENGELUARAN,
  formatRupiah,
  labelRiwayatKas,
  parseRupiah,
  pengeluaranFormSchema,
  tanggalPengeluaranIso,
  templatePengingatWa,
  templateTagihWa,
  tautanWaPelanggan,
  KATEGORI_PEMASUKAN,
  SUMBER_PEMASUKAN,
  CHIP_QUICK_MASUK,
  CAPTION_STOK_TIDAK_TERPOTONG,
  pemasukanFormSchema,
  tanggalPemasukanIso,
  dampakSaldo,
  formatSaldoTeks,
  totalSaldo,
} from "@gerailo/shared";

import { LaporanShell, TabelLaporan } from "@/components/laporan-shell";
import { Input } from "@/components/ui/input";
import {
  useBuktiByEntries,
  useHapusBukti,
  useLampirBukti,
  useUrlBukti,
  validasiBerkasBukti,
} from "@/hooks/use-bukti";
import type { BuktiRow } from "@/hooks/use-bukti";
import {
  formatPersenLabaKotor,
  labelStatusPesanan,
  waktuRelatifWib,
} from "@/lib/keuangan-ui";
import { rentangChipsWib, tanggalWib, type JenisRentangChips } from "@/lib/beranda";
import { unduhCsv } from "@/lib/unduh-csv";
import { pesanAksi } from "@/lib/form-error";
import { usePrimaryBusiness } from "@/hooks/use-primary-business";
import { supabase } from "@/lib/supabase";
import {
  bulanBerjalan,
  useDueDateOrders,
  useKasRentangWib,
  usePiutangUmp,
  usePnlBulan,
  useRekapHarian,
  useRiwayatKas,
  useSaldoAkun,
  type PiutangUmpRow,
  type SaldoAkunRow,
} from "@/hooks/use-reports";

export function ReportsDailyPage() {
  const { business, isPending: businessPending } = usePrimaryBusiness();
  const qc = useQueryClient();
  const rekap = useRekapHarian(business?.id);
  const [bulan, setBulan] = useState(bulanBerjalan());
  const [periode, setPeriode] = useState<JenisRentangChips>("BULAN_INI");
  const [tanggalPilih, setTanggalPilih] = useState<string>(tanggalWib(new Date()));
  const rentang = rentangChipsWib(periode, new Date(), tanggalPilih);
  const rentangIso = { mulai: rentang.mulai.toISOString(), selesai: rentang.selesai.toISOString() };
  const kas = useKasRentangWib(business?.id, rentangIso);
  const riwayat = useRiwayatKas(business?.id, rentangIso);
  // 0028 — chip "Bukti terlampir" per item riwayat (query bukti per entri;
  // read-only RLS owner; TanStack Query).
  const entryIdsRiwayat = (riwayat.data ?? []).map((row) => row.entryId);
  const buktiRiwayat = useBuktiByEntries(business?.id ?? null, entryIdsRiwayat);
  const [buktiTerbuka, setBuktiTerbuka] = useState<BuktiRow | null>(null);
  const pnl = usePnlBulan(business?.id);
  const piutang = usePiutangUmp(business?.id);
  const saldoAkun = useSaldoAkun(business?.id);
  const [sembunyiSaldo, setSembunyiSaldo] = useState(false);
  const barisSaldo = saldoAkun.data ?? [];
  const totalSaldoOperasional = totalSaldo(barisSaldo);
  const [modalBuka, setModalBuka] = useState(false);
  const [modalMasukBuka, setModalMasukBuka] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [konfirmasi, setKonfirmasi] = useState<string | null>(null);
  const [galatBayar, setGalatBayar] = useState<string | null>(null);
  const [filterRiwayat, setFilterRiwayat] = useState<"SEMUA" | "MASUK" | "KELUAR">(
    "SEMUA",
  );
  const [rekapTerbuka, setRekapTerbuka] = useState(false);
  const [footerGalat, setFooterGalat] = useState<string | null>(null);
  const piutangItems = (piutang.data ?? []).filter(
    (row) => row.piutang > 0n || row.uang_muka > 0n,
  );
  const dueDateOrders = useDueDateOrders(
    business?.id,
    piutangItems.map((row) => row.order_id),
  );

  const lunasi = useMutation({
    mutationFn: async (row: PiutangUmpRow) => {
      const { error } = await supabase.rpc("record_payment", {
        p_order_id: row.order_id,
        p_jenis: "PELUNASAN",
        // supabase-js: BIGINT dikirim sebagai number/string — pola cast #76.
        p_jumlah: row.piutang as unknown as number,
        p_kanal: "MANUAL",
      });
      if (error) {
        throw error;
      }
    },
    onSuccess: () => {
      setStatus("Pembayaran tercatat — piutang diperbarui.");
      setGalatBayar(null);
      setKonfirmasi(null);
      void qc.invalidateQueries({ queryKey: ["piutang-ump", business?.id] });
      void qc.invalidateQueries({ queryKey: ["orders", business?.id] });
      void qc.invalidateQueries({ queryKey: ["rekap-harian", business?.id] });
      void qc.invalidateQueries({ queryKey: ["kas-rentang", business?.id] });
      void qc.invalidateQueries({ queryKey: ["riwayat-kas", business?.id] });
    },
    onError: (error) => {
      const pesan = error instanceof Error ? error.message : "Gagal mencatat pembayaran.";
      setGalatBayar(
        /TRANSISI_TIDAK_VALID/.test(pesan)
          ? "Status pesanan tidak mengizinkan pelunasan."
          : /PEMBAYARAN_MELEBIHI_TOTAL/.test(pesan)
            ? "Jumlah melebihi sisa tagihan."
            : /KANAL_PEMBAYARAN_TIDAK_VALID/.test(pesan)
              ? "Kanal pembayaran tidak valid."
              : pesan,
      );
    },
  });

  if (businessPending) {
    return <p className="p-6 text-sm text-text-secondary">Memuat usaha...</p>;
  }

  if (!business) {
    return <Navigate to="/onboarding" replace />;
  }

  const baris = (rekap.data ?? []).filter((row) =>
    row.tanggal.startsWith(`${bulan}-`),
  );
  const totalMasuk = kas.data?.masuk ?? 0n;
  const totalKeluar = kas.data?.keluar ?? 0n;
  const riwayatTampil = (riwayat.data ?? []).filter((row) => {
    if (filterRiwayat === "SEMUA") {
      return true;
    }
    return row.arah === (filterRiwayat === "MASUK" ? "masuk" : "keluar");
  });
  const bulanWib = bulanBerjalan();
  const pnlBulan = (pnl.data ?? []).find((row) => row.bulan.startsWith(bulanWib));
  const labaBersih = (pnlBulan?.laba_kotor ?? 0n) - (pnlBulan?.beban ?? 0n);
  const persenLabaKotor = formatPersenLabaKotor(
    pnlBulan?.laba_kotor ?? 0n,
    pnlBulan?.pendapatan ?? 0n,
  );
  const totalPiutang = piutangItems.reduce((total, row) => total + row.piutang, 0n);
  const totalUmp = piutangItems.reduce((total, row) => total + row.uang_muka, 0n);
  const belumLunas = piutangItems.filter((row) => row.piutang > 0n).length;
  const labelBulanPnl = new Intl.DateTimeFormat("id-ID", {
    month: "long",
    year: "numeric",
  }).format(new Date());
  const jatuhTempoHariIni = (due: string | null | undefined): boolean =>
    Boolean(due) && tanggalWib(due as string) === tanggalWib(new Date());

  const unduhRekap = async () => {
    try {
      await unduhCsv("rekap-harian", bulan);
    } catch (error) {
      setFooterGalat(pesanAksi(error, "Gagal mengunduh CSV. Coba lagi."));
    }
  };

  return (
    <LaporanShell
      bulan={bulan}
      deskripsi="Jurnal otomatis · Laba rugi, arus kas, piutang & UMP"
      jenisExport="rekap-harian"
      judul="Laporan & Keuangan"
      padaBulanChange={setBulan}
      aksiHeader={false}
      tampilkanFilter={false}
      tandaiJudul="laporan-keuangan"
    >
      <div className="mb-3 grid grid-cols-2 gap-2">
        <button
          className="flex min-h-12 items-center justify-center gap-2 rounded-card bg-primary px-4 font-label-lg text-label-lg text-on-primary hover:bg-primary-container"
          data-cta="catat-masuk"
          onClick={() => {
            setStatus(null);
            setModalMasukBuka(true);
          }}
          type="button"
        >
          <PlusCircle aria-hidden="true" className="h-5 w-5" />
          Catat Masuk
        </button>
        <button
          className="flex min-h-12 items-center justify-center gap-2 rounded-card border border-status-danger/40 bg-surface px-4 text-sm font-bold text-status-danger hover:bg-status-danger/10"
          data-cta="catat-keluar"
          onClick={() => {
            setStatus(null);
            setModalBuka(true);
          }}
          type="button"
        >
          <MinusCircle aria-hidden="true" className="h-5 w-5" />
          Catat Keluar
        </button>
      </div>

      {status ? (
        <p
          className="mb-3 rounded-control bg-status-success/10 px-3 py-2 text-sm font-medium text-status-success"
          role="status"
        >
          {status}
        </p>
      ) : null}

      <div className="mb-2 flex flex-wrap gap-1.5" role="group" aria-label="Periode keuangan">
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
            onClick={() => setPeriode(nilai)}
            type="button"
          >
            {label}
          </button>
        ))}
      </div>
      {periode === "PILIH_TANGGAL" ? (
        <input
          aria-label="Pilih tanggal periode"
          className="mb-2 min-h-11 rounded-control border border-border bg-surface px-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary-soft"
          onChange={(event) => setTanggalPilih(event.target.value)}
          type="date"
          value={tanggalPilih}
        />
      ) : null}

      {/* 0027 — hero Total Saldo Operasional (posisi per desain: setelah
          chips, sebelum kartu masuk/keluar). N3: toggle mata = SEMUA angka
          saldo; default TERLIHAT; tidak persisten; hidden = "Rp ••••" +
          atribut data dihapus dari DOM. N1: saldo negatif jujur ("-Rp…").
          N4 0026: hero = arus kas termasuk T13 modal (financing) — bukan
          angka pendapatan; caption menjelaskan. */}
      {saldoAkun.isPending ? null : (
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
              onClick={() => setSembunyiSaldo((nilai) => !nilai)}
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
            <span data-nilai-count={(kas.data?.nMasuk ?? 0).toString()}>
              {kas.data?.nMasuk ?? 0}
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
            <span data-nilai-count={(kas.data?.nKeluar ?? 0).toString()}>
              {kas.data?.nKeluar ?? 0}
            </span>{" "}
            transaksi keluar
          </p>
        </div>
      </div>

      <section className="mb-3 rounded-card border border-border bg-surface p-4" data-kartu="pnl">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="text-sm font-semibold text-on-surface">
            Ringkasan Laba Rugi (Bulan Ini)
          </h2>
          <div className="flex items-baseline gap-2">
            {persenLabaKotor ? (
              <span
                className="rounded-full bg-status-success/10 px-2 py-0.5 text-[10px] font-bold text-status-success"
                data-nilai="laba_persen"
              >
                Laba Kotor {persenLabaKotor}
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
            <dt className="font-semibold text-on-surface">Laba bersih</dt>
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

      <section className="mb-3 rounded-card border border-border bg-surface p-4" data-kartu="piutang">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="text-sm font-semibold text-on-surface">Tagihan Pelanggan</h2>
          <div className="flex items-baseline gap-2">
            {belumLunas > 0 ? (
              <span
                className="rounded-full bg-status-danger/10 px-2 py-0.5 text-[10px] font-bold text-status-danger"
                data-badge-belum-lunas={belumLunas.toString()}
              >
                {belumLunas} Belum Lunas
              </span>
            ) : null}
            <Link
              className="text-[11px] font-semibold text-primary"
              data-detail="receivables"
              to="/reports/receivables"
            >
              Lihat detail
            </Link>
          </div>
        </div>
        <div className="mt-2 grid grid-cols-2 gap-2">
          <div className="rounded-control border border-border p-2">
            <p className="text-[11px] text-text-secondary">Piutang (Sisa Tagihan)</p>
            <p
              className="text-sm font-bold text-on-surface"
              data-angka={totalPiutang.toString()}
              data-nilai="piutang"
            >
              {formatRupiah(totalPiutang)}
            </p>
          </div>
          <div className="rounded-control border border-border p-2">
            <p className="text-[11px] text-text-secondary">UMP (DP Diterima)</p>
            <p
              className="text-sm font-bold text-on-surface"
              data-angka={totalUmp.toString()}
              data-nilai="ump"
            >
              {formatRupiah(totalUmp)}
            </p>
          </div>
        </div>
        {galatBayar ? (
          <p
            className="mt-2 rounded-control bg-status-danger/10 px-3 py-2 text-sm font-medium text-status-danger"
            role="alert"
          >
            {galatBayar}
          </p>
        ) : null}
        {piutangItems.length === 0 ? (
          <p className="mt-2 text-xs text-text-secondary">Belum ada piutang atau uang muka.</p>
        ) : (
          <ul className="mt-2 flex flex-col gap-2">
            {piutangItems.map((row) => {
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
                <li className="rounded-card border border-border p-3" data-piutang-item key={row.order_id}>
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
      </section>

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
              onClick={() => setFilterRiwayat(nilai)}
              type="button"
            >
              {label}
            </button>
          ))}
        </div>
        {riwayat.isPending ? (
          <p className="mt-2 text-xs text-text-secondary">Memuat riwayat kas...</p>
        ) : riwayatTampil.length === 0 ? (
          <p className="mt-2 text-xs text-text-secondary">
            Belum ada transaksi kas pada periode ini.
          </p>
        ) : (
          <ul className="mt-2 flex flex-col gap-2">
            {riwayatTampil.map((row) => (
              <li
                className="flex items-center justify-between gap-3 rounded-card border border-border bg-surface p-2"
                data-riwayat-item
                key={row.id}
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
                      {buktiRiwayat.data?.get(row.entryId) ? (
                        <button
                          className="flex min-h-5 items-center gap-0.5 rounded-full border border-border px-1.5 py-0.5 text-[10px] font-semibold text-primary hover:bg-surface-container"
                          data-bukti-chip
                          onClick={() => setBuktiTerbuka(buktiRiwayat.data?.get(row.entryId) ?? null)}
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

      {buktiTerbuka ? (
        <LightboxBukti bukti={buktiTerbuka} onTutup={() => setBuktiTerbuka(null)} />
      ) : null}

      {modalBuka ? (
        <ModalCatatKeluar
          businessId={business.id}
          sembunyiSaldo={sembunyiSaldo}
          saldoAkun={barisSaldo}
          onSukses={(teks) => {
            setStatus(teks);
            setModalBuka(false);
          }}
          onTutup={() => setModalBuka(false)}
        />
      ) : null}

      {modalMasukBuka ? (
        <ModalCatatMasuk
          businessId={business.id}
          ordersSisa={piutangItems.filter((row) => row.piutang > 0n)}
          sembunyiSaldo={sembunyiSaldo}
          saldoAkun={barisSaldo}
          onSukses={(teks) => {
            setStatus(teks);
            setModalMasukBuka(false);
          }}
          onTutup={() => setModalMasukBuka(false)}
        />
      ) : null}

      <section className="no-print">
        <button
          aria-expanded={rekapTerbuka}
          className="flex min-h-12 w-full items-center justify-between gap-2 rounded-card border border-border bg-surface px-4 text-sm font-semibold text-on-surface"
          data-toggle="rekap-harian"
          onClick={() => setRekapTerbuka((nilai) => !nilai)}
          type="button"
        >
          <span>Rekap Harian</span>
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
              onChange={(event) => setBulan(event.target.value)}
            />
            {rekap.isPending ? (
              <p className="text-sm text-text-secondary">Memuat laporan...</p>
            ) : rekap.error ? (
              <p className="text-sm font-medium text-status-danger" role="alert">
                Gagal memuat rekap harian.
              </p>
            ) : baris.length === 0 ? (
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
                {baris.map((row) => (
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
            onClick={() => void unduhRekap()}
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
    </LaporanShell>
  );
}

const inputPengeluaran =
  "min-h-11 w-full rounded-control border border-border bg-surface px-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary-soft";

/** Label tanggal (N2): formatter WIB pola beranda — "Hari Ini, 8 Des 2026 · Pukul 10:30 WIB". */
function labelTanggalWib(tanggal: string, sekarang: Date = new Date()): string {
  const namaTanggal = new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
    year: "numeric",
  }).format(new Date(`${tanggal}T00:00:00.000Z`));

  if (tanggal !== tanggalWib(sekarang)) {
    return namaTanggal;
  }

  const jam = new Intl.DateTimeFormat("id-ID", {
    hour: "2-digit",
    hour12: false,
    minute: "2-digit",
    timeZone: "Asia/Jakarta",
  }).format(sekarang);

  return `Hari Ini, ${namaTanggal} · Pukul ${jam} WIB`;
}

// G8b — modal bottom-sheet ala Stitch (menggantikan panel collapsible G8).
// RPC/angka jurnal TIDAK berubah (0024): hanya presentasi. DROPPED (ACC 8 Des):
// catatan/textarea, bukti struk, "Saldo: Rp…", hero Total Saldo, CTA "Catat
// Masuk", kalimat dampak saldo — guard absensi di smoke (6 pola).
function ModalCatatKeluar({
  businessId,
  sembunyiSaldo,
  saldoAkun,
  onTutup,
  onSukses,
}: {
  businessId: string;
  sembunyiSaldo: boolean;
  saldoAkun: SaldoAkunRow[];
  onTutup: () => void;
  onSukses: (teks: string) => void;
}) {
  const qc = useQueryClient();
  const [nominal, setNominal] = useState("");
  const [keterangan, setKeterangan] = useState("");
  const [chipAktif, setChipAktif] = useState<
    (typeof CHIP_KATEGORI_PENGELUARAN)[number]["chip"]
  >("Bahan Baku");
  const [sumber, setSumber] = useState<string>(SUMBER_PENGELUARAN[0].kode);
  const [tanggal, setTanggal] = useState<string>(tanggalWib(new Date()));
  const [ubahTanggal, setUbahTanggal] = useState(false);
  const [kategoriTerbuka, setKategoriTerbuka] = useState(false);
  const [galat, setGalat] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  // 0028 — bukti struk: file dipilih di seksi; upload SETELAH entri tersimpan
  // (gagal upload = pesan jujur, entry tetap sah).
  const [berkasBukti, setBerkasBukti] = useState<File | null>(null);
  const [galatBukti, setGalatBukti] = useState<string | null>(null);
  const inputBuktiRef = useRef<HTMLInputElement>(null);
  const lampirBukti = useLampirBukti();

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  useEffect(() => {
    const padaTombol = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onTutup();
      }
    };
    window.addEventListener("keydown", padaTombol);
    return () => window.removeEventListener("keydown", padaTombol);
  }, [onTutup]);

  const kategori =
    CHIP_KATEGORI_PENGELUARAN.find((c) => c.chip === chipAktif) ??
    CHIP_KATEGORI_PENGELUARAN[0];

  const simpan = useMutation({
    mutationFn: async (input: {
      beban_kode: string;
      sumber: string;
      jumlah: bigint;
      tanggal: string;
      keterangan?: string;
    }) => {
      const { data, error } = await supabase.rpc("catat_pengeluaran", {
        p_beban_kode: input.beban_kode,
        // supabase-js: BIGINT dikirim sebagai number/string — pola cast #76.
        p_jumlah: input.jumlah as unknown as number,
        p_sumber: input.sumber,
        p_tanggal: tanggalPengeluaranIso(input.tanggal),
        p_keterangan: input.keterangan,
      });

      if (error) {
        throw error;
      }

      return data as string;
    },
    onSuccess: async (entryId) => {
      void qc.invalidateQueries({ queryKey: ["rekap-harian", businessId] });
      void qc.invalidateQueries({ queryKey: ["arus-kas", businessId] });
      void qc.invalidateQueries({ queryKey: ["pnl-bulan", businessId] });
      void qc.invalidateQueries({ queryKey: ["pendapatan-hari-ini", businessId] });
      void qc.invalidateQueries({ queryKey: ["kas-rentang", businessId] });
      void qc.invalidateQueries({ queryKey: ["riwayat-kas", businessId] });
      setNominal("");
      setKeterangan("");
      // 0028 — lampir bukti SETELAH entri tersimpan (alur dua-fase; gagal
      // upload = pesan jujur, entry tetap sah — ACC GATE PREP).
      let teks = "Pengeluaran tersimpan — laporan di bawah ikut diperbarui.";
      if (berkasBukti) {
        try {
          await lampirBukti.mutateAsync({
            businessId,
            entryId,
            berkas: berkasBukti,
          });
          void qc.invalidateQueries({ queryKey: ["journal-bukti"] });
          teks = "Pengeluaran & bukti tersimpan — laporan di bawah ikut diperbarui.";
        } catch (error) {
          teks = error instanceof Error
            ? error.message
            : "Pengeluaran tersimpan, tetapi bukti gagal diunggah.";
        }
      }
      setBerkasBukti(null);
      setGalatBukti(null);
      onSukses(teks);
    },
    onError: (error) => {
      setGalat(
        error instanceof Error ? error.message : "Gagal menyimpan pengeluaran.",
      );
    },
  });

  const kirim = (event: FormEvent) => {
    event.preventDefault();
    setGalat(null);

    let jumlah: bigint;
    try {
      jumlah = parseRupiah(nominal);
    } catch {
      setGalat("Nominal tidak valid — isi angka rupiah (mis. 25000).");
      return;
    }

    const hasil = pengeluaranFormSchema.safeParse({
      beban_kode: kategori.akun,
      sumber,
      jumlah,
      tanggal,
      keterangan,
    });

    if (!hasil.success) {
      setGalat(hasil.error.issues[0]?.message ?? "Periksa isian pengeluaran.");
      return;
    }

    simpan.mutate(hasil.data);
  };

  // Quick chip = aritmetika BIGINT (tanpa Number()); parse/format tetap money.ts.
  const tambahCepat = (nilai: bigint) => {
    let dasar = 0n;
    if (nominal.trim().length > 0) {
      try {
        dasar = parseRupiah(nominal);
      } catch {
        dasar = 0n;
      }
    }
    setNominal((dasar + nilai).toString());
  };

  // 0027 — dampak live: nominal sekarang (N2: tampil bila > 0).
  const akunSumber = sumber === "BANK" ? "1-1020" : "1-1010";
  const saldoUntuk = (akunKode: string): bigint =>
    saldoAkun.find((row) => row.akun_kode === akunKode)?.saldo ?? 0n;
  const namaAkunUntuk = (akunKode: string): string =>
    saldoAkun.find((row) => row.akun_kode === akunKode)?.akun_nama ?? "";
  let jumlahDampakKeluar = 0n;
  if (nominal.trim().length > 0) {
    try {
      jumlahDampakKeluar = parseRupiah(nominal);
    } catch {
      jumlahDampakKeluar = 0n;
    }
  }

  return (
    <div
      className="fixed inset-0 z-[60] flex items-end justify-center bg-black/40 sm:items-center sm:p-4"
      onClick={onTutup}
      role="presentation"
    >
      <div
        aria-label="Catat Uang Keluar"
        aria-modal="true"
        className="max-h-[92vh] w-full overflow-y-auto rounded-t-[28px] border border-border bg-surface p-5 pb-8 shadow-xl sm:max-w-lg sm:rounded-card"
        onClick={(event) => event.stopPropagation()}
        role="dialog"
      >
        <div aria-hidden="true" className="mx-auto mb-4 h-1.5 w-12 rounded-full bg-border" />

        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-status-danger">
              <span aria-hidden="true" className="h-2 w-2 rounded-full bg-status-danger" />
              Uang Keluar
            </p>
            <h2 className="text-lg font-bold text-on-surface">Catat Uang Keluar</h2>
            <p className="text-xs text-text-secondary">
              Pengeluaran belanja operasional &amp; bahan baku
            </p>
          </div>
          <button
            aria-label="Tutup"
            className="flex min-h-11 min-w-11 items-center justify-center rounded-full text-text-secondary hover:bg-surface-container"
            onClick={onTutup}
            type="button"
          >
            <X aria-hidden="true" className="h-5 w-5" />
          </button>
        </div>

        <form className="flex flex-col gap-3" onSubmit={(event) => kirim(event)}>
          <div className="rounded-card border border-status-danger/30 bg-status-danger/5 p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="font-label-md text-label-md text-on-surface font-semibold">
                Nominal Pengeluaran
              </span>
              <span className="rounded-full bg-status-danger/10 px-2 py-0.5 text-[10px] font-bold text-status-danger">
                Uang Keluar (-)
              </span>
            </div>
            <div className="mt-2 flex items-baseline gap-1">
              <span className="text-lg font-semibold text-text-secondary">Rp</span>
              <input
                aria-label="Nominal Pengeluaran"
                className="min-w-0 flex-1 bg-transparent text-3xl font-bold text-on-surface outline-none placeholder:text-text-secondary/50"
                inputMode="numeric"
                onChange={(event) => setNominal(event.target.value)}
                placeholder="0"
                ref={inputRef}
                value={nominal}
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {CHIP_QUICK.map((nilai) => (
              <button
                className="min-h-9 rounded-full border border-border px-3 text-xs font-semibold text-primary hover:bg-secondary-container"
                data-chip-quick={nilai.toString()}
                key={nilai.toString()}
                onClick={() => tambahCepat(nilai)}
                type="button"
              >
                +{formatRupiah(nilai)}
              </button>
            ))}
          </div>

          <div className="flex items-center justify-between gap-2">
            <p className="font-label-md text-label-md text-on-surface font-semibold">
              Kategori Pengeluaran
            </p>
            <button
              className="min-h-8 text-xs font-semibold text-primary"
              data-ubah-kategori
              onClick={() => setKategoriTerbuka(true)}
              type="button"
            >
              Ubah Kategori
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {(kategoriTerbuka ? CHIP_KATEGORI_PENGELUARAN : [kategori]).map((chip) => {
              const aktif = chip.chip === chipAktif;
              return (
                <button
                  aria-pressed={aktif}
                  className={
                    aktif
                      ? "flex min-h-9 items-center gap-1 rounded-full border border-primary bg-primary px-3 text-xs font-semibold text-white"
                      : "flex min-h-9 items-center gap-1 rounded-full border border-border px-3 text-xs font-semibold text-on-surface hover:bg-surface-container"
                  }
                  data-chip-kategori={chip.akun}
                  key={chip.chip}
                  onClick={() => {
                    setChipAktif(chip.chip);
                    setKategoriTerbuka(false);
                  }}
                  type="button"
                >
                  <span aria-hidden="true">{chip.emoji}</span>
                  {chip.chip}
                </button>
              );
            })}
          </div>

          <div className="flex flex-col gap-1">
            <label
              className="font-label-md text-label-md text-on-surface font-semibold"
              htmlFor="catatan-pengeluaran"
            >
              Catatan Pembelian / Keterangan
            </label>
            <div className="rounded-xl border border-border bg-surface-container-low p-3">
              <textarea
                className="w-full resize-none bg-transparent text-sm text-on-surface outline-none placeholder:text-text-secondary/60"
                id="catatan-pengeluaran"
                maxLength={200}
                onChange={(event) => setKeterangan(event.target.value)}
                placeholder="Contoh: Beli cabai rawit 5kg, bawang merah 3kg, dan minyak goreng di Pasar Induk"
                rows={2}
                value={keterangan}
              />
              <div className="flex justify-end pt-1">
                <span className="text-[11px] text-text-secondary">
                  {keterangan.length} karakter
                </span>
              </div>
            </div>
          </div>

          <p className="font-label-md text-label-md text-on-surface font-semibold">
            Sumber Dana
          </p>
          <div className="grid grid-cols-2 gap-2">
            {SUMBER_PENGELUARAN.map((opsi) => {
              const aktif = sumber === opsi.kode;
              const saldoAkunTerpilih = saldoAkun.find((row) => row.akun_kode === opsi.akun);
              return (
                <button
                  aria-pressed={aktif}
                  className={
                    aktif
                      ? "flex min-h-14 flex-col items-start justify-center rounded-card border border-primary bg-primary/5 px-3 text-left"
                      : "flex min-h-14 flex-col items-start justify-center rounded-card border border-border px-3 text-left hover:bg-surface-container"
                  }
                  data-sumber={opsi.kode}
                  key={opsi.kode}
                  onClick={() => setSumber(opsi.kode)}
                  type="button"
                >
                  <span className="text-sm font-bold text-on-surface">{opsi.label}</span>
                  {/* 0027 — "Saldo: Rp…" ala desain (saldo akun dari
                      v_saldo_akun; N3: hidden = "Rp ••••" + attr dihapus). */}
                  <span
                    className="text-[11px] text-text-secondary"
                    data-saldo={sembunyiSaldo ? undefined : opsi.akun}
                  >
                    {sembunyiSaldo
                      ? "Rp ••••"
                      : `Saldo: ${formatSaldoTeks(saldoAkunTerpilih?.saldo ?? 0n)}`}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="rounded-card border border-border p-3">
            <p className="font-label-md text-label-md text-on-surface font-semibold">
              Tanggal &amp; Waktu Transaksi
            </p>
            {ubahTanggal ? (
              <input
                aria-label="Tanggal"
                className={`${inputPengeluaran} mt-2`}
                onChange={(event) => setTanggal(event.target.value)}
                type="date"
                value={tanggal}
              />
            ) : (
              <div className="mt-1 flex items-center justify-between gap-2">
                <span className="text-sm font-semibold text-on-surface">
                  {labelTanggalWib(tanggal)}
                </span>
                <button
                  className="min-h-9 px-1 text-xs font-semibold text-primary"
                  onClick={() => setUbahTanggal(true)}
                  type="button"
                >
                  Ubah
                </button>
              </div>
            )}
          </div>

          {/* 0028 — seksi "Bukti Struk / Nota Belanja" ala desain (badge
              "Opsional"; kosong = tombol kamera; terisi = grid 2 kolom
              tombol + preview — ACC Q1; N1: nama file storage = UUID). */}
          <div className="space-y-2" data-bukti-keluar>
            <div className="flex items-center justify-between">
              <p className="font-label-md text-label-md text-on-surface font-semibold">
                Bukti Struk / Nota Belanja
              </p>
              <span className="text-[11px] text-text-secondary">Opsional</span>
            </div>
            {berkasBukti ? (
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  className="flex min-h-[94px] flex-col items-center justify-center rounded-xl bg-surface-container-low text-center transition-colors hover:bg-surface-container"
                  data-bukti-tombol-keluar
                  onClick={() => inputBuktiRef.current?.click()}
                  type="button"
                >
                  <span className="mb-1 flex h-8 w-8 items-center justify-center rounded-full bg-secondary-container text-primary">
                    <Camera aria-hidden="true" className="h-5 w-5" />
                  </span>
                  <span className="text-xs font-semibold text-primary">Foto Nota Baru</span>
                  <span className="text-[10px] text-text-secondary">Kamera / Galeri</span>
                </button>
                <div
                  className="relative flex items-center gap-2 rounded-xl bg-surface-container-low p-2 shadow-xs"
                  data-bukti-preview
                >
                  <span className="h-16 w-14 shrink-0 overflow-hidden rounded-lg bg-surface">
                    <img
                      alt=""
                      className="h-full w-full object-cover"
                      src={URL.createObjectURL(berkasBukti)}
                    />
                  </span>
                  <div className="flex min-w-0 flex-col pr-5">
                    <span className="truncate text-[11px] font-bold text-on-surface">
                      {berkasBukti.name}
                    </span>
                    {/* preview pending — badge "Terlampir" hanya di chip
                        riwayat setelah tersimpan (jujur; deviasi mikro §8). */}
                    <span className="mt-0.5 text-[10px] text-text-secondary">
                      {Math.max(1, Math.round(berkasBukti.size / 1024))} KB
                    </span>
                  </div>
                  <button
                    aria-label="Hapus Nota"
                    className="absolute right-2 top-2 flex h-5 w-5 items-center justify-center rounded-full bg-status-danger/10 text-status-danger active:scale-90"
                    data-bukti-batal
                    onClick={() => {
                      setBerkasBukti(null);
                      setGalatBukti(null);
                    }}
                    type="button"
                  >
                    <X aria-hidden="true" className="h-3 w-3" />
                  </button>
                </div>
              </div>
            ) : (
              <button
                className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-surface-container-low transition-colors hover:bg-surface-container"
                data-bukti-tombol-keluar
                onClick={() => inputBuktiRef.current?.click()}
                type="button"
              >
                <Camera aria-hidden="true" className="h-5 w-5 text-primary" />
                <span className="text-xs font-semibold text-primary">Foto Nota Baru</span>
                <span className="text-[10px] text-text-secondary">Kamera / Galeri</span>
              </button>
            )}
            <input
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              data-bukti-input-keluar
              onChange={(event) => {
                const berkas = event.target.files?.[0] ?? null;
                setGalatBukti(berkas ? validasiBerkasBukti(berkas) : null);
                setBerkasBukti(berkas);
                event.target.value = "";
              }}
              ref={inputBuktiRef}
              type="file"
            />
            {galatBukti ? (
              <p className="text-xs font-medium text-status-danger" data-bukti-galat>
                {galatBukti}
              </p>
            ) : null}
          </div>

          {/* 0027 — baris "Dampak Saldo Otomatis" ala desain (N2: tampil
              HANYA bila nominal > 0; N3: ikut disembunyikan oleh mata). */}
          {jumlahDampakKeluar > 0n ? (
            <div
              className="flex items-start gap-2.5 rounded-card bg-secondary-container/50 p-3"
              data-dampak
            >
              <PiggyBank aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
              <div className="flex flex-col">
                <span className="font-label-md text-label-md font-bold text-primary">
                  Dampak Saldo Otomatis
                </span>
                <p className="mt-0.5 font-body-sm text-body-sm leading-snug text-on-surface-variant">
                  Pengeluaran ini akan langsung memotong{" "}
                  <strong className="font-semibold text-on-surface">
                    {namaAkunUntuk(akunSumber)}
                  </strong>{" "}
                  menjadi{" "}
                  <strong className="font-semibold text-status-danger">
                    {sembunyiSaldo
                      ? "Rp ••••"
                      : formatSaldoTeks(dampakSaldo(saldoUntuk(akunSumber), jumlahDampakKeluar, "keluar"))}
                  </strong>{" "}
                  dan memperbarui rekap laba kotor hari ini.
                </p>
              </div>
            </div>
          ) : null}

          {galat ? (
            <p
              className="rounded-control bg-status-danger/10 px-3 py-2 text-sm font-medium text-status-danger"
              role="alert"
            >
              {galat}
            </p>
          ) : null}

          <div className="mt-1 flex gap-2">
            <button
              className="min-h-11 flex-1 rounded-control border border-border px-3 text-sm font-semibold text-on-surface hover:bg-surface-container"
              onClick={onTutup}
              type="button"
            >
              Batal &amp; Kembali
            </button>
            <button
              className="min-h-[50px] flex-[2] rounded-xl bg-primary-container px-space-md text-on-primary font-label-lg text-label-lg font-bold shadow-[0_4px_12px_-2px_rgba(15,118,110,0.4)] hover:bg-primary"
              disabled={simpan.isPending}
              type="submit"
            >
              {simpan.isPending ? "Menyimpan..." : "Simpan Pengeluaran"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// 0026 — modal pemasukan ala Stitch `catat_uang_masuk` (f6f855fa, ACC 9 Des:
// GATE PREP 5 ruling + GATE PLAN N1-N4). Jalur jurnal via `catat_pemasukan`
// (lines eksplisit T13/T14); chip "Pelunasan COD / DP" = pemilih pesanan
// ber-piutang -> `record_payment` (tanpa duplikasi RPC; COD tidak ditawarkan;
// DRAFT otomatis absen). DROPPED (ACC): bukti transfer (0028), "Saldo: Rp"
// + dampak saldo (0027); caption stok (ruling Q1.1b) saat Penjualan Tunai.
function ModalCatatMasuk({
  businessId,
  ordersSisa,
  sembunyiSaldo,
  saldoAkun,
  onTutup,
  onSukses,
}: {
  businessId: string;
  ordersSisa: PiutangUmpRow[];
  sembunyiSaldo: boolean;
  saldoAkun: SaldoAkunRow[];
  onTutup: () => void;
  onSukses: (teks: string) => void;
}) {
  const qc = useQueryClient();
  const [nominal, setNominal] = useState("");
  const [keterangan, setKeterangan] = useState("");
  const [kategoriKode, setKategoriKode] = useState<string>(
    KATEGORI_PEMASUKAN[0].kode,
  );
  const [sumber, setSumber] = useState<string>(SUMBER_PEMASUKAN[0].kode);
  const [tanggal, setTanggal] = useState<string>(tanggalWib(new Date()));
  const [ubahTanggal, setUbahTanggal] = useState(false);
  const [kategoriTerbuka, setKategoriTerbuka] = useState(false);
  const [galat, setGalat] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  // 0028 — bukti transfer: hanya jalur jurnal (T13/T14) — pelunasan pesanan
  // memakai domain bukti pembayaran yang berbeda (bukan scope 0028).
  const [berkasBuktiMasuk, setBerkasBuktiMasuk] = useState<File | null>(null);
  const [galatBuktiMasuk, setGalatBuktiMasuk] = useState<string | null>(null);
  const inputBuktiMasukRef = useRef<HTMLInputElement>(null);
  const lampirBukti = useLampirBukti();

  useEffect(() => {
    inputRef.current?.focus();
    // Pemilih pesanan wajib data piutang segar saat modal dibuka (bisa saja
    // order ber-sisa dibuat di luar modal sejak halaman terakhir dimuat).
    void qc.invalidateQueries({ queryKey: ["piutang-ump", businessId] });
  }, [businessId, qc]);

  useEffect(() => {
    const padaTombol = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onTutup();
      }
    };
    window.addEventListener("keydown", padaTombol);
    return () => window.removeEventListener("keydown", padaTombol);
  }, [onTutup]);

  const kategori =
    KATEGORI_PEMASUKAN.find((k) => k.kode === kategoriKode) ??
    KATEGORI_PEMASUKAN[0];
  const jalurPemilih = kategori.pemilih;

  const simpan = useMutation({
    mutationFn: async (input: {
      kategori: string;
      sumber: string;
      jumlah: bigint;
      tanggal: string;
      keterangan?: string;
    }) => {
      const { data, error } = await supabase.rpc("catat_pemasukan", {
        p_kategori: input.kategori,
        // supabase-js: BIGINT dikirim sebagai number/string — pola cast #76.
        p_jumlah: input.jumlah as unknown as number,
        p_sumber: input.sumber,
        p_tanggal: tanggalPemasukanIso(input.tanggal),
        p_keterangan: input.keterangan,
      });

      if (error) {
        throw error;
      }

      return data as string;
    },
    onSuccess: async (entryId) => {
      void qc.invalidateQueries({ queryKey: ["rekap-harian", businessId] });
      void qc.invalidateQueries({ queryKey: ["pnl-bulan", businessId] });
      void qc.invalidateQueries({ queryKey: ["kas-rentang", businessId] });
      void qc.invalidateQueries({ queryKey: ["riwayat-kas", businessId] });
      setNominal("");
      setKeterangan("");
      // 0028 — lampir bukti SETELAH entri tersimpan (alur dua-fase; gagal
      // upload = pesan jujur, entry tetap sah).
      let teks = "Pemasukan tersimpan — jurnal masuk tercatat.";
      if (berkasBuktiMasuk) {
        try {
          await lampirBukti.mutateAsync({
            businessId,
            entryId,
            berkas: berkasBuktiMasuk,
          });
          void qc.invalidateQueries({ queryKey: ["journal-bukti"] });
          teks = "Pemasukan & bukti tersimpan — jurnal masuk tercatat.";
        } catch (error) {
          teks = error instanceof Error
            ? error.message
            : "Pemasukan tersimpan, tetapi bukti gagal diunggah.";
        }
      }
      setBerkasBuktiMasuk(null);
      setGalatBuktiMasuk(null);
      onSukses(teks);
    },
    onError: (error) => {
      setGalat(
        error instanceof Error ? error.message : "Gagal menyimpan pemasukan.",
      );
    },
  });

  const lunasi = useMutation({
    mutationFn: async (row: PiutangUmpRow) => {
      const { error } = await supabase.rpc("record_payment", {
        p_order_id: row.order_id,
        p_jenis: "PELUNASAN",
        // supabase-js: BIGINT dikirim sebagai number/string — pola cast #76.
        p_jumlah: row.piutang as unknown as number,
        p_kanal: "MANUAL",
      });
      if (error) {
        throw error;
      }
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["piutang-ump", businessId] });
      void qc.invalidateQueries({ queryKey: ["kas-rentang", businessId] });
      void qc.invalidateQueries({ queryKey: ["riwayat-kas", businessId] });
      void qc.invalidateQueries({ queryKey: ["rekap-harian", businessId] });
      onSukses("Pelunasan tercatat — piutang diperbarui.");
    },
    onError: (error) => {
      setGalat(
        error instanceof Error ? error.message : "Gagal mencatat pelunasan.",
      );
    },
  });

  const kirim = (event: FormEvent) => {
    event.preventDefault();
    setGalat(null);

    let jumlah: bigint;
    try {
      jumlah = parseRupiah(nominal);
    } catch {
      setGalat("Nominal tidak valid — isi angka rupiah (mis. 65000).");
      return;
    }

    if (kategori.pemilih) {
      setGalat("Pilih pesanan di daftar pelunasan.");
      return;
    }

    const hasil = pemasukanFormSchema.safeParse({
      kategori: kategori.kode,
      sumber,
      jumlah,
      tanggal,
      keterangan,
    });

    if (!hasil.success) {
      setGalat(hasil.error.issues[0]?.message ?? "Periksa isian pemasukan.");
      return;
    }

    simpan.mutate(hasil.data);
  };

  // Quick chip = aritmetika BIGINT (tanpa Number()); parse/format tetap money.ts.
  const tambahCepat = (nilai: bigint) => {
    let dasar = 0n;
    if (nominal.trim().length > 0) {
      try {
        dasar = parseRupiah(nominal);
      } catch {
        dasar = 0n;
      }
    }
    setNominal((dasar + nilai).toString());
  };

  // 0027 — dampak live: nominal sekarang (N2: tampil bila > 0).
  const akunSumberMasuk = sumber === "BANK" ? "1-1020" : "1-1010";
  const saldoUntuk = (akunKode: string): bigint =>
    saldoAkun.find((row) => row.akun_kode === akunKode)?.saldo ?? 0n;
  const namaAkunUntuk = (akunKode: string): string =>
    saldoAkun.find((row) => row.akun_kode === akunKode)?.akun_nama ?? "";
  let jumlahDampakMasuk = 0n;
  if (nominal.trim().length > 0) {
    try {
      jumlahDampakMasuk = parseRupiah(nominal);
    } catch {
      jumlahDampakMasuk = 0n;
    }
  }

  return (
    <div
      className="fixed inset-0 z-[60] flex items-end justify-center bg-black/40 sm:items-center sm:p-4"
      onClick={onTutup}
      role="presentation"
    >
      <div
        aria-label="Catat Uang Masuk"
        aria-modal="true"
        className="max-h-[92vh] w-full overflow-y-auto rounded-t-[28px] border border-border bg-surface p-5 pb-8 shadow-xl sm:max-w-lg sm:rounded-card"
        onClick={(event) => event.stopPropagation()}
        role="dialog"
      >
        <div aria-hidden="true" className="mx-auto mb-4 h-1.5 w-12 rounded-full bg-border" />

        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-status-success">
              <span aria-hidden="true" className="h-2 w-2 rounded-full bg-status-success" />
              Uang Masuk
            </p>
            <h2 className="text-lg font-bold text-on-surface">Catat Uang Masuk</h2>
            <p className="text-xs text-text-secondary">
              Pemasukan tunai, pelunasan, atau tambahan modal
            </p>
          </div>
          <button
            aria-label="Tutup Modal"
            className="flex min-h-11 min-w-11 items-center justify-center rounded-full text-text-secondary hover:bg-surface-container"
            onClick={onTutup}
            type="button"
          >
            <X aria-hidden="true" className="h-5 w-5" />
          </button>
        </div>

        {jalurPemilih ? (
          <PemilihPesanan
            galat={galat}
            lunasiPending={lunasi.isPending}
            onTutup={onTutup}
            orders={ordersSisa}
            pilih={(row) => {
              setGalat(null);
              lunasi.mutate(row);
            }}
          />
        ) : (
          <form className="flex flex-col gap-3" onSubmit={(event) => kirim(event)}>
            <div className="rounded-card border border-status-success/30 bg-status-success/5 p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="font-label-md text-label-md text-on-surface font-semibold">
                  Nominal Pemasukan
                </span>
                <span className="rounded-full bg-status-success/10 px-2 py-0.5 text-[10px] font-bold text-status-success">
                  Uang Masuk (+)
                </span>
              </div>
              <div className="mt-2 flex items-baseline gap-1">
                <span className="text-lg font-semibold text-text-secondary">Rp</span>
                <input
                  aria-label="Nominal Pemasukan"
                  className="min-w-0 flex-1 bg-transparent text-3xl font-bold text-on-surface outline-none placeholder:text-text-secondary/50"
                  inputMode="numeric"
                  onChange={(event) => setNominal(event.target.value)}
                  placeholder="0"
                  ref={inputRef}
                  value={nominal}
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {CHIP_QUICK_MASUK.map((nilai) => (
                <button
                  className="min-h-9 rounded-full border border-border px-3 text-xs font-semibold text-primary hover:bg-secondary-container"
                  data-chip-quick-masuk={nilai.toString()}
                  key={nilai.toString()}
                  onClick={() => tambahCepat(nilai)}
                  type="button"
                >
                  +{formatRupiah(nilai)}
                </button>
              ))}
            </div>

            <div className="flex items-center justify-between gap-2">
              <p className="font-label-md text-label-md text-on-surface font-semibold">
                Kategori Pemasukan
              </p>
              <button
                className="min-h-8 text-xs font-semibold text-primary"
                data-ubah-kategori-masuk
                onClick={() => setKategoriTerbuka((nilai) => !nilai)}
                type="button"
              >
                {kategoriTerbuka ? "Tutup" : "Ubah Kategori"}
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {(kategoriTerbuka ? KATEGORI_PEMASUKAN : [kategori]).map((chip) => {
                const aktif = chip.kode === kategoriKode;
                return (
                  <button
                    aria-pressed={aktif}
                    className={
                      aktif
                        ? "flex min-h-9 items-center gap-1 rounded-full border border-primary bg-primary px-3 text-xs font-semibold text-white"
                        : "flex min-h-9 items-center gap-1 rounded-full border border-border px-3 text-xs font-semibold text-on-surface hover:bg-surface-container"
                    }
                    data-chip-kategori-masuk={chip.kode}
                    key={chip.kode}
                    onClick={() => {
                      setKategoriKode(chip.kode);
                      setKategoriTerbuka(false);
                      setGalat(null);
                    }}
                    type="button"
                  >
                    {chip.label}
                  </button>
                );
              })}
            </div>

            {kategori.kode === "PENJUALAN_TUNAI" ? (
              <p className="text-[11px] text-text-secondary" data-caption-stok>
                {CAPTION_STOK_TIDAK_TERPOTONG}
              </p>
            ) : null}

            <div className="flex flex-col gap-1">
              <label
                className="font-label-md text-label-md text-on-surface font-semibold"
                htmlFor="catatan-pemasukan"
              >
                Catatan Pemasukan / Keterangan
              </label>
              <div className="rounded-xl border border-border bg-surface-container-low p-3">
                <textarea
                  className="w-full resize-none bg-transparent text-sm text-on-surface outline-none placeholder:text-text-secondary/60"
                  id="catatan-pemasukan"
                  maxLength={200}
                  onChange={(event) => setKeterangan(event.target.value)}
                  placeholder="Contoh: Penjualan langsung di gerai (5 box kue kering) &amp; transfer pelunasan pelanggan"
                  rows={2}
                  value={keterangan}
                />
                <div className="flex justify-end pt-1">
                  <span className="text-[11px] text-text-secondary" data-counter-keterangan>
                    {keterangan.length} karakter
                  </span>
                </div>
              </div>
            </div>

            <p className="font-label-md text-label-md text-on-surface font-semibold">
              Masuk ke Rekening Tujuan
            </p>
            <div className="grid grid-cols-2 gap-2">
              {SUMBER_PEMASUKAN.map((opsi) => {
                const aktif = sumber === opsi.kode;
                const saldoAkunTerpilih = saldoAkun.find((row) => row.akun_kode === opsi.akun);
                return (
                  <button
                    aria-pressed={aktif}
                    className={
                      aktif
                        ? "flex min-h-14 flex-col items-start justify-center rounded-card border border-primary bg-primary/5 px-3 text-left"
                        : "flex min-h-14 flex-col items-start justify-center rounded-card border border-border px-3 text-left hover:bg-surface-container"
                    }
                    data-sumber-masuk={opsi.kode}
                    key={opsi.kode}
                    onClick={() => setSumber(opsi.kode)}
                    type="button"
                  >
                    <span className="text-sm font-bold text-on-surface">{opsi.label}</span>
                    {/* 0027 — "Saldo: Rp…" ala desain (v_saldo_akun; N3). */}
                    <span
                      className="text-[11px] text-text-secondary"
                      data-saldo={sembunyiSaldo ? undefined : opsi.akun}
                    >
                      {sembunyiSaldo
                        ? "Rp ••••"
                        : `Saldo: ${formatSaldoTeks(saldoAkunTerpilih?.saldo ?? 0n)}`}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="rounded-card border border-border p-3">
              <p className="font-label-md text-label-md text-on-surface font-semibold">
                Tanggal &amp; Waktu Transaksi
              </p>
              {ubahTanggal ? (
                <input
                  aria-label="Tanggal"
                  className={`${inputPengeluaran} mt-2`}
                  onChange={(event) => setTanggal(event.target.value)}
                  type="date"
                  value={tanggal}
                />
              ) : (
                <div className="mt-1 flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-on-surface">
                    {labelTanggalWib(tanggal)}
                  </span>
                  <button
                    className="min-h-9 px-1 text-xs font-semibold text-primary"
                    onClick={() => setUbahTanggal(true)}
                    type="button"
                  >
                    Ubah
                  </button>
                </div>
              )}
            </div>

            {/* 0028 — seksi "Bukti Transfer / Catatan Kas" ala desain (badge
                "Opsional"; kosong = tombol penuh; terisi = preview-card pola
                keluar — ACC Q1; N1: nama file storage = UUID). */}
            <div className="space-y-2" data-bukti-masuk>
              <div className="flex items-center justify-between">
                <p className="font-label-md text-label-md text-on-surface font-semibold">
                  Bukti Transfer / Catatan Kas
                </p>
                <span className="text-[11px] text-text-secondary">Opsional</span>
              </div>
              {berkasBuktiMasuk ? (
                <div
                  className="relative flex items-center gap-2 rounded-xl bg-surface-container-low p-2 shadow-xs"
                  data-bukti-preview
                >
                  <span className="h-16 w-14 shrink-0 overflow-hidden rounded-lg bg-surface">
                    <img
                      alt=""
                      className="h-full w-full object-cover"
                      src={URL.createObjectURL(berkasBuktiMasuk)}
                    />
                  </span>
                  <div className="flex min-w-0 flex-col pr-5">
                    <span className="truncate text-[11px] font-bold text-on-surface">
                      {berkasBuktiMasuk.name}
                    </span>
                    {/* preview pending — badge "Terlampir" hanya di chip
                        riwayat setelah tersimpan (juhur; deviasi mikro §8). */}
                    <span className="mt-0.5 text-[10px] text-text-secondary">
                      {Math.max(1, Math.round(berkasBuktiMasuk.size / 1024))} KB
                    </span>
                  </div>
                  <button
                    aria-label="Hapus Bukti"
                    className="absolute right-2 top-2 flex h-5 w-5 items-center justify-center rounded-full bg-status-danger/10 text-status-danger active:scale-90"
                    data-bukti-batal
                    onClick={() => {
                      setBerkasBuktiMasuk(null);
                      setGalatBuktiMasuk(null);
                    }}
                    type="button"
                  >
                    <X aria-hidden="true" className="h-3 w-3" />
                  </button>
                </div>
              ) : (
                <button
                  className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-surface-container-low transition-colors hover:bg-surface-container"
                  data-bukti-tombol-masuk
                  onClick={() => inputBuktiMasukRef.current?.click()}
                  type="button"
                >
                  <Camera aria-hidden="true" className="h-5 w-5 text-primary" />
                  <span className="text-xs font-semibold text-primary">
                    Lampirkan Foto Bukti Transfer
                  </span>
                </button>
              )}
              <input
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                data-bukti-input-masuk
                onChange={(event) => {
                  const berkas = event.target.files?.[0] ?? null;
                  setGalatBuktiMasuk(berkas ? validasiBerkasBukti(berkas) : null);
                  setBerkasBuktiMasuk(berkas);
                  event.target.value = "";
                }}
                ref={inputBuktiMasukRef}
                type="file"
              />
              {galatBuktiMasuk ? (
                <p className="text-xs font-medium text-status-danger" data-bukti-galat>
                  {galatBuktiMasuk}
                </p>
              ) : null}
            </div>

            {/* 0027 — baris "Dampak Saldo Otomatis" ala desain (N2: tampil
                HANYA bila nominal > 0; N3: ikut disembunyikan oleh mata). */}
            {jumlahDampakMasuk > 0n ? (
              <div
                className="flex items-start gap-2.5 rounded-card bg-secondary-container/50 p-3"
                data-dampak
              >
                <TrendingUp aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
                <div className="flex flex-col">
                  <span className="font-label-md text-label-md font-bold text-primary">
                    Dampak Saldo Otomatis
                  </span>
                  <p className="mt-0.5 font-body-sm text-body-sm leading-snug text-on-surface-variant">
                    Pemasukan ini akan langsung menambah{" "}
                    <strong className="font-semibold text-on-surface">
                      {namaAkunUntuk(akunSumberMasuk)}
                    </strong>{" "}
                    menjadi{" "}
                    <strong className="font-semibold text-status-success">
                      {sembunyiSaldo
                        ? "Rp ••••"
                        : formatSaldoTeks(dampakSaldo(saldoUntuk(akunSumberMasuk), jumlahDampakMasuk, "masuk"))}
                    </strong>{" "}
                    dan memperbarui arus kas hari ini.
                  </p>
                </div>
              </div>
            ) : null}

            {galat ? (
              <p
                className="rounded-control bg-status-danger/10 px-3 py-2 text-sm font-medium text-status-danger"
                role="alert"
              >
                {galat}
              </p>
            ) : null}

            <div className="mt-1 flex gap-2">
              <button
                className="min-h-11 flex-1 rounded-control border border-border px-3 text-sm font-semibold text-on-surface hover:bg-surface-container"
                onClick={onTutup}
                type="button"
              >
                Batal &amp; Kembali
              </button>
              <button
                className="min-h-[50px] flex-[2] rounded-xl bg-primary-container px-space-md text-on-primary font-label-lg text-label-lg font-bold shadow-[0_4px_12px_-2px_rgba(15,118,110,0.4)] hover:bg-primary"
                disabled={simpan.isPending}
                type="submit"
              >
                {simpan.isPending ? "Menyimpan..." : "Simpan Pemasukan"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

// 0028 — lightbox bukti: signed URL TTL 10 mnt (N3; staleTime 9 mnt =
// re-fetch sebelum kedaluwarsa — pola use-qris) + N2 hapus (delete object +
// delete baris; owner-only via RLS). Bukti privat seller — TIDAK tampil di
// halaman publik manapun (ACC GATE PREP Q3c).
function LightboxBukti({ bukti, onTutup }: { bukti: BuktiRow; onTutup: () => void }) {
  const url = useUrlBukti(bukti.bukti_path);
  const hapus = useHapusBukti();

  useEffect(() => {
    const padaTombol = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onTutup();
      }
    };
    window.addEventListener("keydown", padaTombol);
    return () => window.removeEventListener("keydown", padaTombol);
  }, [onTutup]);

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 p-4"
      onClick={onTutup}
      role="presentation"
    >
      <div
        aria-label="Bukti terlampir"
        aria-modal="true"
        className="flex max-h-[92vh] w-full max-w-md flex-col gap-3 rounded-card border border-border bg-surface p-4 shadow-xl"
        data-bukti-lightbox
        onClick={(event) => event.stopPropagation()}
        role="dialog"
      >
        <div className="flex items-center justify-between">
          <p className="text-xs font-semibold text-on-surface">Bukti Transaksi</p>
          <button
            aria-label="Tutup Modal"
            className="flex min-h-9 min-w-9 items-center justify-center rounded-full text-text-secondary hover:bg-surface-container"
            onClick={onTutup}
            type="button"
          >
            <X aria-hidden="true" className="h-5 w-5" />
          </button>
        </div>
        <div className="flex min-h-48 items-center justify-center overflow-hidden rounded-xl bg-surface-container-low">
          {url.data ? (
            <img
              alt="Bukti transaksi"
              className="max-h-[60vh] w-full object-contain"
              src={url.data}
            />
          ) : (
            <p className="p-8 text-xs text-text-secondary">Memuat bukti...</p>
          )}
        </div>
        <div className="flex gap-2">
          <button
            className="min-h-11 flex-1 rounded-control border border-border px-3 text-sm font-semibold text-on-surface hover:bg-surface-container"
            onClick={onTutup}
            type="button"
          >
            Kembali
          </button>
          <button
            className="min-h-11 flex-1 rounded-control bg-status-danger px-3 text-sm font-semibold text-white disabled:opacity-60"
            data-bukti-hapus
            disabled={hapus.isPending}
            onClick={() => {
              hapus.mutate(bukti, { onSuccess: () => onTutup() });
            }}
            type="button"
          >
            {hapus.isPending ? "Menghapus..." : "Hapus Bukti"}
          </button>
        </div>
      </div>
    </div>
  );
}

// 0026 (ruling Q1.4): pemilih pesanan ber-piutang (1-1030 > 0) DI DALAM modal
// masuk — record_payment(PELUNASAN, sisa, MANUAL) komponen Catat Lunas G8c
// dipakai ulang (tanpa duplikasi RPC). COD tidak ditawarkan (penerimaan kas
// COD = alur order "Catat COD diterima" -> auto-SELESAI per 0013); DRAFT
// otomatis absen (piutang 0). UMP-only (piutang 0) tidak diberi CTA (N1 G8c).
function PemilihPesanan({
  galat,
  lunasiPending,
  onTutup,
  orders,
  pilih,
}: {
  galat: string | null;
  lunasiPending: boolean;
  onTutup: () => void;
  orders: PiutangUmpRow[];
  pilih: (row: PiutangUmpRow) => void;
}) {
  return (
    <div className="flex flex-col gap-3">
      <div className="rounded-card border border-border p-3">
        <p className="font-label-md text-label-md text-on-surface font-semibold">
          Pilih Pesanan (piutang &gt; 0)
        </p>
        {orders.length === 0 ? (
          <p className="mt-2 text-sm text-text-secondary">
            Tidak ada pesanan ber-piutang. Pelunasan pesanan yang sudah
            tercatat tidak perlu diulang.
          </p>
        ) : (
          <ul className="mt-2 flex flex-col gap-2">
            {orders.map((row) => (
              <li key={row.order_id}>
                <button
                  className="flex min-h-14 w-full flex-col items-start rounded-card border border-border px-3 py-2 text-left hover:bg-surface-container disabled:opacity-60"
                  data-pilih-order={row.order_id}
                  data-pilih-nomor={row.nomor}
                  disabled={lunasiPending}
                  onClick={() => pilih(row)}
                  type="button"
                >
                  <span className="text-sm font-bold text-on-surface">
                    {row.nomor} · {row.customer_nama ?? "Pelanggan"}
                  </span>
                  <span className="text-xs text-text-secondary">
                    Sisa{" "}
                    <span data-nilai-sisa={row.piutang.toString()}>
                      {formatRupiah(row.piutang)}
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {galat ? (
        <p
          className="rounded-control bg-status-danger/10 px-3 py-2 text-sm font-medium text-status-danger"
          role="alert"
        >
          {galat}
        </p>
      ) : null}

      <button
        className="min-h-11 rounded-control border border-border px-3 text-sm font-semibold text-on-surface hover:bg-surface-container"
        onClick={onTutup}
        type="button"
      >
        Batal &amp; Kembali
      </button>
    </div>
  );
}
