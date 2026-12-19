import { useState } from "react";
import { Link, Navigate } from "react-router";
import { ImageIcon, MessageCircle, Plus, Search } from "lucide-react";

import {
  formatRupiah,
  moneySubtract,
  tahapanBuyer,
  templateUpdateWa,
} from "@gerailo/shared";

import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { HeaderToko } from "@/components/header-toko";
import { usePrimaryBusiness } from "@/hooks/use-primary-business";
import { useOrders, type OrderRecord } from "@/hooks/use-orders";
import { useWorkOrderMembers } from "@/hooks/use-work-orders";
import { useAuth } from "@/lib/auth";
import { urlGambarPublik } from "@/lib/katalog-media";
import {
  labelWorkLane,
  ringkasOrder,
  saringPesanan,
  variantStatus,
  workLane,
  type FilterLane,
} from "@/lib/order-presentation";
import { TabWorkOrders } from "./tab-work-orders";

/** Nomor wa.me dari telepon bebas format (pola sama dengan halaman transaksi). */
function nomorWhatsApp(kontak: string): string | null {
  const digit = kontak.replace(/\D/g, "");

  if (digit.length < 8 || digit.length > 15) {
    return null;
  }

  return digit.startsWith("0") ? `62${digit.slice(1)}` : digit;
}

const FILTER: FilterLane[] = [
  "SEMUA",
  "BARU",
  "DIPROSES",
  "SIAP_DIKIRIM",
  "SELESAI",
];

function labelFilter(filter: FilterLane): string {
  return filter === "SEMUA" ? "Semua" : labelWorkLane(filter);
}

function OrderCard({ order }: { order: OrderRecord }) {
  const sisa = moneySubtract(order.total, order.sudah_dibayar);
  const ringkasan = ringkasOrder({
    status: order.status,
    sisa,
    sudah_dibayar: order.sudah_dibayar,
    metode_bayar: order.metode_bayar,
  });
  const tahap = tahapanBuyer(
    order.status,
    order.sudah_dibayar,
    sisa,
    order.adaLaporanPending,
    { kurir: order.kurir_nama, resi: order.nomor_resi },
  );
  const aktif = tahap.find((t) => t.status === "aktif");

  return (
    <Card className="flex flex-col gap-2">
      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 flex-col">
          <p className="truncate font-label-md font-semibold tabular-nums text-on-surface">
            {order.nomor}
          </p>
          <p className="truncate font-body-sm text-body-sm text-text-secondary">{order.nama_pelanggan}</p>
        </div>
        <Badge variant={variantStatus(order.status)} className="font-label-sm text-label-sm">
          {ringkasan.label}
        </Badge>
      </div>

      <div className="flex flex-col gap-1">
        <div className="flex items-center gap-1" aria-hidden="true">
          {tahap.map((t) => (
            <span
              key={t.kunci}
              className={
                "h-1.5 flex-1 rounded-full " +
                (t.status === "selesai"
                  ? "bg-primary-container"
                  : t.status === "aktif"
                    ? "bg-primary-container/50"
                    : "bg-surface-container")
              }
            />
          ))}
        </div>
        <p className="font-body-sm text-[11px] text-text-secondary">
          {order.status === "BATAL"
            ? "Dibatalkan"
            : aktif
              ? `${aktif.label}${aktif.detail ? ` · ${aktif.detail}` : ""}`
              : "Selesai"}
        </p>
      </div>

      <div className="flex items-center gap-2 rounded-xl bg-surface-container-low p-2">
        {order.items[0]?.foto_paths[0] ? (
          <img
            alt={order.items[0].nama_produk ?? "Foto produk"}
            className="size-10 shrink-0 rounded-lg object-cover"
            src={urlGambarPublik(order.items[0].foto_paths[0])}
          />
        ) : (
          <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-surface-container text-text-secondary">
            <ImageIcon aria-hidden="true" className="size-4" />
          </span>
        )}
        <p className="min-w-0 flex-1 truncate font-body-sm text-body-sm text-text-secondary">
          {order.items.length === 0
            ? "Belum ada item"
            : `${order.items[0]?.nama_produk ?? "Produk"} × ${order.items[0]?.qty ?? 0}${
                order.items.length > 1 ? ` +${order.items.length - 1} item lain` : ""
              }`}
        </p>
        <p className="shrink-0 font-label-md font-semibold tabular-nums text-on-surface">
          {formatRupiah(order.total)}
        </p>
      </div>

      <div className="flex items-center justify-between gap-2 rounded-xl bg-surface-container-low p-2 font-body-sm text-body-sm">
        <span className="font-medium text-status-success">
          {order.sudah_dibayar > 0n
            ? `DP masuk: ${formatRupiah(order.sudah_dibayar)}`
            : "Belum ada pembayaran"}
        </span>
        <span className="text-text-secondary">
          Sisa:{" "}
          <span className="font-semibold tabular-nums text-status-warning">
            {formatRupiah(sisa)}
          </span>
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {ringkasan.pembayaran === "Lunas" ? (
          <span className="inline-flex items-center gap-1 font-label-sm text-label-sm text-status-success">
            {ringkasan.pembayaran}
          </span>
        ) : (
          <Badge variant="neutral" className="font-label-sm text-label-sm">
            {ringkasan.pembayaran}
          </Badge>
        )}
        <span className="font-body-sm text-[11px] text-text-secondary">
          {new Date(order.created_at).toLocaleDateString("id-ID")}
        </span>
        {ringkasan.aksi.kind !== "TIDAK_ADA" ? (
          <span className="font-body-sm text-body-sm text-text-secondary">Langkah: {ringkasan.aksi.label}</span>
        ) : null}
      </div>

      <div className="flex items-center gap-2">
        <Link
          className="inline-flex min-h-10 flex-1 items-center justify-center rounded-xl bg-surface-container px-3 font-label-md text-label-md text-on-surface-variant"
          to={`/orders/${order.id}`}
        >
          {ringkasan.aksi.kind === "TIDAK_ADA" ? "Lihat pesanan" : ringkasan.aksi.label}
        </Link>
        {sisa > 0n && order.status !== "BATAL" && order.status !== "SELESAI"
          ? (() => {
              const nomor = nomorWhatsApp(order.telepon_pelanggan);
              if (!nomor) {
                return null;
              }
              const teks = templateUpdateWa(
                {
                  status: order.status,
                  nomor: order.nomor,
                  shareToken: order.share_token,
                  total: order.total,
                  sudahDibayar: order.sudah_dibayar,
                  kurirNama: order.kurir_nama,
                  nomorResi: order.nomor_resi,
                  adaLaporanPending: order.adaLaporanPending,
                },
                window.location.origin,
              );

              return (
                <a
                  className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-secondary-container px-3 font-label-md text-label-md text-on-secondary-container"
                  href={`https://wa.me/${nomor}?text=${encodeURIComponent(teks)}`}
                  rel="noopener noreferrer"
                  target="_blank"
                >
                  <MessageCircle aria-hidden="true" className="size-3.5" />
                  Ingatkan WA
                </a>
              );
            })()
          : null}
      </div>
    </Card>
  );
}

