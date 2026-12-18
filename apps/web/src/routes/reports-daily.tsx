import { useEffect, useRef, useState, type FormEvent } from "react";
import { Navigate } from "react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Camera, PiggyBank, TrendingUp, X } from "lucide-react";

import {
  CHIP_KATEGORI_PENGELUARAN,
  CHIP_QUICK,
  SUMBER_PENGELUARAN,
  formatRupiah,
  moneyMultiply,
  parseRupiah,
  pengeluaranFormSchema,
  tanggalPengeluaranIso,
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

import { LaporanShell } from "@/components/laporan-shell";
import {
  useBuktiByEntries,
  useHapusBukti,
  useLampirBukti,
  useUrlBukti,
  validasiBerkasBukti,
} from "@/hooks/use-bukti";
import type { BuktiRow } from "@/hooks/use-bukti";
import { rentangChipsWib, tanggalWib, type JenisRentangChips } from "@/lib/beranda";
import { unduhCsv } from "@/lib/unduh-csv";
import { pesanAksi } from "@/lib/form-error";
import { usePrimaryBusiness } from "@/hooks/use-primary-business";
import { supabase } from "@/lib/supabase";
import { urlGambarPublik } from "@/lib/katalog-media";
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
import { TabArusKas } from "@/routes/tab-arus-kas";
import { TabLabaRugi } from "@/routes/tab-laba-rugi";
import { TabPiutangUmp } from "@/routes/tab-piutang-ump";
import { TabRekapHarian } from "@/routes/tab-rekap-harian";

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
  /** 0029: tab aktif (default Arus Kas; tanpa persisten — putusan founder a). */
  const [tab, setTab] = useState<
    "arus-kas" | "laba-rugi" | "piutang-ump" | "rekap-harian"
  >("arus-kas");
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

  // G8h A1: info produk ringkas per order piutang (read-only, scope business_id).
  const produkPiutang = useQuery({
    queryKey: ["piutang-produk", business?.id, piutangItems.map((r) => r.order_id).join(",")],
    enabled: Boolean(business?.id) && piutangItems.length > 0,
    queryFn: async (): Promise<Record<string, { nama: string; foto: string | null; total: bigint }>> => {
      const ids = piutangItems.map((r) => r.order_id);
      const { data, error } = await supabase
        .from("order_items")
        .select("order_id,product_id,qty,harga_satuan,products(nama,foto_paths),orders!inner(business_id)")
        .in("order_id", ids)
        .eq("orders.business_id", business?.id as string);
      if (error) throw error;
      const map: Record<string, { nama: string; foto: string | null; total: bigint; n: number }> = {};
      for (const row of (data ?? []) as unknown as { order_id: string; product_id: string | null; qty: number; harga_satuan: string | number; products: { nama: string | null; foto_paths: string[] | null } | null }[]) {
        const prev = map[row.order_id];
        const nama = (row.products?.nama ?? "").trim() || "Produk";
        const fotoPath = (row.products?.foto_paths?.[0] as string | undefined) ?? null;
        const foto = fotoPath ? urlGambarPublik(fotoPath) : null;
        const sub = moneyMultiply(row.harga_satuan ?? "0", row.qty);
        if (!prev) map[row.order_id] = { nama, foto, total: sub, n: 1 };
        else { prev.total += sub; prev.n += 1; if (prev.n === 2) prev.nama = prev.nama + " +" + String(prev.n - 1) + " lainnya"; if (prev.n > 2) prev.nama = prev.nama.replace(/ \+\d+ lainnya$/, " +" + String(prev.n - 1) + " lainnya"); if (!prev.foto && foto) prev.foto = foto; }
      }
      const out: Record<string, { nama: string; foto: string | null; total: bigint }> = {};
      for (const [k,v] of Object.entries(map)) out[k] = { nama: v.nama, foto: v.foto, total: v.total };
      return out;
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
  const riwayatTampil = (riwayat.data ?? []).filter((row) => {
    if (filterRiwayat === "SEMUA") {
      return true;
    }
    return row.arah === (filterRiwayat === "MASUK" ? "masuk" : "keluar");
  });
  const bulanWib = bulanBerjalan();
  const pnlBulan = (pnl.data ?? []).find((row) => row.bulan.startsWith(bulanWib));
  const labaBersih = (pnlBulan?.laba_kotor ?? 0n) - (pnlBulan?.beban ?? 0n);
  const totalPiutang = piutangItems.reduce((total, row) => total + row.piutang, 0n);
  const totalUmp = piutangItems.reduce((total, row) => total + row.uang_muka, 0n);
  const belumLunas = piutangItems.filter((row) => row.piutang > 0n).length;
  const labelBulanPnl = new Intl.DateTimeFormat("id-ID", {
    month: "long",
    year: "numeric",
  }).format(new Date());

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
      {status ? (
        <p
          className="mb-3 rounded-control bg-status-success/10 px-3 py-2 text-sm font-medium text-status-success"
          role="status"
        >
          {status}
        </p>
      ) : null}

      {/* 0029 — bar tab 4 tab state (grid-cols-4 ala desain eksak code.html;
          default Arus Kas; state TIDAK persisten; tanpa rute baru — putusan
          founder a). Semua panel MOUNTED (hidden) — data-kartu='pnl'/'piutang'
          tetap terjangkau selector smoke lama. */}
      <div
        aria-label="Tab keuangan"
        className="mb-3 grid grid-cols-4 gap-1 rounded-xl bg-surface-container-low p-1"
        data-bar-tab
        role="tablist"
      >
        {(
          [
            ["arus-kas", "Arus Kas"],
            ["laba-rugi", "Laba Rugi"],
            ["piutang-ump", "Piutang & UMP"],
            ["rekap-harian", "Rekap Harian"],
          ] as const
        ).map(([kunci, label]) => (
          <button
            aria-selected={tab === kunci}
            className={
              tab === kunci
                ? "rounded-lg bg-surface py-2 px-1 font-label-sm text-label-sm font-semibold text-primary shadow-sm text-center"
                : "rounded-lg py-2 px-1 font-label-sm text-label-sm text-text-secondary hover:text-on-surface text-center transition-colors"
            }
            data-tab-chip={kunci}
            key={kunci}
            onClick={() => setTab(kunci)}
            role="tab"
            type="button"
          >
            {label}
          </button>
        ))}
      </div>

      <div data-tab-panel="arus-kas" hidden={tab !== "arus-kas"}>
        <TabArusKas
          barisSaldo={barisSaldo}
          buktiRiwayat={buktiRiwayat.data}
          filterRiwayat={filterRiwayat}
          kas={kas.data}
          padaBuktiTerbuka={setBuktiTerbuka}
          padaCatatKeluar={() => {
            setStatus(null);
            setModalBuka(true);
          }}
          padaCatatMasuk={() => {
            setStatus(null);
            setModalMasukBuka(true);
          }}
          padaFilterRiwayat={setFilterRiwayat}
          padaPeriode={setPeriode}
          padaTanggalPilih={setTanggalPilih}
          padaToggleSaldo={() => setSembunyiSaldo((nilai) => !nilai)}
          periode={periode}
          riwayatPending={riwayat.isPending}
          riwayatTampil={riwayatTampil}
          saldoPending={saldoAkun.isPending}
          sembunyiSaldo={sembunyiSaldo}
          tanggalPilih={tanggalPilih}
          totalSaldoOperasional={totalSaldoOperasional}
        />
      </div>

      <div data-tab-panel="laba-rugi" hidden={tab !== "laba-rugi"}>
        <TabLabaRugi
          labaBersih={labaBersih}
          labelBulanPnl={labelBulanPnl}
          pnlBulan={
            pnlBulan
              ? {
                  beban: pnlBulan.beban,
                  hpp: pnlBulan.hpp,
                  laba_kotor: pnlBulan.laba_kotor,
                  pendapatan: pnlBulan.pendapatan,
                }
              : undefined
          }
        />
      </div>

      <div data-tab-panel="piutang-ump" hidden={tab !== "piutang-ump"}>
        <TabPiutangUmp
          belumLunas={belumLunas}
          dueDateOrders={dueDateOrders}
          galatBayar={galatBayar}
          konfirmasi={konfirmasi}
          lunasi={lunasi}
          piutangItems={piutangItems}
          produkByOrder={produkPiutang.data}
          setGalatBayar={setGalatBayar}
          setKonfirmasi={setKonfirmasi}
          totalPiutang={totalPiutang}
          totalUmp={totalUmp}
        />
      </div>

      <div data-tab-panel="rekap-harian" hidden={tab !== "rekap-harian"}>
        <TabRekapHarian
          barisRekapBulan={baris}
          businessId={business.id}
          bulan={bulan}
          footerGalat={footerGalat}
          padaBulan={setBulan}
          padaRekapTerbuka={setRekapTerbuka}
          padaUnduhRekap={() => void unduhRekap()}
          rekap={rekap}
          rekapTerbuka={rekapTerbuka}
        />
      </div>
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
    </LaporanShell>
  );
}

const inputPengeluaran =
  "min-h-11 w-full rounded-control border border-border bg-surface px-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary-container";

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
