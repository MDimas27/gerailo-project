import { Link, Navigate } from "react-router";
import { Boxes, ClipboardList, PackagePlus, Sparkles } from "lucide-react";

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
    return <p className="p-6 font-body-sm text-body-sm text-text-secondary">Memuat usaha...</p>;
  }

  if (businesses.error) {
    return (
      <p role="alert" className="p-6 font-body-md font-medium text-status-danger">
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
    { label: "Penjualan bulan ini", nilai: angka.penjualanBulan, warna: "text-on-surface" },
    { label: "Laba kotor bulan ini", nilai: angka.labaKotorBulan, warna: "text-status-success" },
    { label: "Piutang + UMP", nilai: angka.piutangUmp, warna: "text-status-warning" },
    {
      label: "Nilai persediaan",
      nilai: angka.nilaiPersediaan,
      warna: "text-status-info",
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
        <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-secondary-container px-2.5 py-1 font-label-sm text-label-sm font-semibold text-on-secondary-container">
          <span className="size-1.5 rounded-full bg-status-success" aria-hidden />
          Buka · {jenisLabel[business.jenis] ?? business.jenis}
        </span>
        <h1 className="font-headline-md text-headline-md tracking-tight text-on-surface">
          Halo, {business.nama}! 👋
        </h1>
        <p className="font-body-md text-body-md text-text-secondary">
          Siap proses pesanan hari ini? Semua angka di bawah dari jurnal usahamu.
        </p>
      </section>

      {/* 2. Pulse hari ini */}
      <section className="flex flex-col gap-2">
        <div className="rounded-2xl bg-surface p-space-lg shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <p className="font-label-md text-label-md text-text-secondary">Penjualan Hari Ini</p>
            <span className="rounded-full bg-surface-container px-2 py-0.5 font-label-sm text-[10px] font-semibold text-primary">
              dari jurnal · WIB
            </span>
          </div>
          <p className="font-currency-display text-currency-display mt-0.5 tabular-nums text-on-surface">
            {pendapatanHariIni.isPending ? "…" : formatRupiah(pendapatanHariIni.data ?? 0n)}
          </p>
          <p className="font-body-sm text-body-sm mt-0.5 text-text-secondary">
            dari jurnal pendapatan (hari ini WIB)
          </p>
        </div>
        <div className="grid grid-cols-3 gap-2">
          <div className="rounded-2xl bg-surface px-2.5 py-2 shadow-sm">
            <p className="font-label-sm text-label-sm leading-tight text-text-secondary">Pesanan Masuk</p>
            <p className="font-label-lg text-label-lg font-semibold tabular-nums text-on-surface">
              {bucket.pesananMasukHariIni}
            </p>
          </div>
          <div className="rounded-2xl bg-surface px-2.5 py-2 shadow-sm">
            <p className="font-label-sm text-label-sm leading-tight text-text-secondary">Tunggu Bayar</p>
            <p className="font-label-lg text-label-lg font-semibold tabular-nums text-status-warning">
              {formatRupiah(bucket.tungguBayar)}
            </p>
          </div>
          <div className="rounded-2xl bg-surface px-2.5 py-2 shadow-sm">
            <p className="font-label-sm text-label-sm leading-tight text-text-secondary">Perlu Kirim</p>
            <p className="font-label-lg text-label-lg font-semibold tabular-nums text-on-surface">{bucket.perluKirim}</p>
          </div>
        </div>
      </section>

      {/* 3. Aksi Cepat */}
      <section className="flex flex-col gap-2">
        <h2 className="font-label-lg text-label-lg font-semibold text-on-surface">Aksi Cepat</h2>
        <Link
          className="relative flex flex-col gap-2 overflow-hidden rounded-2xl bg-primary-container p-space-lg shadow-md"
          to="/paste"
        >
          <span className="flex flex-col gap-1">
            <span className="flex items-center gap-1.5 font-headline-sm text-headline-sm text-on-primary">
              <Sparkles className="size-4" aria-hidden /> Smart Paste
            </span>
            <span className="font-body-sm text-body-sm text-on-primary/80">
              Tempel chat WhatsApp jadi pesanan
            </span>
          </span>
          <span
            className="flex h-11 items-center justify-center gap-2 rounded-xl bg-surface px-4 font-label-lg text-label-lg text-primary-container shadow-sm"
            data-cta-paste
          >
            <ClipboardList className="size-5 text-primary-container" aria-hidden /> Tempel Chat Sekarang
          </span>
        </Link>
        <div className="grid grid-cols-2 gap-2">
          <Link
            className="flex min-h-12 items-center justify-center gap-1.5 rounded-xl bg-surface-container px-3 font-label-md text-label-md text-on-surface-variant"
            to="/orders/new"
          >
            <PackagePlus className="size-4 text-primary" aria-hidden /> Order Manual
          </Link>
          <Link
            className="flex min-h-12 items-center justify-center gap-1.5 rounded-xl bg-surface-container px-3 font-label-md text-label-md text-on-surface-variant"
            to="/stock"
          >
            <Boxes className="size-4 text-primary" aria-hidden /> Cek Stok
          </Link>
        </div>
      </section>

      {/* 4. Perlu Ditangani Segera */}
      <section className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <h2 className="font-label-lg text-label-lg font-semibold text-on-surface">Perlu Ditangani Segera</h2>
            {bucket.totalPerluDitangani > 0 ? (
              <span className="rounded-full bg-status-danger px-1.5 py-0.5 font-label-sm text-[10px] font-bold text-on-primary">
                {bucket.totalPerluDitangani}
              </span>
            ) : null}
          </div>
          {bucket.totalPerluDitangani > bucket.perluDitangani.length ? (
            <Link className="font-label-md text-label-md font-semibold text-primary" to="/orders">
              Lihat semua
            </Link>
          ) : null}
        </div>

        {bucket.perluDitangani.length === 0 ? (
          <p className="rounded-card border border-dashed border-border p-4 font-body-sm text-body-sm text-text-secondary">
            Tidak ada yang perlu ditangani. Pesanan baru akan muncul di sini.
          </p>
        ) : (
          <div className="flex flex-col gap-2">
            {bucket.perluDitangani.map((tugas) => {
              const sisa = tugas.order.total - tugas.order.sudah_dibayar;
              return (
                <Link
                  className="flex flex-col gap-1 rounded-xl bg-surface p-4 shadow-sm"
                  key={tugas.order.id}
                  to={`/orders/${tugas.order.id}`}
                >
                  <span className="flex items-center justify-between gap-2">
                    <span className="truncate font-label-md text-label-md font-semibold text-on-surface">
                      {tugas.order.nama_pelanggan}
                    </span>
                    <span className="shrink-0 font-body-sm text-[11px] text-text-secondary">{tugas.order.nomor}</span>
                  </span>
                  <span className="flex items-center justify-between gap-2 font-body-sm text-body-sm">
                    <span className="text-status-warning">{labelTugas[tugas.jenis]}</span>
                    <span className="shrink-0 font-medium text-on-surface">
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
          <h2 className="font-label-lg text-label-lg font-semibold text-on-surface">Aktivitas Terkini</h2>
          <span className="font-body-sm text-[11px] text-text-secondary">Hari ini</span>
        </div>
        {aktivitas.length === 0 ? (
          <p className="rounded-card border border-dashed border-border p-4 font-body-sm text-body-sm text-text-secondary">
            Belum ada aktivitas. Buat pesanan pertama lewat Smart Paste.
          </p>
        ) : (
          <div className="flex flex-col gap-2.5 rounded-2xl bg-surface p-3 shadow-sm">
            {aktivitas.map((satu) => (
              <div className="flex items-start gap-2.5" key={satu.id}>
                <span
                  className={`mt-0.5 size-7 shrink-0 rounded-full ${
                    satu.jenis === "pembayaran" ? "bg-status-success/15" : "bg-primary/10"
                  }`}
                  aria-hidden
                />
                <div className="flex min-w-0 flex-1 flex-col">
                  <div className="flex items-center justify-between gap-1">
                    <span className="truncate font-label-md text-label-md font-semibold text-on-surface">{satu.judul}</span>
                    <span className="shrink-0 font-body-sm text-[11px] text-text-secondary">{jamWib(satu.waktu)}</span>
                  </div>
                  <p className="truncate font-body-sm text-body-sm text-text-secondary">{satu.keterangan}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 6. Ringkasan bulanan (kompres — fungsi tidak hilang) */}
      <section className="rounded-2xl bg-surface p-4 shadow-sm">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-label-lg text-label-lg font-semibold text-on-surface">Ringkasan {bulan}</h2>
          <Link className="text-xs font-semibold text-primary no-print" to="/reports/daily">
            Laporan →
          </Link>
        </div>
        <div className="mt-2 grid grid-cols-2 gap-1.5">
          {kartu.map((satu) => (
            <div className="rounded-xl bg-surface-bright px-2.5 py-1.5" key={satu.label}>
              <p className="font-label-sm text-label-sm text-text-secondary">{satu.label}</p>
              <p className={`font-label-lg text-label-lg font-semibold tabular-nums ${satu.warna}`}>
                {formatRupiah(satu.nilai)}
              </p>
              {satu.catatan ? (
                <p className="font-body-sm text-[10px] text-text-secondary">{satu.catatan}</p>
              ) : null}
            </div>
          ))}
        </div>
        <div className="mt-2 grid grid-cols-2 gap-1.5 no-print">
          <Link
            className="inline-flex min-h-8 items-center justify-center rounded-lg bg-surface-container px-2 font-label-md text-label-md text-on-surface-variant"
            to="/reports/pnl"
          >
            Laba rugi
          </Link>
          <Link
            className="inline-flex min-h-8 items-center justify-center rounded-lg bg-surface-container px-2 font-label-md text-label-md text-on-surface-variant"
            to="/reports/cashflow"
          >
            Arus kas
          </Link>
          <Link
            className="inline-flex min-h-8 items-center justify-center rounded-lg bg-surface-container px-2 font-label-md text-label-md text-on-surface-variant"
            to="/reports/receivables"
          >
            Piutang & UMP
          </Link>
          <Link
            className="inline-flex min-h-8 items-center justify-center rounded-lg bg-surface-container px-2 font-label-md text-label-md text-on-surface-variant"
            to="/reports/daily"
          >
            Rekap harian
          </Link>
        </div>
      </section>

      {/* Onboarding hanya saat belum ada pesanan */}
      {!adaOrder ? (
        <section className="rounded-2xl border border-dashed border-border p-5">
          <h2 className="font-label-lg text-label-lg font-semibold text-on-surface">Langkah berikutnya</h2>
          <ul className="mt-2 flex flex-col gap-2 font-body-md text-body-md text-text-secondary">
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
