import { useState } from "react";
import { Link, Navigate, useParams } from "react-router";
import { useQueryClient } from "@tanstack/react-query";
import {
  AlertTriangle,
  Check,
  Clock,
  Copy,
  ImageIcon,
  Lock,
  MapPin,
  MessageCircle,
  Package,
  Phone,
  Printer,
  Send,
  ShoppingBag,
  Truck,
  Wallet,
} from "lucide-react";

import {
  completeOrderSchema,
  formatRupiah,
  moneySubtract,
  parseRupiah,
  recordPaymentSchema,
  setShippingSchema,
  templateUpdateWa,
  type PaymentKanal,
  type PaymentJenis,
} from "@gerailo/shared";

import { Button } from "@/components/ui/button";
import { Card, FieldError } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import {
  useOrders,
  usePaymentProofUrl,
  type OrderRecord,
} from "@/hooks/use-orders";
import { usePrimaryBusiness } from "@/hooks/use-primary-business";
import { useProducts } from "@/hooks/use-products";
import { fieldErrorsFrom, pesanAksi } from "@/lib/form-error";
import { urlGambarPublik } from "@/lib/katalog-media";
import { stepperSellerDetail } from "@/lib/order-stitch-mapping";
import { langkahOperasional, pembayaranEfektif } from "@/lib/order-presentation";
import { rpcAmount } from "@/lib/rpc-amount";
import { supabase } from "@/lib/supabase";

/** Nomor wa.me dari telepon bebas format (pola sama dengan halaman transaksi). */
function nomorWhatsApp(kontak: string): string | null {
  const digit = kontak.replace(/\D/g, "");

  if (digit.length < 8 || digit.length > 15) {
    return null;
  }

  return digit.startsWith("0") ? `62${digit.slice(1)}` : digit;
}

function inisial(nama: string): string {
  const bagian = nama.trim().split(/\s+/).filter(Boolean);
  const depan = bagian[0]?.[0] ?? "—";
  const belakang = bagian.length > 1 ? bagian[bagian.length - 1]?.[0] ?? "" : "";

  return (depan + belakang).toUpperCase();
}
const KANAL_OPSI: PaymentKanal[] = [
  "MANUAL",
  "COD",
  "QRIS",
  "VA",
  "E_WALLET",
  "MIDTRANS",
  "LAINNYA",
];

type FormBayar = {
  jenis: PaymentJenis;
  kanal: PaymentKanal;
  jumlah: string;
  bukti: File | null;
};

function formBayarAwal(): FormBayar {
  return { jenis: "DP", kanal: "MANUAL", jumlah: "", bukti: null };
}

type GalatField = {
  jenis?: string;
  kanal?: string;
  jumlah?: string;
  kurir_nama?: string;
  nomor_resi?: string;
};

function galatPengiriman(error: unknown): GalatField {
  const galat = fieldErrorsFrom(error);

  return {
    kurir_nama: galat.kurir_nama ?? galat.kurir,
    nomor_resi: galat.nomor_resi ?? galat.resi,
  };
}

function BuktiPembayaran({ path }: { path: string }) {
  const bukti = usePaymentProofUrl(path);

  if (bukti.isPending) {
    return <p className="mt-1 font-body-sm text-body-sm text-text-secondary">Menyiapkan bukti...</p>;
  }

  if (bukti.isError || !bukti.data) {
    return <p className="mt-1 text-xs text-status-danger">Bukti tidak bisa dibuka.</p>;
  }

  const gambar = /\.(png|jpe?g|webp|gif)$/i.test(path);

  return (
    <div className="mt-1 flex items-center gap-2">
      <a
        href={bukti.data}
        target="_blank"
        rel="noreferrer"
        className="font-label-md font-semibold text-label-md text-primary underline"
      >
        Lihat bukti
      </a>
      {gambar ? (
        <a href={bukti.data} target="_blank" rel="noreferrer">
          <img
            src={bukti.data}
            alt="Bukti pembayaran"
            className="h-12 w-12 rounded border border-border object-cover"
          />
        </a>
      ) : null}
    </div>
  );
}

type RpcResult = { error: { message: string } | null };

/** M8: kartu share halaman pembeli — lihat/salin/share WA/rotasi token. */
function KartuBagikanBuyer({ order }: { order: OrderRecord }) {
  const queryClient = useQueryClient();
  const [tersalin, setTersalin] = useState(false);
  const [konfirmasiRotasi, setKonfirmasiRotasi] = useState(false);
  const [busyRotasi, setBusyRotasi] = useState(false);
  const [info, setInfo] = useState("");

  const baseUrl = window.location.origin;
  const link = `${baseUrl}/t/${order.share_token}`;
  const laporanPending = order.laporan.find((satu) => satu.status === "DILAPORKAN");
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
      jumlahLaporan: laporanPending?.jumlah ?? null,
    },
    baseUrl,
  );

  async function salin() {
    try {
      await navigator.clipboard.writeText(link);
      setTersalin(true);
      window.setTimeout(() => setTersalin(false), 2000);
    } catch {
      setInfo("Gagal menyalin. Salin manual dari kolom di atas.");
    }
  }

  async function rotasi() {
    setBusyRotasi(true);
    setInfo("");

    const { error } = await supabase.rpc("rotate_share_token", {
      p_order_id: order.id,
    });

    if (error) {
      setInfo(pesanAksi(error));
      setBusyRotasi(false);
      return;
    }

    await queryClient.invalidateQueries({ queryKey: ["orders"] });
    setKonfirmasiRotasi(false);
    setBusyRotasi(false);
    setInfo("Link baru dibuat — link lama tidak berlaku lagi.");
  }

  async function bagikan() {
    try {
      if (typeof navigator.share === "function") {
        await navigator.share({
          title: `Update pesanan ${order.nomor}`,
          text: teks,
        });
        return;
      }
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") {
        return;
      }
    }

    // Fallback desktop / browser tanpa Web Share API.
    window.open(`https://wa.me/?text=${encodeURIComponent(teks)}`, "_blank");
  }

  return (
    <Card className="flex flex-col gap-2 border-primary p-4">
      <p className="font-label-lg font-semibold text-label-lg text-on-surface">Halaman pembeli</p>
      <p className="break-all rounded-xl bg-surface-container-low p-2 font-mono text-xs text-on-surface">
        {link}
      </p>
      <div className="flex flex-wrap gap-2">
        <a href={`/t/${order.share_token}`} target="_blank" rel="noreferrer">
          <Button variant="secondary" size="sm">
            Lihat halaman pembeli
          </Button>
        </a>
        <Button variant="secondary" size="sm" onClick={() => void salin()}>
          {tersalin ? "Tersalin ✓" : "Salin link"}
        </Button>
        <Button size="sm" onClick={() => void bagikan()}>
          Bagikan update
        </Button>
        {konfirmasiRotasi ? (
          <>
            <Button
              variant="danger"
              size="sm"
              disabled={busyRotasi}
              onClick={() => void rotasi()}
            >
              {busyRotasi ? "Merotasi…" : "Yakin — cabut link"}
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setKonfirmasiRotasi(false)}
            >
              Batal
            </Button>
          </>
        ) : (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setKonfirmasiRotasi(true)}
          >
            Rotasi/cabut link
          </Button>
        )}
      </div>
      <p className="font-body-sm text-body-sm text-text-secondary">
        Rotasi membuat link lama mati (404) — kirim link baru ke pembeli.
      </p>
      {info ? <p className="text-xs font-medium text-status-success">{info}</p> : null}
    </Card>
  );
}

