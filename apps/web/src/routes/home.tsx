import { Link, Navigate } from "react-router";
import { ArrowRight, Boxes, PackagePlus, Sparkles } from "lucide-react";

import { formatRupiah, pilihBarisBulan } from "@gerailo/shared";

import {
  bulanBerjalan,
  usePendapatanHariIni,
  usePersediaan,
  usePiutangUmp,
  usePnlBulan,
} from "@/hooks/use-reports";
import { useBusinesses } from "@/hooks/use-businesses";
import { useOrders } from "@/hooks/use-orders";
import { dashboardLaporan } from "@gerailo/shared";
import { aktivitasTerkini, bucketBeranda, type JenisTugas } from "@/lib/beranda";

import { HeaderToko } from "@/components/header-toko";

const jenisLabel: Record<string, string> = {
  makanan: "Makanan / minuman",
  fashion: "Fashion",
  kerajinan: "Kerajinan",
  lainnya: "Lainnya",
};

const metodeLabel: Record<string, string> = {
  TRANSFER: "Transfer bank",
  COD: "COD",
  QRIS: "QRIS",
  LAINNYA: "Lainnya",
};

const labelTugas: Record<JenisTugas, string> = {
  konfirmasi: "Perlu konfirmasi",
  bukti: "Bukti bayar perlu dikonfirmasi",
  pelunasan: "Tunggu pelunasan",
  "siap-kirim": "Lunas — tandai siap kirim",
};

function jamWib(waktu: string): string {
  const hasil = new Intl.DateTimeFormat("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Jakarta",
  }).format(new Date(waktu));
  return hasil.replace(".", ":");
}

