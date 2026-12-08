import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, Navigate } from "react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { MinusCircle, X } from "lucide-react";

import {
  CHIP_KATEGORI_PENGELUARAN,
  CHIP_QUICK,
  SUMBER_PENGELUARAN,
  formatRupiah,
  labelRiwayatKas,
  parseRupiah,
  pengeluaranFormSchema,
  tanggalPengeluaranIso,
} from "@gerailo/shared";

import { LaporanShell, TabelLaporan } from "@/components/laporan-shell";
import { rentangChipsWib, tanggalWib, type JenisRentangChips } from "@/lib/beranda";
import { usePrimaryBusiness } from "@/hooks/use-primary-business";
import { supabase } from "@/lib/supabase";
import {
  bulanBerjalan,
  useKasRentangWib,
  useRekapHarian,
  useRiwayatKas,
} from "@/hooks/use-reports";

export function ReportsDailyPage() {
  const { business, isPending: businessPending } = usePrimaryBusiness();
  const rekap = useRekapHarian(business?.id);
  const [bulan, setBulan] = useState(bulanBerjalan());
  const [periode, setPeriode] = useState<JenisRentangChips>("BULAN_INI");
  const [tanggalPilih, setTanggalPilih] = useState<string>(tanggalWib(new Date()));
  const rentang = rentangChipsWib(periode, new Date(), tanggalPilih);
  const rentangIso = { mulai: rentang.mulai.toISOString(), selesai: rentang.selesai.toISOString() };
  const kas = useKasRentangWib(business?.id, rentangIso);
  const riwayat = useRiwayatKas(business?.id, rentangIso);
  const [modalBuka, setModalBuka] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [filterRiwayat, setFilterRiwayat] = useState<"SEMUA" | "MASUK" | "KELUAR">(
    "SEMUA",
  );

  if (businessPending) {
    return <p className="p-6 text-sm text-muted">Memuat usaha...</p>;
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

      <button
        className="mb-3 flex min-h-12 w-full items-center justify-center gap-2 rounded-card border border-danger/40 bg-surface px-4 text-sm font-bold text-danger hover:bg-danger/10"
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

      {status ? (
        <p
          className="mb-3 rounded-control bg-success/10 px-3 py-2 text-sm font-medium text-success"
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
                : "rounded-full border border-border px-3 py-1.5 text-xs font-semibold text-muted hover:bg-background"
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

      <div className="mb-3 grid grid-cols-2 gap-2">
        <div
          className="rounded-card border border-border bg-surface p-3"
          data-kartu="inflow"
        >
          <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">
            Uang Masuk
          </p>
          <p
            className="mt-1 text-lg font-bold text-success"
            data-nilai={totalMasuk.toString()}
          >
            {formatRupiah(totalMasuk)}
          </p>
          <p className="text-[11px] text-muted">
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
          <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">
            Uang Keluar
          </p>
          <p
            className="mt-1 text-lg font-bold text-danger"
            data-nilai={totalKeluar.toString()}
          >
            {formatRupiah(totalKeluar)}
          </p>
          <p className="text-[11px] text-muted">
            <span data-nilai-count={(kas.data?.nKeluar ?? 0).toString()}>
              {kas.data?.nKeluar ?? 0}
            </span>{" "}
            transaksi keluar
          </p>
        </div>
      </div>

      <section className="mb-3 rounded-card border border-border bg-surface p-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-ink">Riwayat Kas Terbaru</h2>
          <Link className="text-xs font-semibold text-primary" to="/reports/cashflow">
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
                  : "rounded-full border border-border px-3 py-1 text-[11px] font-semibold text-muted hover:bg-background"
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
          <p className="mt-2 text-xs text-muted">Memuat riwayat kas...</p>
        ) : riwayatTampil.length === 0 ? (
          <p className="mt-2 text-xs text-muted">
            Belum ada transaksi kas pada periode ini.
          </p>
        ) : (
          <ul className="mt-2 divide-y divide-border/60">
            {riwayatTampil.map((row) => (
              <li
                className="flex items-center justify-between gap-3 py-2"
                data-riwayat-item
                key={row.id}
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-ink" data-label>
                    {labelRiwayatKas({
                      arah: row.arah,
                      akunNama: row.akunNama,
                      kejadian: row.kejadian,
                      orderNomor: row.orderNomor,
                      reversiDariId: row.reversiDariId,
                    })}
                  </p>
                  <p className="text-[11px] text-muted">
                    {row.akunNama} · {waktuRiwayatKas(row.tanggal)}
                  </p>
                </div>
                <span
                  className={
                    row.arah === "masuk"
                      ? "shrink-0 text-sm font-bold text-success"
                      : "shrink-0 text-sm font-bold text-danger"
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

      {modalBuka ? (
        <ModalCatatKeluar
          businessId={business.id}
          onSukses={(teks) => {
            setStatus(teks);
            setModalBuka(false);
          }}
          onTutup={() => setModalBuka(false)}
        />
      ) : null}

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

/** Waktu baris riwayat kas (WIB) — pola Intl beranda, tanpa dependensi baru. */
function waktuRiwayatKas(waktu: string): string {
  const tanggal = tanggalWib(waktu);
  const jam = new Intl.DateTimeFormat("id-ID", {
    hour: "2-digit",
    hour12: false,
    minute: "2-digit",
    timeZone: "Asia/Jakarta",
  }).format(new Date(waktu));
  return `${tanggal} · ${jam} WIB`;
}

// G8b — modal bottom-sheet ala Stitch (menggantikan panel collapsible G8).
// RPC/angka jurnal TIDAK berubah (0024): hanya presentasi. DROPPED (ACC 8 Des):
// catatan/textarea, bukti struk, "Saldo: Rp…", hero Total Saldo, CTA "Catat
// Masuk", kalimat dampak saldo — guard absensi di smoke (6 pola).
function ModalCatatKeluar({
  businessId,
  onTutup,
  onSukses,
}: {
  businessId: string;
  onTutup: () => void;
  onSukses: (teks: string) => void;
}) {
  const qc = useQueryClient();
  const [nominal, setNominal] = useState("");
  const [chipAktif, setChipAktif] = useState<
    (typeof CHIP_KATEGORI_PENGELUARAN)[number]["chip"]
  >("Bahan Baku");
  const [sumber, setSumber] = useState<string>(SUMBER_PENGELUARAN[0].kode);
  const [tanggal, setTanggal] = useState<string>(tanggalWib(new Date()));
  const [ubahTanggal, setUbahTanggal] = useState(false);
  const [galat, setGalat] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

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
      void qc.invalidateQueries({ queryKey: ["rekap-harian", businessId] });
      void qc.invalidateQueries({ queryKey: ["arus-kas", businessId] });
      void qc.invalidateQueries({ queryKey: ["pnl-bulan", businessId] });
      void qc.invalidateQueries({ queryKey: ["pendapatan-hari-ini", businessId] });
      onSukses("Pengeluaran tersimpan — laporan di bawah ikut diperbarui.");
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
            <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-danger">
              <span aria-hidden="true" className="h-2 w-2 rounded-full bg-danger" />
              Uang Keluar
            </p>
            <h2 className="text-lg font-bold text-ink">Catat Uang Keluar</h2>
            <p className="text-xs text-muted">
              Pengeluaran belanja operasional &amp; bahan baku
            </p>
          </div>
          <button
            aria-label="Tutup"
            className="flex min-h-11 min-w-11 items-center justify-center rounded-full text-muted hover:bg-background"
            onClick={onTutup}
            type="button"
          >
            <X aria-hidden="true" className="h-5 w-5" />
          </button>
        </div>

        <form className="flex flex-col gap-3" onSubmit={(event) => kirim(event)}>
          <div className="rounded-card border border-danger/30 bg-danger/5 p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-muted">
                Nominal Pengeluaran
              </span>
              <span className="rounded-full bg-danger/10 px-2 py-0.5 text-[10px] font-bold text-danger">
                Uang Keluar (-)
              </span>
            </div>
            <div className="mt-2 flex items-baseline gap-1">
              <span className="text-lg font-semibold text-muted">Rp</span>
              <input
                aria-label="Nominal Pengeluaran"
                className="min-w-0 flex-1 bg-transparent text-3xl font-bold text-ink outline-none placeholder:text-muted/50"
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

          <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">
            Kategori Pengeluaran
          </p>
          <div className="flex flex-wrap gap-2">
            {CHIP_KATEGORI_PENGELUARAN.map((chip) => {
              const aktif = chip.chip === chipAktif;
              return (
                <button
                  aria-pressed={aktif}
                  className={
                    aktif
                      ? "flex min-h-9 items-center gap-1 rounded-full border border-primary bg-primary px-3 text-xs font-semibold text-white"
                      : "flex min-h-9 items-center gap-1 rounded-full border border-border px-3 text-xs font-semibold text-ink hover:bg-background"
                  }
                  data-chip-kategori={chip.akun}
                  key={chip.chip}
                  onClick={() => setChipAktif(chip.chip)}
                  type="button"
                >
                  <span aria-hidden="true">{chip.emoji}</span>
                  {chip.chip}
                </button>
              );
            })}
          </div>

          <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">
            Sumber Dana
          </p>
          <div className="grid grid-cols-2 gap-2">
            {SUMBER_PENGELUARAN.map((opsi) => {
              const aktif = sumber === opsi.kode;
              return (
                <button
                  aria-pressed={aktif}
                  className={
                    aktif
                      ? "flex min-h-14 flex-col items-start justify-center rounded-card border border-primary bg-primary/5 px-3 text-left"
                      : "flex min-h-14 flex-col items-start justify-center rounded-card border border-border px-3 text-left hover:bg-background"
                  }
                  data-sumber={opsi.kode}
                  key={opsi.kode}
                  onClick={() => setSumber(opsi.kode)}
                  type="button"
                >
                  <span className="text-sm font-bold text-ink">{opsi.label}</span>
                </button>
              );
            })}
          </div>

          <div className="rounded-card border border-border p-3">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">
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
                <span className="text-sm font-semibold text-ink">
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

          {galat ? (
            <p
              className="rounded-control bg-danger/10 px-3 py-2 text-sm font-medium text-danger"
              role="alert"
            >
              {galat}
            </p>
          ) : null}

          <div className="mt-1 flex gap-2">
            <button
              className="min-h-11 flex-1 rounded-control border border-border px-3 text-sm font-semibold text-ink hover:bg-background"
              onClick={onTutup}
              type="button"
            >
              Batal &amp; Kembali
            </button>
            <button
              className="min-h-11 flex-[2] rounded-control bg-primary px-3 text-sm font-semibold text-white disabled:opacity-60"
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