/** M8 P1: laporan bayar buyer — putuskan SETELAH uang dicatat via record_payment. */
function KartuLaporanBayar({ order }: { order: OrderRecord }) {
  const queryClient = useQueryClient();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [info, setInfo] = useState("");
  const [galat, setGalat] = useState("");

  const laporanPending = order.laporan.filter((l) => l.status === "DILAPORKAN");

  async function putuskan(laporanId: string, status: "KONFIRMASI" | "DITOLAK") {
    setBusyId(laporanId);
    setInfo("");
    setGalat("");

    const { error } = await supabase.rpc("resolve_payment_report", {
      p_report_id: laporanId,
      p_status: status,
    });

    if (error) {
      setGalat(pesanAksi(error));
      setBusyId(null);
      return;
    }

    await queryClient.invalidateQueries({ queryKey: ["orders"] });
    setBusyId(null);
    setInfo(
      status === "KONFIRMASI"
        ? "Laporan ditandai terkonfirmasi. Uang tetap dicatat lewat form Catat pembayaran."
        : "Laporan ditolak — status buyer kembali ke menunggu pembayaran.",
    );
  }

  return (
    <Card className="flex flex-col gap-2 border-status-warning/50 bg-status-warning/5 p-4">
      <p className="font-label-lg font-semibold text-label-lg text-status-warning">
        Laporan bayar dari pembeli ({laporanPending.length})
      </p>
      <p className="font-body-sm text-body-sm text-text-secondary">
        Cek transfer masuk, catat uang lewat form pembayaran, lalu tandai
        laporannya. Laporan tidak pernah mengubah uang otomatis.
      </p>
      {laporanPending.map((l) => (
        <div
          key={l.id}
          className="flex flex-col gap-2 rounded-xl bg-surface p-3 shadow-sm"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="font-label-lg font-semibold text-label-lg text-on-surface tabular-nums">
              {formatRupiah(l.jumlah)}
            </span>
            <span className="font-body-sm text-body-sm text-text-secondary">
              {new Date(l.tanggal).toLocaleString("id-ID", {
                dateStyle: "short",
                timeStyle: "short",
              })}
            </span>
          </div>
          <p className="text-sm text-on-surface">{l.catatan}</p>
          <div className="flex gap-2">
            <Button
              size="sm"
              disabled={busyId !== null}
              onClick={() => void putuskan(l.id, "KONFIRMASI")}
            >
              {busyId === l.id ? "Menyimpan…" : "Tandai terkonfirmasi"}
            </Button>
            <Button
              variant="danger"
              size="sm"
              disabled={busyId !== null}
              onClick={() => void putuskan(l.id, "DITOLAK")}
            >
              Tolak
            </Button>
          </div>
        </div>
      ))}
      {info ? <p className="text-xs font-medium text-status-success">{info}</p> : null}
      {galat ? <p role="alert" className="text-xs font-medium text-status-danger">{galat}</p> : null}
    </Card>
  );
}