export function HomePage() {
  const businesses = useBusinesses();
  const business = businesses.data?.[0];
  const bulan = bulanBerjalan();

  const pnl = usePnlBulan(business?.id);
  const piutang = usePiutangUmp(business?.id);
  const persediaan = usePersediaan(business?.id);
  const orders = useOrders(business?.id);
  const pendapatanHariIni = usePendapatanHariIni(business?.id);

  const pnlRow = pilihBarisBulan(pnl.data ?? [], bulan) ?? {
    bulan,
    pendapatan: 0n,
    hpp: 0n,
    laba_kotor: 0n,
    beban: 0n,
  };

  const angka = dashboardLaporan({
    pnl: pnlRow,
    piutangUmp: piutang.data ?? [],
    persediaan: {
      nilai: persediaan.data?.nilai ?? 0n,
      unitTanpaHarga: persediaan.data?.unitTanpaHarga ?? 0,
    },
  });

  if (businesses.isPending) {
    return <p className="p-6 text-sm text-muted">Memuat usaha...</p>;
  }

  if (businesses.error) {
    return (
      <p role="alert" className="p-6 text-sm font-medium text-danger">
        Gagal memuat data usaha. Coba muat ulang halaman.
      </p>
    );
  }

  if (!business) {
    return <Navigate to="/onboarding" replace />;
  }

  const daftarOrder = orders.data ?? [];
  const bucket = bucketBeranda(daftarOrder, new Date());
  const aktivitas = aktivitasTerkini(daftarOrder);
  const adaOrder = daftarOrder.length > 0;

  const kartu = [
    { label: "Penjualan bulan ini", nilai: angka.penjualanBulan, warna: "text-ink" },
    { label: "Laba kotor bulan ini", nilai: angka.labaKotorBulan, warna: "text-success" },
    { label: "Piutang + UMP", nilai: angka.piutangUmp, warna: "text-warning" },
    {
      label: "Nilai persediaan",
      nilai: angka.nilaiPersediaan,
      warna: "text-info",
      catatan:
        (persediaan.data?.unitTanpaHarga ?? 0) > 0
          ? `${persediaan.data?.unitTanpaHarga} produk HPP belum di-set`
          : undefined,
    },
  ];

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-6 px-5 py-10">
      <HeaderToko
        judul="Beranda"
        deskripsi={`${jenisLabel[business.jenis] ?? business.jenis} · ${
          metodeLabel[business.metode_bayar] ?? business.metode_bayar
        }`}
      />

      {/* 1. Hero sapaan */}
      <section className="flex flex-col gap-1.5">
        <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-secondary-container px-2.5 py-1 text-[11px] font-semibold text-on-secondary-container">
          <span className="size-1.5 rounded-full bg-success" aria-hidden />
          Buka · {jenisLabel[business.jenis] ?? business.jenis}
        </span>
        <h1 className="text-2xl font-semibold tracking-tight text-ink">
          Halo, {business.nama}! 👋
        </h1>
        <p className="text-sm text-muted">
          Siap proses pesanan hari ini? Semua angka di bawah dari jurnal usahamu.
        </p>
      </section>

      {/* 2. Pulse hari ini */}
      <section className="flex flex-col gap-2">
        <div className="rounded-card border border-border bg-surface-container-low/70 p-4">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs text-muted">Penjualan Hari Ini</p>
            <span className="rounded-full bg-surface px-2 py-0.5 text-[10px] font-semibold text-primary">
              dari jurnal · WIB
            </span>
          </div>
          <p className="mt-0.5 text-2xl font-semibold tabular-nums text-ink">
            {pendapatanHariIni.isPending ? "…" : formatRupiah(pendapatanHariIni.data ?? 0n)}
          </p>
          <p className="mt-0.5 text-[11px] text-muted">
            dari jurnal pendapatan (hari ini WIB)
          </p>
        </div>
        <div className="grid grid-cols-3 gap-2">
          <div className="rounded-control border border-border px-2.5 py-2">
            <p className="text-[11px] leading-tight text-muted">Pesanan Masuk</p>
            <p className="text-lg font-semibold tabular-nums text-ink">
              {bucket.pesananMasukHariIni}
            </p>
          </div>
          <div className="rounded-control border border-border px-2.5 py-2">
            <p className="text-[11px] leading-tight text-muted">Tunggu Bayar</p>
            <p className="text-sm font-semibold tabular-nums text-warning">
              {formatRupiah(bucket.tungguBayar)}
            </p>
          </div>
          <div className="rounded-control border border-border px-2.5 py-2">
            <p className="text-[11px] leading-tight text-muted">Perlu Kirim</p>
            <p className="text-lg font-semibold tabular-nums text-ink">{bucket.perluKirim}</p>
          </div>
        </div>
      </section>

      {/* 3. Aksi Cepat */}
      <section className="flex flex-col gap-2">
        <h2 className="text-base font-semibold text-ink">Aksi Cepat</h2>
        <Link
          className="flex min-h-16 items-center justify-between gap-3 rounded-card bg-primary px-4 py-3 text-white"
          to="/paste"
        >
          <span className="flex flex-col">
            <span className="flex items-center gap-1.5 text-sm font-semibold">
              <Sparkles className="size-4" aria-hidden /> Smart Paste
            </span>
            <span className="text-xs text-white/80">Tempel chat WhatsApp jadi pesanan</span>
          </span>
          <ArrowRight className="size-5 shrink-0" aria-hidden />
        </Link>
        <div className="grid grid-cols-2 gap-2">
          <Link
            className="flex min-h-12 items-center justify-center gap-1.5 rounded-control border border-border bg-surface px-3 text-sm font-semibold text-ink"
            to="/orders/new"
          >
            <PackagePlus className="size-4" aria-hidden /> Order Manual
          </Link>
          <Link
            className="flex min-h-12 items-center justify-center gap-1.5 rounded-control border border-border bg-surface px-3 text-sm font-semibold text-ink"
            to="/stock"
          >
            <Boxes className="size-4" aria-hidden /> Cek Stok
          </Link>
        </div>
      </section>

      {/* 4. Perlu Ditangani Segera */}
      <section className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <h2 className="text-base font-semibold text-ink">Perlu Ditangani Segera</h2>
            {bucket.totalPerluDitangani > 0 ? (
              <span className="rounded-full bg-danger px-1.5 py-0.5 text-[10px] font-bold text-white">
                {bucket.totalPerluDitangani}
              </span>
            ) : null}
          </div>
          {bucket.totalPerluDitangani > bucket.perluDitangani.length ? (
            <Link className="text-xs font-semibold text-primary" to="/orders">
              Lihat semua
            </Link>
          ) : null}
        </div>

        {bucket.perluDitangani.length === 0 ? (
          <p className="rounded-card border border-dashed border-border p-4 text-sm text-muted">
            Tidak ada yang perlu ditangani. Pesanan baru akan muncul di sini.
          </p>
        ) : (
          <div className="flex flex-col gap-2">
            {bucket.perluDitangani.map((tugas) => {
              const sisa = tugas.order.total - tugas.order.sudah_dibayar;
              return (
                <Link
                  className="flex flex-col gap-1 rounded-card border border-border bg-surface p-3"
                  key={tugas.order.id}
                  to={`/orders/${tugas.order.id}`}
                >
                  <span className="flex items-center justify-between gap-2">
                    <span className="truncate text-sm font-semibold text-ink">
                      {tugas.order.nama_pelanggan}
                    </span>
                    <span className="shrink-0 text-[11px] text-muted">{tugas.order.nomor}</span>
                  </span>
                  <span className="flex items-center justify-between gap-2 text-xs">
                    <span className="text-warning">{labelTugas[tugas.jenis]}</span>
                    <span className="shrink-0 font-medium text-ink">
                      {tugas.jenis === "pelunasan" && sisa > 0n
                        ? `Sisa ${formatRupiah(sisa)}`
                        : `Total ${formatRupiah(tugas.order.total)}`}
                    </span>
                  </span>
                </Link>
              );
            })}
          </div>
        )}
      </section>

      {/* 5. Aktivitas Terkini */}
      <section className="flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-ink">Aktivitas Terkini</h2>
          <span className="text-xs text-muted">Hari ini</span>
        </div>
        {aktivitas.length === 0 ? (
          <p className="rounded-card border border-dashed border-border p-4 text-sm text-muted">
            Belum ada aktivitas. Buat pesanan pertama lewat Smart Paste.
          </p>
        ) : (
          <div className="flex flex-col gap-2.5 rounded-card border border-border bg-surface p-3">
            {aktivitas.map((satu) => (
              <div className="flex items-start gap-2.5" key={satu.id}>
                <span
                  className={`mt-0.5 size-7 shrink-0 rounded-full ${
                    satu.jenis === "pembayaran" ? "bg-success/15" : "bg-primary/10"
                  }`}
                  aria-hidden
                />
                <div className="flex min-w-0 flex-1 flex-col">
                  <div className="flex items-center justify-between gap-1">
                    <span className="truncate text-xs font-semibold text-ink">{satu.judul}</span>
                    <span className="shrink-0 text-[11px] text-muted">{jamWib(satu.waktu)}</span>
                  </div>
                  <p className="truncate text-xs text-muted">{satu.keterangan}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 6. Ringkasan bulanan (kompres — fungsi tidak hilang) */}
      <section className="rounded-card border border-border bg-surface p-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-ink">Ringkasan {bulan}</h2>
          <Link className="text-xs font-semibold text-primary no-print" to="/reports/daily">
            Laporan →
          </Link>
        </div>
        <div className="mt-2 grid grid-cols-2 gap-1.5">
          {kartu.map((satu) => (
            <div className="rounded-control border border-border px-2.5 py-1.5" key={satu.label}>
              <p className="text-[11px] text-muted">{satu.label}</p>
              <p className={`text-sm font-semibold tabular-nums ${satu.warna}`}>
                {formatRupiah(satu.nilai)}
              </p>
              {satu.catatan ? (
                <p className="text-[10px] text-muted">{satu.catatan}</p>
              ) : null}
            </div>
          ))}
        </div>
        <div className="mt-2 grid grid-cols-2 gap-1.5 no-print">
          <Link
            className="inline-flex min-h-8 items-center justify-center rounded-control border border-border px-2 text-[11px] font-semibold text-ink"
            to="/reports/pnl"
          >
            Laba rugi
          </Link>
          <Link
            className="inline-flex min-h-8 items-center justify-center rounded-control border border-border px-2 text-[11px] font-semibold text-ink"
            to="/reports/cashflow"
          >
            Arus kas
          </Link>
          <Link
            className="inline-flex min-h-8 items-center justify-center rounded-control border border-border px-2 text-[11px] font-semibold text-ink"
            to="/reports/receivables"
          >
            Piutang & UMP
          </Link>
          <Link
            className="inline-flex min-h-8 items-center justify-center rounded-control border border-border px-2 text-[11px] font-semibold text-ink"
            to="/reports/daily"
          >
            Rekap harian
          </Link>
        </div>
      </section>

      {/* Onboarding hanya saat belum ada pesanan */}
      {!adaOrder ? (
        <section className="rounded-card border border-dashed border-border p-5">
          <h2 className="text-base font-semibold text-ink">Langkah berikutnya</h2>
          <ul className="mt-2 flex flex-col gap-2 text-sm text-muted">
            <li>1. Tambah produk pertama dan harga.</li>
            <li>
              2.{" "}
              <Link className="font-semibold text-primary underline" to="/tes-smart-paste">
                Tes Smart Paste (Baca pesanan + Coba AI)
              </Link>
            </li>
            <li>
              3.{" "}
              <Link className="font-semibold text-primary underline" to="/orders">
                Lihat pesanan &amp; catat pembayaran
              </Link>
              .
            </li>
          </ul>
        </section>
      ) : null}
    </main>
  );
}
