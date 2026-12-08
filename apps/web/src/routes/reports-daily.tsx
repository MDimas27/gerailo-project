import { useState, type FormEvent } from "react";
import { Link, Navigate } from "react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import {
  KATEGORI_PENGELUARAN,
  SUMBER_PENGELUARAN,
  formatRupiah,
  parseRupiah,
  pengeluaranFormSchema,
  tanggalPengeluaranIso,
} from "@gerailo/shared";

import { LaporanShell, TabelLaporan } from "@/components/laporan-shell";
import { usePrimaryBusiness } from "@/hooks/use-primary-business";
import { supabase } from "@/lib/supabase";
import {
  bulanBerjalan,
  useRekapHarian,
} from "@/hooks/use-reports";

export function ReportsDailyPage() {
  const { business, isPending: businessPending } = usePrimaryBusiness();
  const rekap = useRekapHarian(business?.id);
  const [bulan, setBulan] = useState(bulanBerjalan());

  if (businessPending) {
    return <p className="p-6 text-sm text-muted">Memuat usaha...</p>;
  }

  if (!business) {
    return <Navigate to="/onboarding" replace />;
  }

  const baris = (rekap.data ?? []).filter((row) =>
    row.tanggal.startsWith(`${bulan}-`),
  );

  return (
    <LaporanShell
      bulan={bulan}
      deskripsi="Penjualan, HPP, kas masuk, piutang, dan UMP per hari."
      jenisExport="rekap-harian"
      judul="Rekap harian"
      padaBulanChange={setBulan}
    >
      <nav className="mb-3 flex flex-wrap items-center gap-1.5 text-xs font-semibold">
        <Link
          className="rounded-full border border-border px-3 py-1.5 text-muted hover:bg-background"
          to="/reports/cashflow"
        >
          Arus Kas
        </Link>
        <Link
          className="rounded-full border border-border px-3 py-1.5 text-muted hover:bg-background"
          to="/reports/pnl"
        >
          Laba Rugi
        </Link>
        <Link
          className="rounded-full border border-border px-3 py-1.5 text-muted hover:bg-background"
          to="/reports/receivables"
        >
          Piutang &amp; UMP
        </Link>
        <span className="rounded-full bg-primary px-3 py-1.5 text-white">
          Rekap Harian
        </span>
      </nav>
      <PanelCatatPengeluaran businessId={business.id} />
      {rekap.isPending ? (
        <p className="text-sm text-muted">Memuat laporan...</p>
      ) : rekap.error ? (
        <p className="text-sm font-medium text-danger" role="alert">
          Gagal memuat rekap harian.
        </p>
      ) : baris.length === 0 ? (
        <p className="text-sm text-muted">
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
    </LaporanShell>
  );
}

const inputPengeluaran =
  "min-h-11 rounded-control border border-border bg-surface px-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary-soft";

function hariIniWib(): string {
  return new Date(Date.now() + 7 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

// G8 (migrasi 0024): catat pengeluaran -> jurnal T9 via RPC `catat_pengeluaran`.
// Panel collapsible (K3 — bukan layar penuh); tanpa catatan/saldo/bukti foto
// (kolom/bucket baru = backlog). Koreksi salah catat = `reversi_pengeluaran`.
function PanelCatatPengeluaran({ businessId }: { businessId: string }) {
  const qc = useQueryClient();
  const [buka, setBuka] = useState(false);
  const [nominal, setNominal] = useState("");
  const [kategori, setKategori] = useState<string>(KATEGORI_PENGELUARAN[3].kode);
  const [sumber, setSumber] = useState<string>(SUMBER_PENGELUARAN[0].kode);
  const [tanggal, setTanggal] = useState<string>(hariIniWib());
  const [galat, setGalat] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const simpan = useMutation({
    mutationFn: async (input: {
      beban_kode: string;
      sumber: string;
      jumlah: bigint;
      tanggal: string;
    }) => {
      const { data, error } = await supabase.rpc("catat_pengeluaran", {
        p_beban_kode: input.beban_kode,
        // supabase-js: BIGINT dikirim sebagai number/string — pola cast #76.
        p_jumlah: input.jumlah as unknown as number,
        p_sumber: input.sumber,
        p_tanggal: tanggalPengeluaranIso(input.tanggal),
      });

      if (error) {
        throw error;
      }

      return data as string;
    },
    onSuccess: () => {
      setInfo("Pengeluaran tersimpan — laporan di bawah ikut diperbarui.");
      setGalat(null);
      setNominal("");
      void qc.invalidateQueries({ queryKey: ["rekap-harian", businessId] });
      void qc.invalidateQueries({ queryKey: ["arus-kas", businessId] });
      void qc.invalidateQueries({ queryKey: ["pnl-bulan", businessId] });
      void qc.invalidateQueries({ queryKey: ["pendapatan-hari-ini", businessId] });
    },
    onError: (error) => {
      setInfo(null);
      setGalat(
        error instanceof Error ? error.message : "Gagal menyimpan pengeluaran.",
      );
    },
  });

  const kirim = (event: FormEvent) => {
    event.preventDefault();
    setGalat(null);
    setInfo(null);

    let jumlah: bigint;
    try {
      jumlah = parseRupiah(nominal);
    } catch {
      setGalat("Nominal tidak valid — isi angka rupiah (mis. 25000).");
      return;
    }

    const hasil = pengeluaranFormSchema.safeParse({
      beban_kode: kategori,
      sumber,
      jumlah,
      tanggal,
    });

    if (!hasil.success) {
      setGalat(hasil.error.issues[0]?.message ?? "Periksa isian pengeluaran.");
      return;
    }

    simpan.mutate(hasil.data);
  };

  const cepat = [50000n, 100000n, 250000n, 500000n];

  return (
    <section className="mb-3 rounded-card border border-border bg-surface p-4">
      <button
        className="flex w-full items-center justify-between gap-2 text-left"
        onClick={() => setBuka((nilai) => !nilai)}
        type="button"
      >
        <span className="text-sm font-semibold text-ink">Catat Uang Keluar</span>
        <span className="text-xs font-semibold text-primary">
          {buka ? "Tutup" : "Buka"}
        </span>
      </button>

      {buka ? (
        <form className="mt-3 flex flex-col gap-3" onSubmit={(event) => kirim(event)}>
          <label className="flex flex-col gap-1 text-sm font-medium text-ink">
            Nominal Pengeluaran
            <input
              className={inputPengeluaran}
              inputMode="numeric"
              onChange={(event) => setNominal(event.target.value)}
              placeholder="25000"
              value={nominal}
            />
          </label>

          <div className="flex flex-wrap gap-2">
            {cepat.map((nilai) => (
              <button
                className="rounded-full border border-border px-3 py-1 text-xs font-semibold text-primary hover:bg-secondary-container"
                key={nilai.toString()}
                onClick={() => setNominal(nilai.toString())}
                type="button"
              >
                +{formatRupiah(nilai)}
              </button>
            ))}
          </div>

          <label className="flex flex-col gap-1 text-sm font-medium text-ink">
            Kategori
            <select
              className={inputPengeluaran}
              onChange={(event) => setKategori(event.target.value)}
              value={kategori}
            >
              {KATEGORI_PENGELUARAN.map((k) => (
                <option key={k.kode} value={k.kode}>
                  {k.label}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1 text-sm font-medium text-ink">
            Sumber Dana
            <select
              className={inputPengeluaran}
              onChange={(event) => setSumber(event.target.value)}
              value={sumber}
            >
              {SUMBER_PENGELUARAN.map((s) => (
                <option key={s.kode} value={s.kode}>
                  {s.label}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1 text-sm font-medium text-ink">
            Tanggal
            <input
              className={inputPengeluaran}
              onChange={(event) => setTanggal(event.target.value)}
              type="date"
              value={tanggal}
            />
          </label>

          {galat ? (
            <p className="text-sm font-medium text-danger" role="alert">
              {galat}
            </p>
          ) : null}
          {info ? (
            <p className="text-sm font-medium text-success" role="status">
              {info}
            </p>
          ) : null}

          <button
            className="min-h-11 rounded-control bg-primary px-3 text-sm font-semibold text-white disabled:opacity-60"
            disabled={simpan.isPending}
            type="submit"
          >
            {simpan.isPending ? "Menyimpan..." : "Simpan Pengeluaran"}
          </button>
        </form>
      ) : null}
    </section>
  );
}