export function OrderDetailPage() {
  const { id } = useParams();
  const queryClient = useQueryClient();
  const { business, isPending, error: businessError } = usePrimaryBusiness();
  const orders = useOrders(business?.id, { orderId: id });
  const products = useProducts(business?.id);
  const [formBayar, setFormBayar] = useState<FormBayar>(formBayarAwal);
  const [kirim, setKirim] = useState({ kurir_nama: "", nomor_resi: "" });
  const [busy, setBusy] = useState(false);
  const [info, setInfo] = useState("");
  const [galat, setGalat] = useState("");
  const [galatField, setGalatField] = useState<GalatField>({});
  const [tersalinAlamat, setTersalinAlamat] = useState(false);
  const [tersalinNomor, setTersalinNomor] = useState(false);
  const [modalLunas, setModalLunas] = useState(false);

  if (isPending) {
    return <p className="p-6 font-body-md text-body-md text-text-secondary">Memuat usaha...</p>;
  }

  if (businessError) {
    return (
      <p role="alert" className="p-6 font-body-md font-medium text-body-md text-status-danger">
        Gagal memuat data usaha. Coba muat ulang halaman.
      </p>
    );
  }

  if (!business) {
    return <Navigate to="/onboarding" replace />;
  }

  if (orders.isPending) {
    return <p className="p-6 font-body-md text-body-md text-text-secondary">Memuat pesanan...</p>;
  }

  if (orders.error) {
    return (
      <p role="alert" className="p-6 font-body-md font-medium text-body-md text-status-danger">
        Gagal memuat pesanan. Coba muat ulang halaman.
      </p>
    );
  }

  const selectedOrder = orders.data?.[0];

  if (!selectedOrder) {
    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-3xl flex-col gap-4 px-5 py-8">
        <Link className="font-label-md font-semibold text-label-md text-primary" to="/orders">
          ← Daftar pesanan
        </Link>
        <Card className="p-5 font-body-md text-body-md text-text-secondary">Pesanan tidak ditemukan.</Card>
      </main>
    );
  }

  const order: typeof selectedOrder = selectedOrder;
  const currentBusiness: NonNullable<typeof business> = business;
  const sisa = moneySubtract(order.total, order.sudah_dibayar);
  const stepper = stepperSellerDetail({
    status: order.status,
    sudah_dibayar: order.sudah_dibayar,
    sisa,
  });
  const nomorWa = nomorWhatsApp(order.telepon_pelanggan);

  async function salinAlamat() {
    const alamat = order.alamat_pelanggan ?? "";
    if (!alamat) return;
    try {
      await navigator.clipboard.writeText(alamat);
      setTersalinAlamat(true);
      setTimeout(() => setTersalinAlamat(false), 2000);
    } catch {
      setGalat("Alamat belum bisa disalin — salin manual.");
    }
  }
  async function salinNomor() {
    try {
      await navigator.clipboard.writeText(order.nomor);
      setTersalinNomor(true);
      setTimeout(() => setTersalinNomor(false), 2000);
    } catch {
      setGalat("Nomor belum bisa disalin — salin manual.");
    }
  }
  const bisaKirim = ["DIKONFIRMASI", "DP_DITERIMA", "SIAP_DIKIRIM"].includes(order.status);
  const bisaSiap = ["DIKONFIRMASI", "DP_DITERIMA"].includes(order.status);
  const bisaBatal = ["DRAFT", "DIKONFIRMASI", "DP_DITERIMA", "SIAP_DIKIRIM"].includes(order.status);
  const bisaTerima = order.status === "DIKIRIM" && sisa === 0n;
  const bisaGagalKirim = order.status === "DIKIRIM";
  const pembayaran = pembayaranEfektif(
    {
      status: order.status,
      sisa,
      sudah_dibayar: order.sudah_dibayar,
      metode_bayar: order.metode_bayar,
    },
    { jenis: formBayar.jenis, kanal: formBayar.kanal },
  );
  const jenisEfektif: PaymentJenis = pembayaran.jenis;
  const kanalEfektif: PaymentKanal = pembayaran.kanal;

  async function jalankan(aksi: () => PromiseLike<RpcResult>, pesan: string) {
    setBusy(true);
    setInfo("");
    setGalat("");

    try {
      const hasil = await aksi();
      if (hasil.error) {
        setGalat(pesanAksi(hasil.error, "Aksi gagal. Coba lagi."));
        return;
      }
      await queryClient.invalidateQueries({ queryKey: ["orders"] });
      setInfo(pesan);
    } catch (error) {
      setGalat(pesanAksi(error, "Aksi gagal. Coba lagi."));
    } finally {
      setBusy(false);
    }
  }

  async function catatBayar(): Promise<boolean> {
    setBusy(true);
    setInfo("");
    setGalat("");
    setGalatField({});

    try {
      const hasilValidasi = recordPaymentSchema.safeParse({
        order_id: order.id,
        jenis: jenisEfektif,
        kanal: kanalEfektif,
        jumlah: formBayar.jumlah,
      });

      if (!hasilValidasi.success) {
        const galat = fieldErrorsFrom(hasilValidasi.error);
        setGalatField({
          jenis: galat.jenis,
          kanal: galat.kanal,
          jumlah: galat.jumlah,
        });
        setGalat("Periksa kembali data pembayaran.");
        return false;
      }

      const data = hasilValidasi.data;
      let buktiPath: string | undefined;

      if (formBayar.bukti) {
        const namaAman = formBayar.bukti.name.replace(/[^a-zA-Z0-9._-]/g, "_");
        buktiPath = `${currentBusiness.id}/${order.id}/${formBayar.bukti.lastModified}-${namaAman}`;
        const { error: uploadError } = await supabase.storage
          .from("bukti-pembayaran")
          .upload(buktiPath, formBayar.bukti, { upsert: false });

        if (uploadError) {
          throw uploadError;
        }
      }

      const args = {
        p_order_id: order.id,
        p_jenis: data.jenis,
        p_jumlah: rpcAmount(parseRupiah(data.jumlah)),
        p_kanal: data.kanal,
        ...(buktiPath ? { p_bukti_path: buktiPath } : {}),
      } as unknown as {
        p_order_id: string;
        p_jenis: string;
        p_jumlah: number;
        p_kanal: string;
        p_bukti_path?: string;
      };

      const hasil = await supabase.rpc("record_payment", args);

      if (hasil.error) {
        const pesan = pesanAksi(hasil.error, "Pembayaran gagal dicatat. Coba lagi.");
        if (hasil.error.message.includes("PEMBAYARAN_MELEBIHI_TOTAL")) {
          setGalatField({ jumlah: pesan });
        }
        setGalat(pesan);
        return false;
      }

      setFormBayar(formBayarAwal());
      await queryClient.invalidateQueries({ queryKey: ["orders"] });
      setInfo("Pembayaran dicatat.");
      return true;
    } catch (error) {
      setGalat(pesanAksi(error, "Pembayaran gagal dicatat. Coba lagi."));
      return false;
    } finally {
      setBusy(false);
    }
  }

  function kirimOrder() {
    setInfo("");
    setGalat("");
    setGalatField({});

    const hasilValidasi = completeOrderSchema.safeParse({
      order_id: order.id,
      kurir_nama: kirim.kurir_nama || undefined,
      nomor_resi: kirim.nomor_resi || undefined,
    });

    if (!hasilValidasi.success) {
      setGalatField(galatPengiriman(hasilValidasi.error));
      setGalat("Periksa kembali data pengiriman.");
      return;
    }

    const data = hasilValidasi.data;

    void jalankan(
      () =>
        supabase.rpc("ship_order", {
          p_order_id: data.order_id,
          ...(data.kurir_nama ? { p_kurir_nama: data.kurir_nama } : {}),
          ...(data.nomor_resi ? { p_nomor_resi: data.nomor_resi } : {}),
        }),
      "Order ditandai dikirim.",
    );
  }

  function terimaOrder() {
    void jalankan(
      () => supabase.rpc("receive_order", { p_order_id: order.id }),
      "Order ditandai diterima dan selesai.",
    );
  }

  function perbaruiResi() {
    setInfo("");
    setGalat("");
    setGalatField({});

    const hasilValidasi = setShippingSchema.safeParse({
      order_id: order.id,
      kurir: kirim.kurir_nama,
      resi: kirim.nomor_resi,
    });

    if (!hasilValidasi.success) {
      setGalatField(galatPengiriman(hasilValidasi.error));
      setGalat("Periksa kembali data pengiriman.");
      return;
    }

    const data = hasilValidasi.data;

    void jalankan(
      () =>
        supabase.rpc("set_shipping", {
          p_order_id: data.order_id,
          p_kurir: data.kurir,
          p_resi: data.resi,
        }),
      "Kurir dan resi diperbarui.",
    );
  }

  const opStep = langkahOperasional(order.status); // 1-4 | null (turunan, bukan state baru)
  const tahapLabels = ["Pesanan Masuk", "Siapkan & Kemas", "Kirim", "Selesai"] as const;
  const lanjut = (() => {
    // RPC kontekstual existing (pengikat arsitek-1) ? BUKAN advance generik.
    if (order.status === "DRAFT") return { label: "Periksa & konfirmasi", onClick: () => void jalankan(() => supabase.rpc("confirm_order", { p_order_id: order.id }), "Order dikonfirmasi."), disabled: busy, kind: "confirm" as const };
    if (bisaSiap) return { label: "Lanjut ke: Siapkan & Kemas", onClick: () => void jalankan(() => supabase.rpc("mark_ready", { p_order_id: order.id }), "Order siap dikirim."), disabled: busy, kind: "mark_ready" as const };
    if (bisaKirim && order.status === "SIAP_DIKIRIM") return { label: "Lanjut ke: Kirim", onClick: kirimOrder, disabled: busy, kind: "ship" as const };
    if (bisaTerima) return { label: "Lanjut ke: Selesai", onClick: terimaOrder, disabled: busy, kind: "receive" as const };
    return null;
  })();
  const tampilSticky = sisa > 0n && order.status !== "BATAL" && order.status !== "SELESAI";
  const dibuat = new Date(order.created_at);
  const jamDibuat = dibuat.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta" }) + " WIB";
  const tglDibuat = dibuat.toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Jakarta" }) + ", " + jamDibuat;

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-3xl flex-col gap-4 px-5 py-6 pb-28">
      <Link className="font-label-md font-semibold text-label-md text-primary" to="/orders">
        ← Daftar pesanan
      </Link>

      {/* D1 Header ringkas */}
      <Card className="relative overflow-hidden p-4" data-g8h="d1-header-card">
        <div className="pointer-events-none absolute -right-6 -top-6 size-24 rounded-full bg-primary-container/10" />
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-text-secondary">Detail Pesanan</p>
            <div className="mt-1 flex items-center gap-2">
              <h1 className="font-currency-display text-headline-sm text-on-surface tracking-tight">#{order.nomor}</h1>
              <button type="button" data-g8h="d1-salin-nomor" aria-label="Salin nomor pesanan" className="inline-flex size-7 items-center justify-center rounded-md text-text-secondary hover:bg-surface-container" onClick={() => void salinNomor()}>
                {tersalinNomor ? <Check className="size-3.5 text-status-success" /> : <Copy className="size-3.5" />}
              </button>
            </div>
            <p className="mt-1 flex items-center gap-1.5 text-[11px] text-text-secondary">
              <Clock className="size-3" /> {tglDibuat} · {Array.isArray(order.metode_bayar) ? order.metode_bayar.join(", ") : order.metode_bayar}
            </p>
          </div>
          <span data-g8h="d1-pill" className={
            "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 font-label-sm text-label-sm " +
            (sisa <= 0n
              ? "bg-emerald-50 text-status-success"
              : order.status === "BATAL"
                ? "bg-red-50 text-status-danger"
                : "bg-amber-50 text-status-warning")
          }>
            <span className={"size-1.5 rounded-full " + (sisa <= 0n ? "bg-status-success" : order.status === "BATAL" ? "bg-status-danger" : "bg-status-warning")} />
            {sisa <= 0n ? "Lunas" : order.status === "BATAL" ? "Dibatalkan" : order.sudah_dibayar > 0n ? "Menunggu Pelunasan" : "Belum Bayar"}
          </span>
        </div>
        <p className="mt-3 text-sm text-text-secondary">
          {order.nama_pelanggan} · {order.telepon_pelanggan}
        </p>
      </Card>

      {/* D2 Stepper */}
      <Card className="p-4">
        <div className="flex items-center justify-between gap-2">
          <p className="font-label-lg font-semibold text-label-lg text-on-surface">Alur pesanan</p>
          {stepper ? (
            <span data-g8h="d2-badge-langkah" className="inline-flex items-center rounded-full bg-amber-50 px-2.5 py-1 font-label-sm text-label-sm font-semibold text-status-warning">
              Langkah {stepper.filter((t) => t.status === "selesai").length + (stepper.some((t) => t.status === "aktif") ? 1 : 0)} dari {stepper.length}
            </span>
          ) : null}
        </div>
        {stepper ? (
          <ol className="mt-4 flex items-start justify-between gap-1">
            {stepper.map((tahap, idx) => {
              const selesai = tahap.status === "selesai";
              const aktif = tahap.status === "aktif";
              const ikon = [Package, Wallet, ShoppingBag, Truck, Check][idx] ?? Check;
              const Ikon = ikon;
              return (
                <li className="flex min-w-0 flex-1 flex-col items-center gap-1.5" key={tahap.kunci}>
                  <span
                    data-g8h={selesai ? "d2-dot-done" : aktif ? "d2-dot-active" : undefined}
                    className={
                      "flex w-7 h-7 items-center justify-center rounded-full " +
                      (selesai
                        ? "bg-primary-container text-on-primary shadow-xs"
                        : aktif
                          ? "bg-amber-500 text-on-primary shadow-md animate-bounce"
                          : "bg-surface-container text-text-secondary")
                    }
                  >
                    {selesai ? <Check className="size-4" /> : <Ikon className="size-4" />}
                  </span>
                  <span className={"text-center text-[11px] leading-tight " + (aktif ? "font-semibold text-status-warning" : selesai ? "font-medium text-on-surface" : "text-text-secondary")}>
                    {tahap.label}
                  </span>
                  <span className="text-center text-[10px] leading-tight text-text-secondary">
                    {tahap.detail ?? (selesai || aktif ? jamDibuat : "—" )}
                  </span>
                </li>
              );
            })}
          </ol>
        ) : (
          <p className="mt-2 font-body-sm text-body-sm text-text-secondary">
            {order.status === "BATAL" ? "Pesanan dibatalkan — alur kerja tidak berjalan." : "Konfirmasi pesanan untuk memulai alur kerja."}
          </p>
        )}
        {order.status === "DIKIRIM" || order.status === "SELESAI" ? (
          <p className="mt-2 font-body-sm text-body-sm text-text-secondary">Kurir: {order.kurir_nama ?? "-"} · Resi: {order.nomor_resi ?? "-"}</p>
        ) : null}
      </Card>

      {/* D3 Kelola Status Pesanan */}
      <Card className="overflow-hidden p-0" data-g8h="d3-panel">
        <div className="flex items-center justify-between gap-2 border-b border-border px-4 py-3">
          <div className="flex items-center gap-2">
            <span className="flex size-8 items-center justify-center rounded-full bg-surface-container text-primary"><ShoppingBag className="size-4" /></span>
            <p className="font-label-lg font-semibold text-label-lg text-on-surface">Kelola Status Pesanan</p>
          </div>
          {opStep ? <span className="rounded-md bg-surface-container px-2 py-1 text-[10px] font-semibold text-text-secondary">Step {opStep}/4</span> : null}
        </div>
        <div className="flex flex-col gap-4 p-4">
          {/* Pay pill = PEMILIH JENIS (A3) ? bukan transaksi. Status = label. */}
          <div>
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-text-secondary">Status Pembayaran</p>
            <div className="flex flex-wrap gap-2">
              {([
                { k: "DP" as const, label: "DP (50%)" },
                { k: "PELUNASAN" as const, label: "Pelunasan" },
                { k: "COD" as const, label: "COD" },
              ]).map((p) => {
                const aktif = pembayaran.jenis === p.k;
                return (
                  <button
                    key={p.k}
                    type="button"
                    data-g8h={aktif ? "d3-pill-aktif" : undefined}
                    className={"h-9 rounded-lg border px-2.5 font-label-sm text-label-sm font-semibold transition-colors " + (aktif ? "border-primary-container bg-secondary-container/60 text-primary" : "border-border bg-surface text-on-surface-variant hover:bg-surface-container-low")}
                    onClick={() => { setFormBayar((v) => ({ ...v, jenis: p.k, kanal: p.k === "COD" ? "COD" : v.kanal === "COD" ? "MANUAL" : v.kanal })); if (sisa > 0n && order.status !== "BATAL" && order.status !== "SELESAI") setModalLunas(true); }}
                  >
                    {p.label}
                  </button>
                );
              })}
              <span className={"inline-flex items-center rounded-lg px-3 text-[11px] font-semibold " + (sisa <= 0n ? "bg-emerald-50 text-status-success" : "bg-amber-50 text-status-warning")}>
                {sisa <= 0n ? "Lunas" : "Belum Lunas"}
              </span>
            </div>
            <p className="mt-1 text-[11px] text-text-secondary">Pill = pilih jenis pembayaran untuk dicatat (bukan mengubah status).</p>
          </div>

          {/* 4 tahap ber-lock (turunan status existing, bukan state baru) */}
          <div className="flex flex-col gap-2">
            {tahapLabels.map((label, idx) => {
              const stepN = (idx + 1) as 1|2|3|4;
              const aktif = opStep === stepN;
              const selesai = opStep !== null && stepN < opStep;
              const terkunci = opStep === null ? stepN !== 4 : stepN > opStep;
              return (
                <div key={label} data-g8h={aktif ? "d3-tahap-aktif" : undefined} className={"flex items-center justify-between gap-3 rounded-xl border px-3 py-3 " + (aktif ? "border-primary-container/30 bg-primary-container/5" : "border-border bg-surface") + (terkunci ? " opacity-60" : "")}>
                  <div className="flex items-center gap-3">
                    <span className={"flex size-8 items-center justify-center rounded-full text-xs font-bold " + (selesai ? "bg-primary-container text-white" : aktif ? "bg-primary-container text-white" : "bg-surface-container-high text-text-secondary")}>
                      {selesai ? <Check className="size-4" /> : terkunci ? <Lock className="size-3.5" /> : stepN}
                    </span>
                    <div>
                      <p className={"text-sm font-semibold " + (terkunci ? "text-text-secondary" : "text-on-surface")}>{stepN}. {label}</p>
                      <p className="text-[11px] text-text-secondary">{selesai ? "Selesai" : aktif ? "Tahap aktif" : "Terkunci"}</p>
                    </div>
                  </div>
                  <span className={"rounded-full px-2 py-0.5 text-[10px] font-semibold " + (aktif ? "bg-secondary-container text-on-secondary-container" : selesai ? "bg-emerald-50 text-status-success" : "bg-surface-container text-text-secondary")}>
                    {selesai ? "Selesai" : aktif ? "Aktif" : "Terkunci"}
                  </span>
                </div>
              );
            })}
          </div>

          {/* Kurir + resi (A2: input+datalist, teks bebas) */}
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="flex flex-col gap-1">
              <span className="text-[11px] font-semibold uppercase tracking-wide text-text-secondary">Kurir Pengiriman</span>
              <Input list="g8h-kurir" value={kirim.kurir_nama} onChange={(e) => setKirim((v) => ({ ...v, kurir_nama: e.target.value }))} placeholder="Pilih / ketik kurir" />
              <datalist id="g8h-kurir">
                {["J&T Express","SiCepat","AnterAja","POS Indonesia","Ninja Xpress","Shopee Express","Lion Parcel","JNE"].map((k) => <option key={k} value={k} />)}
              </datalist>
              <FieldError>{galatField.kurir_nama}</FieldError>
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-[11px] font-semibold uppercase tracking-wide text-text-secondary">Nomor Resi / Kode</span>
              <Input value={kirim.nomor_resi} onChange={(e) => setKirim((v) => ({ ...v, nomor_resi: e.target.value }))} placeholder="Contoh: JP123456789" />
              <FieldError>{galatField.nomor_resi}</FieldError>
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-2 border-t border-border pt-3">
            {lanjut ? (
              <Button type="button" data-g8h="d3-cta-lanjut" disabled={lanjut.disabled} onClick={lanjut.onClick} className="bg-primary-container text-white hover:bg-primary">
                {lanjut.label}
              </Button>
            ) : (
              <span className="text-sm text-text-secondary">{order.status === "BATAL" ? "Pesanan dibatalkan." : "Pesanan selesai."}</span>
            )}
            {order.status === "DIKIRIM" ? (
              <Button type="button" variant="secondary" size="sm" disabled={busy} onClick={perbaruiResi}>Simpan resi</Button>
            ) : null}
            {bisaGagalKirim ? (
              <Button type="button" variant="danger" size="sm" disabled={busy} onClick={() => void jalankan(() => supabase.rpc("gagal_kirim", { p_order_id: order.id }), "Kiriman gagal; jurnal dan stok dibalik.")}>Lapor gagal kirim</Button>
            ) : null}
            <div className="ml-auto" />
            {bisaBatal ? (
              <Button type="button" variant="ghost" disabled={busy} className="h-11 rounded-xl bg-error-container/50 px-3 font-label-md text-label-md font-semibold text-status-danger hover:bg-error-container" onClick={() => void jalankan(() => supabase.rpc("cancel_order", { p_order_id: order.id }), "Order dibatalkan.")}>Batalkan Pesanan</Button>
            ) : null}
          </div>
        </div>
      </Card>

      {/* D4 Pelanggan & Pengiriman */}
      <Card className="p-4">
        <p className="font-label-lg font-semibold text-label-lg text-on-surface">Pelanggan & Pengiriman</p>
        <div className="mt-3 flex items-start gap-3">
          <span data-g8h="d4-avatar" className="flex w-11 h-11 shrink-0 items-center justify-center rounded-full bg-secondary-container font-headline-sm text-headline-sm text-on-secondary-container">
            {inisial(order.nama_pelanggan)}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate font-label-lg font-semibold text-label-lg text-on-surface">{order.nama_pelanggan}</p>
            <p className="text-xs tabular-nums text-text-secondary">{order.telepon_pelanggan}</p>
          </div>
        </div>
        <div className="mt-3 flex flex-wrap gap-2 no-print">
          {nomorWa ? (
            <a data-g8h="d4-wa" className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-emerald-50 px-3 font-label-md text-label-md text-status-success transition-colors hover:bg-emerald-100" href={`https://wa.me/${nomorWa}`} rel="noopener noreferrer" target="_blank">
              <MessageCircle aria-hidden="true" className="size-3.5" /> WhatsApp
            </a>
          ) : null}
          {order.telepon_pelanggan.trim() ? (
            <a className="inline-flex min-h-9 items-center justify-center gap-1.5 rounded-lg bg-surface-container px-3 font-label-md text-label-md text-on-surface-variant" href={`tel:${order.telepon_pelanggan.replace(/[^d+]/g, "")}`}>
              <Phone aria-hidden="true" className="size-3.5" /> Telepon
            </a>
          ) : null}
        </div>
        <div className="mt-1 flex flex-col gap-space-sm rounded-lg bg-background p-space-md" data-g8h="d4-alamat">
          <div className="flex items-start gap-2">
            <MapPin className="mt-0.5 size-4 shrink-0 text-text-secondary" />
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-semibold text-text-secondary">Alamat Pengiriman</p>
              <p className="mt-0.5 text-sm text-on-surface">{order.alamat_pelanggan || "—"}</p>
            </div>
            {order.alamat_pelanggan ? (
              <button className="no-print shrink-0 text-[11px] font-semibold text-primary" type="button" onClick={() => void salinAlamat()}>{tersalinAlamat ? "Tersalin ✓" : "Salin"}</button>
            ) : null}
          </div>
        </div>
        <div className="mt-2 flex items-center justify-between gap-2 border-t border-border pt-2 text-sm">
          <span className="flex items-center gap-1.5 text-text-secondary"><Truck className="size-4" /> {order.kurir_nama || "— Kurir belum diisi"}</span>
          <span className="font-semibold tabular-nums text-on-surface">Ongkir {formatRupiah(order.ongkir)}</span>
        </div>
      </Card>

      {order.share_token ? <KartuBagikanBuyer order={order} /> : null}
      {order.laporan.length > 0 ? <KartuLaporanBayar order={order} /> : null}

      {/* D5 Item pesanan */}
      <Card className="p-4">
        <div className="flex items-center justify-between gap-2">
          <p className="font-label-lg font-semibold text-label-lg text-on-surface">Item Pesanan ({order.items.length} produk)</p>
          <span data-g8h="d5-badge-stok" className="inline-flex items-center rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-semibold text-status-success">Stok Berkurang Otomatis</span>
        </div>
        <div className="mt-3 flex flex-col divide-y divide-border">
          {order.items.map((item) => {
            const produk = products.data?.find((p) => p.id === item.product_id);
            const nama = item.nama_produk ?? produk?.nama ?? "Produk";
            return (
              <div key={item.id} className="flex items-start gap-3 py-3 first:pt-0 last:pb-0">
                {item.foto_paths[0] ? (
                  <img data-g8h="d5-foto" alt={nama} className="size-16 shrink-0 rounded-lg object-cover" src={urlGambarPublik(item.foto_paths[0])} />
                ) : (
                  <span data-g8h="d5-foto" className="flex size-16 shrink-0 items-center justify-center rounded-xl bg-surface-container text-text-secondary"><ImageIcon aria-hidden="true" className="size-5" /></span>
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-on-surface">{nama}</p>
                  <p className="mt-0.5 text-xs text-text-secondary">{formatRupiah(item.harga_satuan)} / item ? {item.qty}</p>
                  <span data-g8h="d5-chip-varian" className="mt-1 inline-flex rounded-md bg-surface-container px-2 py-0.5 text-[10px] font-medium text-on-surface-variant">Qty {item.qty}</span>
                  {item.saldo_stok !== null ? <p className="mt-1 text-[11px] text-text-secondary">Sisa stok: {item.saldo_stok.toString()}</p> : null}
                </div>
                <span className="shrink-0 text-sm font-semibold tabular-nums text-on-surface">{formatRupiah(item.subtotal)}</span>
              </div>
            );
          })}
        </div>
      </Card>

      {/* D6 Rincian Finansial & Audit */}
      <Card className="p-4">
        <p className="font-label-lg font-semibold text-label-lg text-on-surface">Rincian Finansial & Audit</p>
        <div className="mt-3 flex flex-col gap-2 text-sm">
          <div className="flex justify-between text-text-secondary"><span>Subtotal Produk ({order.items.length} item)</span><span className="tabular-nums">{formatRupiah(order.total - order.ongkir)}</span></div>
          <div className="flex justify-between text-text-secondary"><span>Ongkos Kirim ({order.kurir_nama || "—"} )</span><span className="tabular-nums">{formatRupiah(order.ongkir)}</span></div>
          <div className="pt-2 flex justify-between items-center font-headline-sm text-headline-sm text-on-surface"><span>Total Tagihan</span><span data-g8h="d6-total" className="tabular-nums text-primary-container">{formatRupiah(order.total)}</span></div>
          <div className="flex justify-between text-text-secondary"><span>Sudah dibayar</span><span className="tabular-nums">{formatRupiah(order.sudah_dibayar)}</span></div>
          <div className="flex justify-between font-semibold text-on-surface"><span>Sisa</span><span className="tabular-nums">{formatRupiah(sisa)}</span></div>
        </div>
        <div data-g8h="d6-audit" className="mt-4 rounded-xl bg-surface-container-low p-3">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-text-secondary">Audit Trail</p>
          {order.payments.length === 0 ? (
            <p className="mt-2 text-xs text-text-secondary">Belum ada pembayaran dicatat.</p>
          ) : (
            <div className="mt-2 flex flex-col gap-2">
              {order.payments.map((payment) => (
                <div key={payment.id} className="flex items-start justify-between gap-2 text-sm">
                  <div>
                    <p className="font-medium text-on-surface">{payment.jenis} · {payment.kanal}</p>
                    <p className="text-[11px] text-text-secondary">{new Date(payment.created_at).toLocaleString("id-ID")}</p>
                    {payment.bukti_path ? <BuktiPembayaran path={payment.bukti_path} /> : null}
                  </div>
                  <span className="shrink-0 font-semibold tabular-nums text-on-surface">{formatRupiah(payment.jumlah)}</span>
                </div>
              ))}
            </div>
          )}
        </div>
        <div className="mt-3 flex flex-wrap gap-2 no-print">
          {order.share_token ? (
            <Button size="sm" variant="secondary" onClick={() => { void navigator.clipboard.writeText(window.location.origin + "/t/" + order.share_token).then(() => { setInfo("Link pembeli disalin."); setTimeout(() => setInfo(""), 2000); }).catch(() => setGalat("Link belum bisa disalin.")); }}>Salin Link Pembeli</Button>
          ) : null}
          <Button size="sm" variant="secondary" onClick={() => { const t = templateUpdateWa({ status: order.status, nomor: order.nomor, shareToken: order.share_token, total: order.total, sudahDibayar: order.sudah_dibayar, kurirNama: order.kurir_nama, nomorResi: order.nomor_resi, adaLaporanPending: order.adaLaporanPending }, window.location.origin); window.open("https://wa.me/?text=" + encodeURIComponent(t), "_blank"); }}>Bagikan Ringkasan WA</Button>
          <Button size="sm" variant="secondary" onClick={() => window.print()}><Printer aria-hidden="true" className="size-3.5" /> Cetak nota</Button>
        </div>
      </Card>

      {/* D7 Callout piutang */}
      {sisa > 0n && order.status !== "BATAL" ? (
        <Card className="no-print flex flex-col gap-1.5 rounded-xl bg-amber-50 p-space-md" data-g8h="d7-callout">
          <div className="flex items-start gap-3">
            <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full bg-amber-100 text-status-warning"><AlertTriangle className="size-4" /></span>
            <div className="flex-1">
              <p className="font-label-lg font-semibold text-label-lg text-status-warning">Sisa Tagihan Belum Lunas</p>
              <p className="mt-1 text-sm text-text-secondary">Pelanggan masih memiliki kewajiban pembayaran sebesar:</p>
              <p data-g8h="d7-angka" className="mt-1 text-2xl font-bold tabular-nums text-status-warning">{formatRupiah(sisa)}</p>
              <p className="mt-1 text-[11px] text-text-secondary">Tagih via WhatsApp atau catat pelunasan setelah dana masuk.</p>
            </div>
          </div>
        </Card>
      ) : null}

      {info ? <p className="font-body-md font-medium text-body-md text-status-success">{info}</p> : null}
      {galat ? <p role="alert" className="font-body-md font-medium text-body-md text-status-danger">{galat}</p> : null}
      <p className="font-body-sm text-body-sm text-text-secondary no-print">Jurnal otomatis aktif; kiriman gagal dibatalkan lewat reversi.</p>

      {/* D8 Sticky action bar (bersyarat + no-print) */}
      {tampilSticky ? (
        <div data-g8h="d8-sticky" className="no-print fixed bottom-0 left-0 right-0 z-40 bg-surface/95 p-space-md shadow-[0_-4px_20px_rgba(0,0,0,0.08)] backdrop-blur-lg">
          <div className="mx-auto flex w-full max-w-3xl items-center gap-2">
            {nomorWa ? (
              <a data-g8h="d8-tagih-wa" className="inline-flex h-12 flex-1 items-center justify-center gap-1.5 rounded-xl bg-secondary-container text-on-secondary-container font-label-lg text-label-lg shadow-sm transition-all hover:bg-secondary-fixed-dim active:scale-95" href={`https://wa.me/${nomorWa}?text=${encodeURIComponent(templateUpdateWa({ status: order.status, nomor: order.nomor, shareToken: order.share_token, total: order.total, sudahDibayar: order.sudah_dibayar, kurirNama: order.kurir_nama, nomorResi: order.nomor_resi, adaLaporanPending: order.adaLaporanPending }, window.location.origin))}`} rel="noopener noreferrer" target="_blank">
                <Send className="size-4" /> Tagih via WA
              </a>
            ) : null}
            <button type="button" data-g8h="d8-catat-lunas" className="inline-flex h-12 flex-[1.4] items-center justify-center gap-2 rounded-xl bg-primary-container px-4 font-label-lg font-semibold text-label-lg text-on-primary shadow-md transition-all hover:bg-primary active:scale-[0.99]" onClick={() => { setFormBayar((v)=>({ ...v, jenis: sisa>0n && order.sudah_dibayar>0n ? "PELUNASAN" : v.jenis, jumlah: String(sisa) })); setModalLunas(true); }}>
              <Wallet className="size-4" /> Catat Lunas
            </button>
          </div>
        </div>
      ) : null}

      {/* D9 Modal pelunasan (bottom-sheet) ? form existing, ref DIBUANG */}
      {modalLunas && sisa > 0n && order.status !== "BATAL" && order.status !== "SELESAI" ? (
        <div className="fixed inset-0 z-[60] flex items-end justify-center bg-black/40 p-0 sm:items-center sm:p-4" role="dialog" aria-modal="true" onClick={(e) => { if (e.target === e.currentTarget) setModalLunas(false); }} onKeyDown={(e) => { if (e.key === "Escape") setModalLunas(false); }}>
          <div data-g8h="d9-sheet" className="w-full max-w-lg rounded-t-2xl bg-surface p-5 shadow-xl sm:rounded-2xl">
            <div className="mb-4 flex items-center justify-between">
              <p className="font-label-lg font-semibold text-label-lg text-on-surface">Catat Pelunasan</p>
              <button type="button" className="text-sm text-text-secondary" onClick={() => setModalLunas(false)}>Tutup</button>
            </div>
            <div data-g8h="d9-sisa-panel" className="mb-4 flex items-center justify-between gap-3 rounded-xl bg-surface-container-low p-3">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wide text-text-secondary">Sisa Tagihan</p>
                <p className="text-xl font-bold tabular-nums text-on-surface">{formatRupiah(sisa)}</p>
              </div>
              <span data-g8h="d9-badge-pelunasan" className="rounded-full bg-amber-50 px-2.5 py-1 font-label-sm text-label-sm font-semibold text-status-warning">Pelunasan Akhir</span>
            </div>
            <div className="flex flex-col gap-3">
              <div className="grid gap-2 sm:grid-cols-2">
                <label className="flex flex-col gap-1">
                  <span className="font-label-md font-semibold text-label-md text-text-secondary">Jenis</span>
                  <Select value={formBayar.jenis} onChange={(e) => setFormBayar((v) => ({ ...v, jenis: e.target.value as PaymentJenis }))}>
                    {(["DP","PELUNASAN","COD"] as PaymentJenis[]).map((j) => <option key={j} value={j}>{j}</option>)}
                  </Select>
                </label>
                <label className="flex flex-col gap-1">
                  <span className="font-label-md font-semibold text-label-md text-text-secondary">Kanal</span>
                  <Select value={formBayar.kanal} onChange={(e) => setFormBayar((v) => ({ ...v, kanal: e.target.value as PaymentKanal }))}>
                    {KANAL_OPSI.map((k) => <option key={k} value={k}>{k}</option>)}
                  </Select>
                </label>
              </div>
              <label className="flex flex-col gap-1">
                <span className="font-label-md font-semibold text-label-md text-text-secondary">Nominal</span>
                <Input inputMode="numeric" placeholder={String(sisa)} value={formBayar.jumlah} onChange={(e) => setFormBayar((v) => ({ ...v, jumlah: e.target.value }))} />
                <FieldError>{galatField.jumlah}</FieldError>
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label-md font-semibold text-label-md text-text-secondary">Bukti pembayaran (opsional)</span>
                <Input type="file" accept="image/*,application/pdf" onChange={(e) => setFormBayar((v) => ({ ...v, bukti: e.target.files?.[0] ?? null }))} />
              </label>
              <div className="flex gap-2 pt-1">
                <Button type="button" variant="secondary" className="flex-1" onClick={() => setModalLunas(false)}>Batal</Button>
                <Button type="button" className="flex-1" disabled={busy} onClick={() => void (async () => { const ok = await catatBayar(); if (ok) setModalLunas(false); })()}>Konfirmasi Pembayaran</Button>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </main>
  );
}