/** Mode Produk/Semua: perilaku daftar pesanan existing TIDAK berubah. */
function DaftarPesananProduk({ businessId }: { businessId: string | undefined }) {
  const [lane, setLane] = useState<FilterLane>("SEMUA");
  const [cari, setCari] = useState("");
  const orders = useOrders(businessId, { status: "SEMUA" });
  const semuaOrder = orders.data ?? [];
  const daftar = saringPesanan(semuaOrder, { lane, kataKunci: cari });

  return (
    <section className="flex flex-col gap-5" data-testid="order-mode-heading">
      <label className="relative block">
        <Search
          aria-hidden="true"
          className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-text-secondary"
        />
        <input
          className="min-h-11 w-full rounded-xl bg-surface pl-9 pr-3 font-body-md text-body-md shadow-sm outline-none placeholder:text-outline focus:bg-surface-bright transition-all"
          inputMode="search"
          placeholder="Cari nomor pesanan, nama, atau telepon"
          value={cari}
          onChange={(event) => setCari(event.target.value)}
        />
      </label>

      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Kelompok pekerjaan">
        {FILTER.map((opsi) => {
          const aktif = opsi === lane;
          const jumlah = semuaOrder.filter(
            (order) => opsi === "SEMUA" || workLane(order.status) === opsi,
          ).length;

          return (
            <button
              aria-selected={aktif}
              className={`inline-flex min-h-10 shrink-0 items-center gap-2 rounded-full font-label-md text-label-md shadow-sm ${
                aktif
                  ? "bg-primary-container px-4 text-on-primary"
                  : "bg-surface px-3.5 text-on-surface-variant hover:bg-surface-container"
              }`}
              key={opsi}
              onClick={() => setLane(opsi)}
              role="tab"
              type="button"
            >
              {labelFilter(opsi)}
              <span
                className={`px-1.5 py-0.2 rounded-full font-label-sm text-[10px] font-bold ${
                  aktif ? "bg-white/20" : "bg-surface-container text-primary"
                }`}
              >
                {jumlah}
              </span>
            </button>
          );
        })}
      </div>

      {orders.isPending ? (
        <p className="font-body-sm text-body-sm text-text-secondary">Memuat pesanan...</p>
      ) : null}

      {orders.error ? (
        <p role="alert" className="font-body-md font-medium text-status-danger">
          Gagal memuat pesanan. Coba muat ulang halaman.
        </p>
      ) : null}

      {!orders.isPending && !orders.error ? (
        <p className="font-body-sm text-body-sm text-text-secondary">
          {daftar.length} pesanan
          {cari.trim() ? ` cocok dengan “${cari.trim()}”` : ""}
        </p>
      ) : null}

      {!orders.isPending && !orders.error && daftar.length === 0 ? (
        <Card className="p-5 font-body-sm text-body-sm text-text-secondary">
          {cari.trim()
            ? `Tidak ada pesanan yang cocok dengan “${cari.trim()}”.`
            : `Belum ada pesanan di kelompok ${labelFilter(lane).toLowerCase()}.`}
        </Card>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-2">
        {daftar.map((order) => (
          <OrderCard key={order.id} order={order} />
        ))}
      </div>
    </section>
  );
}

type ModePesanan = "semua" | "produk" | "jasa";

const MODE: { key: ModePesanan; label: string }[] = [
  { key: "semua", label: "Semua" },
  { key: "produk", label: "Produk" },
  { key: "jasa", label: "Jasa & Proyek" },
];

export function OrdersPage() {
  const { business, isPending, error } = usePrimaryBusiness();
  const { session } = useAuth();
  const members = useWorkOrderMembers();
  const [mode, setMode] = useState<ModePesanan>("produk");

  const peran =
    (members.data ?? []).find((m) => m.user_id === session?.user?.id)?.role ??
    (business ? "owner" : null);
  const adalahTeknisi = peran === "technician";

  if (isPending || members.isPending) {
    return <p className="p-6 font-body-sm text-body-sm text-text-secondary">Memuat usaha...</p>;
  }

  if (error) {
    return (
      <p role="alert" className="p-6 font-body-md font-medium text-status-danger">
        Gagal memuat data usaha. Coba muat ulang halaman.
      </p>
    );
  }

  if (!business && !adalahTeknisi) {
    return <Navigate to="/onboarding" replace />;
  }

  const modeAktif: ModePesanan = adalahTeknisi ? "jasa" : mode;

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-3xl flex-col gap-5 px-5 py-8">
      <HeaderToko
        judul="Pesanan"
        deskripsi={
          adalahTeknisi
            ? "Daftar pekerjaan lapangan yang ditugaskan kepada Anda"
            : "Kerjakan pesanan satu per satu, dari baru sampai selesai"
        }
        kembali={{ to: "/", label: "← Beranda" }}
        aksi={
          !adalahTeknisi ? (
            <Link
              className="inline-flex min-h-11 items-center gap-1.5 rounded-lg bg-primary px-4 font-label-md text-label-md text-on-primary"
              to="/orders/new"
            >
              <Plus aria-hidden="true" className="size-4" />
              Order baru
            </Link>
          ) : undefined
        }
      />

      {!adalahTeknisi ? (
        <div
          className="inline-flex w-fit flex-wrap gap-1 rounded-full bg-surface-container p-1"
          data-testid="mode-switcher"
          role="tablist"
          aria-label="Mode pekerjaan"
        >
          {MODE.map((opsi) => {
            const aktif = modeAktif === opsi.key;
            return (
              <button
                aria-selected={aktif}
                className={`inline-flex min-h-9 items-center rounded-full px-3.5 font-label-md text-label-md ${
                  aktif
                    ? "bg-primary-container text-on-primary shadow-sm"
                    : "text-on-surface-variant hover:bg-surface"
                }`}
                data-testid={`mode-${opsi.key}`}
                key={opsi.key}
                onClick={() => setMode(opsi.key)}
                role="tab"
                type="button"
              >
                {opsi.label}
              </button>
            );
          })}
        </div>
      ) : null}

      {modeAktif === "jasa" ? (
        <TabWorkOrders businessId={business?.id ?? null} peran={peran} />
      ) : modeAktif === "semua" ? (
        <div className="flex flex-col gap-6">
          <DaftarPesananProduk businessId={business?.id} />
          <TabWorkOrders businessId={business?.id ?? null} peran={peran} />
        </div>
      ) : (
        <DaftarPesananProduk businessId={business?.id} />
      )}
    </main>
  );
}
