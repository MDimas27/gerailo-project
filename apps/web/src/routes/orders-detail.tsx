import { useState } from "react";
import { Link, Navigate, useParams } from "react-router";
import { useQueryClient } from "@tanstack/react-query";
import {
  ImageIcon,
  MessageCircle,
  Phone,
  Printer,
  Send,
} from "lucide-react";

import {
  completeOrderSchema,
  formatRupiah,
  moneySubtract,
  parseRupiah,
  recordPaymentSchema,
  setShippingSchema,
  tautanLacak,
  templateUpdateWa,
  type PaymentKanal,
  type PaymentJenis,
} from "@gerailo/shared";

import { Badge } from "@/components/ui/badge";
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
import { pembayaranEfektif, ringkasOrder } from "@/lib/order-presentation";
import { rpcAmount } from "@/lib/rpc-amount";
import { supabase } from "@/lib/supabase";

const JENIS_OPSI: PaymentJenis[] = ["DP", "PELUNASAN", "COD"];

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
  const depan = bagian[0]?.[0] ?? "?";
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
  const ringkasan = ringkasOrder({
    status: order.status,
    sisa,
    sudah_dibayar: order.sudah_dibayar,
    metode_bayar: order.metode_bayar,
  });
  const aksi = ringkasan.aksi;
  const stepper = stepperSellerDetail({
    status: order.status,
    sudah_dibayar: order.sudah_dibayar,
    sisa,
  });
  const nomorWa = nomorWhatsApp(order.telepon_pelanggan);
  const lacak = tautanLacak(order.kurir_nama, order.nomor_resi);

  async function salinAlamat() {
    const alamat = order.alamat_pelanggan ?? "";

    if (!alamat) {
      return;
    }

    try {
      await navigator.clipboard.writeText(alamat);
      setTersalinAlamat(true);
      setTimeout(() => setTersalinAlamat(false), 2000);
    } catch {
      setGalat("Alamat belum bisa disalin — salin manual.");
    }
  }
  const bisaBayar = aksi.kind === "BAYAR";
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
  const modeCod = bisaBayar && pembayaran.jenis === "COD";
  const modePelunasan = bisaBayar && pembayaran.jenis === "PELUNASAN";
  const jenisEfektif: PaymentJenis = pembayaran.jenis;
  const kanalEfektif: PaymentKanal = pembayaran.kanal;
  const jenisOpsi: PaymentJenis[] =
    modeCod || modePelunasan ? [] : JENIS_OPSI.filter((jenis) => jenis !== "COD");
  const kanalOpsi: PaymentKanal[] = modeCod
    ? []
    : KANAL_OPSI.filter((kanal) => kanal !== "COD");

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

  async function catatBayar() {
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
        return;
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
        return;
      }

      setFormBayar(formBayarAwal());
      await queryClient.invalidateQueries({ queryKey: ["orders"] });
      setInfo("Pembayaran dicatat.");
    } catch (error) {
      setGalat(pesanAksi(error, "Pembayaran gagal dicatat. Coba lagi."));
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

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-3xl flex-col gap-5 px-5 py-8">
      <div className="flex flex-col gap-1">
        <Link className="font-label-md font-semibold text-label-md text-primary" to="/orders">
          ← Daftar pesanan
        </Link>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex min-w-0 flex-col gap-1">
            <h1 className="font-headline-md font-semibold tabular-nums text-headline-md text-on-surface">{order.nomor}</h1>
            <p className="font-body-sm text-body-sm text-text-secondary">
              {new Date(order.created_at).toLocaleString("id-ID")}
              {Array.isArray(order.metode_bayar)
                ? ` · ${order.metode_bayar.join(", ")}`
                : ` · ${order.metode_bayar}`}
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            <Badge
              variant={
                order.status === "SELESAI"
                  ? "success"
                  : order.status === "BATAL"
                    ? "danger"
                    : "warning"
              }
              className="font-label-sm text-label-sm"
            >
              {ringkasan.label}
            </Badge>
            <Badge variant={ringkasan.pembayaran === "Lunas" ? "success" : "neutral"} className="font-label-sm text-label-sm">
              {ringkasan.pembayaran}
            </Badge>
          </div>
        </div>
        <p className="font-body-md text-body-md text-text-secondary">
          {order.nama_pelanggan} · {order.telepon_pelanggan}
        </p>
      </div>

      <Card className="flex flex-col gap-3 p-4">
        <div className="flex items-center justify-between gap-2">
          <p className="font-label-lg font-semibold text-label-lg text-on-surface">Alur pesanan</p>
          {stepper ? (
            <span className="text-[11px] font-medium text-text-secondary">
              {stepper.filter((tahap) => tahap.status === "selesai").length}/
              {stepper.length} selesai
            </span>
          ) : null}
        </div>
        {stepper ? (
          <ol className="flex items-start justify-between gap-1">
            {stepper.map((tahap) => {
              const selesai = tahap.status === "selesai";
              const aktif = tahap.status === "aktif";

              return (
                <li
                  className="flex min-w-0 flex-1 flex-col items-center gap-1"
                  key={tahap.kunci}
                >
                  <span
                    className={
                      "flex size-6 items-center justify-center rounded-full text-[11px] font-bold " +
                      (selesai
                        ? "bg-primary-container text-on-primary"
                        : aktif
                          ? "bg-primary-container text-on-primary ring-2 ring-on-primary/20"
                          : "bg-surface-container text-text-secondary")
                    }
                  >
                    {selesai ? "✓" : <span className="size-1.5 rounded-full bg-current" />}
                  </span>
                  <span
                    className={
                      "text-center text-[10px] leading-tight " +
                      (aktif
                        ? "font-semibold text-status-warning"
                        : selesai
                          ? "font-medium text-on-surface"
                          : "text-text-secondary")
                    }
                  >
                    {tahap.label}
                  </span>
                  {tahap.detail ? (
                    <span className="text-center text-[10px] leading-tight text-text-secondary">
                      {tahap.detail}
                    </span>
                  ) : null}
                </li>
              );
            })}
          </ol>
        ) : (
          <p className="font-body-sm text-body-sm text-text-secondary">
            {order.status === "BATAL"
              ? "Pesanan dibatalkan — alur kerja tidak berjalan."
              : "Konfirmasi pesanan untuk memulai alur kerja."}
          </p>
        )}
        {order.status === "DIKIRIM" || order.status === "SELESAI" ? (
          <p className="font-body-sm text-body-sm text-text-secondary">
            Kurir: {order.kurir_nama ?? "-"} · Resi: {order.nomor_resi ?? "-"}
          </p>
        ) : null}
      </Card>

      <Card className="flex flex-col gap-3 p-4">
        <div className="flex items-center gap-2">
          <span className="flex size-10 items-center justify-center rounded-full bg-secondary-container font-body-md font-semibold text-body-md text-primary">
            {inisial(order.nama_pelanggan)}
          </span>
          <div className="min-w-0">
            <p className="truncate font-label-lg font-semibold text-label-lg text-on-surface">
              {order.nama_pelanggan}
            </p>
            <p className="text-xs tabular-nums text-text-secondary">
              {order.telepon_pelanggan}
            </p>
          </div>
        </div>
        {order.alamat_pelanggan ? (
          <div className="flex items-start justify-between gap-2 rounded-xl bg-surface-container-low p-2">
            <p className="min-w-0 flex-1 text-xs text-on-surface">{order.alamat_pelanggan}</p>
            <button
              className="no-print shrink-0 text-[11px] font-semibold text-primary"
              type="button"
              onClick={() => void salinAlamat()}
            >
              {tersalinAlamat ? "Tersalin ✓" : "Salin"}
            </button>
          </div>
        ) : null}
        <div className="no-print grid grid-cols-2 gap-2">
          {nomorWa ? (
            <a
              className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl bg-secondary-container px-3 font-label-md font-semibold text-label-md text-primary"
              href={`https://wa.me/${nomorWa}`}
              rel="noopener noreferrer"
              target="_blank"
            >
              <MessageCircle aria-hidden="true" className="size-3.5" />
              Chat WA
            </a>
          ) : null}
          {order.telepon_pelanggan.trim() ? (
            <a
              className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl bg-surface-container px-3 font-label-md text-label-md text-on-surface-variant"
              href={`tel:${order.telepon_pelanggan.replace(/[^\d+]/g, "")}`}
            >
              <Phone aria-hidden="true" className="size-3.5" />
              Telepon
            </a>
          ) : null}
        </div>
      </Card>

      {order.share_token ? <KartuBagikanBuyer order={order} /> : null}

      {order.laporan.length > 0 ? (
        <KartuLaporanBayar order={order} />
      ) : null}

      <Card className="flex flex-col gap-3 p-4">
        <p className="font-label-lg font-semibold text-label-lg text-on-surface">Item pesanan</p>
        {order.items.map((item) => {
          const produk = products.data?.find((product) => product.id === item.product_id);
          const nama = item.nama_produk ?? produk?.nama ?? "Produk";

          return (
            <div key={item.id} className="flex items-start gap-3">
              {item.foto_paths[0] ? (
                <img
                  alt={nama}
                  className="size-14 shrink-0 rounded-lg object-cover"
                  src={urlGambarPublik(item.foto_paths[0])}
                />
              ) : (
                <span className="flex size-14 shrink-0 items-center justify-center rounded-xl bg-surface-container text-text-secondary">
                  <ImageIcon aria-hidden="true" className="size-5" />
                </span>
              )}
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-on-surface">
                  {nama} × {item.qty}
                </p>
                <p className="text-xs tabular-nums text-text-secondary">
                  {formatRupiah(item.harga_satuan)} / item
                  {item.saldo_stok !== null
                    ? ` · Sisa stok: ${item.saldo_stok.toString()}`
                    : ""}
                </p>
              </div>
              <span className="shrink-0 text-sm font-semibold tabular-nums text-on-surface">
                {formatRupiah(item.subtotal)}
              </span>
            </div>
          );
        })}
        <div className="mt-1 border-t border-border pt-2 text-sm">
          <div className="flex justify-between text-text-secondary">
            <span>Ongkir</span>
            <span className="tabular-nums">{formatRupiah(order.ongkir)}</span>
          </div>
          <div className="flex justify-between font-semibold text-on-surface">
            <span>Total</span>
            <span className="tabular-nums">{formatRupiah(order.total)}</span>
          </div>
          <div className="flex justify-between text-text-secondary">
            <span>Sudah dibayar</span>
            <span className="tabular-nums">{formatRupiah(order.sudah_dibayar)}</span>
          </div>
          <div className="flex justify-between font-semibold text-primary">
            <span>Sisa</span>
            <span className="tabular-nums">{formatRupiah(sisa)}</span>
          </div>
        </div>
        <div className="no-print flex flex-wrap gap-2">
          {lacak ? (
            <a
              className="inline-flex min-h-10 items-center justify-center rounded-xl bg-surface-container px-3 font-label-md text-label-md text-on-surface-variant"
              href={lacak}
              rel="noopener noreferrer"
              target="_blank"
            >
              Lacak paket
            </a>
          ) : null}
          <Button
            size="sm"
            type="button"
            variant="secondary"
            onClick={() => window.print()}
          >
            <Printer aria-hidden="true" className="size-3.5" />
            Cetak nota
          </Button>
        </div>
      </Card>

      {sisa > 0n && order.status !== "BATAL" ? (
        <Card className="flex flex-col gap-1 border-status-warning/40 bg-status-warning/10 p-4">
          <div className="flex items-center justify-between gap-2">
            <p className="font-label-lg font-semibold text-label-lg text-status-warning">
              Sisa tagihan (piutang)
            </p>
            <p className="text-lg font-bold tabular-nums text-status-warning">
              {formatRupiah(sisa)}
            </p>
          </div>
          <p className="font-body-sm text-body-sm text-text-secondary">
            Tagih via WhatsApp atau catat pelunasan setelah dana masuk.
          </p>
        </Card>
      ) : null}

      <Card className="flex flex-col gap-2 p-4">
        <p className="font-label-lg font-semibold text-label-lg text-on-surface">Riwayat pembayaran</p>
        {order.payments.length === 0 ? (
          <p className="font-body-sm text-body-sm text-text-secondary">Belum ada pembayaran dicatat.</p>
        ) : null}
        {order.payments.map((payment) => (
          <div key={payment.id} className="flex flex-col gap-0.5 border-b border-border pb-2 last:border-0 last:pb-0">
            <div className="flex justify-between gap-2 text-sm">
              <span className="font-semibold text-on-surface">{payment.jenis}</span>
              <span className="tabular-nums text-on-surface">{formatRupiah(payment.jumlah)}</span>
            </div>
            <p className="font-body-sm text-body-sm text-text-secondary">
              {payment.kanal} · {new Date(payment.created_at).toLocaleString("id-ID")}
            </p>
            {payment.bukti_path ? (
              <BuktiPembayaran path={payment.bukti_path} />
            ) : null}
          </div>
        ))}
      </Card>

      <Card className="flex flex-col gap-2 border-primary p-4">
        <p className="font-label-md font-semibold text-label-md text-primary">Langkah berikutnya</p>
        <p className="font-label-lg font-semibold text-label-lg text-on-surface">{aksi.label}</p>
        <p className="font-body-sm text-body-sm text-text-secondary">{aksi.bantuan}</p>
        {order.status === "DIKIRIM" && sisa > 0n ? (
          <p className="font-label-md font-semibold text-label-md text-status-danger">
            Masih ada sisa {formatRupiah(sisa)} - catat pelunasan dulu.
          </p>
        ) : null}
        {sisa > 0n && nomorWa && order.status !== "BATAL" ? (
          <a
            className="no-print inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl bg-secondary-container px-3 font-label-md font-semibold text-label-md text-primary"
            href={`https://wa.me/${nomorWa}?text=${encodeURIComponent(
              templateUpdateWa(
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
              ),
            )}`}
            rel="noopener noreferrer"
            target="_blank"
          >
            <Send aria-hidden="true" className="size-3.5" />
            Tagih via WA
          </a>
        ) : null}
      </Card>

      {aksi.kind === "KONFIRMASI" ? (
        <Card className="flex flex-col gap-3 p-4">
          <p className="font-label-lg font-semibold text-label-lg text-on-surface">Periksa pesanan</p>
          <p className="font-body-sm text-body-sm text-text-secondary">
            Pastikan produk, harga, alamat, dan estimasi pengerjaan sudah sesuai
            sebelum menyetujui pesanan ini.
          </p>
          <Button
            type="button"
            disabled={busy}
            onClick={() =>
              void jalankan(
                () =>
                  supabase.rpc("confirm_order", {
                    p_order_id: order.id,
                  }),
                "Order dikonfirmasi.",
              )
            }
          >
            Periksa & konfirmasi
          </Button>
        </Card>
      ) : null}

      {bisaBayar ? (
        <Card className="flex flex-col gap-3 p-4">
          <p className="font-label-lg font-semibold text-label-lg text-on-surface">{aksi.label}</p>
          <p className="font-body-sm text-body-sm text-text-secondary">
            Total {formatRupiah(order.total)} · sudah dibayar{" "}
            {formatRupiah(order.sudah_dibayar)} · sisa {formatRupiah(sisa)}.
          </p>
          {order.status === "DIKIRIM" && sisa > 0n ? (
            <p className="text-xs text-status-danger">
              Masih ada sisa {formatRupiah(sisa)} — catat pelunasan dulu.
            </p>
          ) : null}
          {modeCod || modePelunasan ? (
            <div className="grid gap-2 sm:grid-cols-2">
              <p className="font-body-sm text-body-sm text-text-secondary">
                Jenis: <span className="font-semibold text-on-surface">{jenisEfektif}</span>
              </p>
              <p className="font-body-sm text-body-sm text-text-secondary">
                Kanal: <span className="font-semibold text-on-surface">{kanalEfektif}</span>
              </p>
            </div>
          ) : (
            <div className="grid gap-2 sm:grid-cols-2">
              <label className="flex flex-col gap-1">
                <span className="font-label-md font-semibold text-label-md text-text-secondary">Jenis</span>
                <Select
                  value={formBayar.jenis}
                  onChange={(event) =>
                    setFormBayar((value) => ({
                      ...value,
                      jenis: event.target.value as PaymentJenis,
                    }))
                  }
                >
                  {jenisOpsi.map((jenis) => (
                    <option key={jenis} value={jenis}>
                      {jenis}
                    </option>
                  ))}
                </Select>
                <FieldError>{galatField.jenis}</FieldError>
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label-md font-semibold text-label-md text-text-secondary">Kanal</span>
                <Select
                  value={formBayar.kanal}
                  onChange={(event) =>
                    setFormBayar((value) => ({
                      ...value,
                      kanal: event.target.value as PaymentKanal,
                    }))
                  }
                >
                  {kanalOpsi.map((kanal) => (
                    <option key={kanal} value={kanal}>
                      {kanal}
                    </option>
                  ))}
                </Select>
                <FieldError>{galatField.kanal}</FieldError>
              </label>
            </div>
          )}
          <label className="flex flex-col gap-1">
            <span className="font-label-md font-semibold text-label-md text-text-secondary">Nominal</span>
            <Input
              inputMode="numeric"
              placeholder="0"
              value={formBayar.jumlah}
              onChange={(event) =>
                setFormBayar((value) => ({ ...value, jumlah: event.target.value }))
              }
            />
            <FieldError>{galatField.jumlah}</FieldError>
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-label-md font-semibold text-label-md text-text-secondary">
              Bukti pembayaran (opsional, privat)
            </span>
            <Input
              type="file"
              accept="image/*,application/pdf"
              onChange={(event) =>
                setFormBayar((value) => ({
                  ...value,
                  bukti: event.target.files?.[0] ?? null,
                }))
              }
            />
          </label>
          <Button type="button" disabled={busy} onClick={() => void catatBayar()}>
            {aksi.label}
          </Button>
          <div className="flex flex-wrap gap-2">
            {bisaSiap ? (
              <Button
                type="button"
                variant="secondary"
                size="sm"
                disabled={busy}
                onClick={() =>
                  void jalankan(
                    () =>
                      supabase.rpc("mark_ready", {
                        p_order_id: order.id,
                        }),
                    "Order siap dikirim.",
                  )
                }
              >
                Tandai siap dikirim
              </Button>
            ) : null}

          </div>
        </Card>
      ) : null}

      {aksi.kind === "SIAP_DIKIRIM" ? (
        <Card className="flex flex-col gap-3 p-4">
          <p className="font-label-lg font-semibold text-label-lg text-on-surface">{aksi.label}</p>
          <p className="font-body-sm text-body-sm text-text-secondary">{aksi.bantuan}</p>
          <Button
            type="button"
            disabled={busy}
            onClick={() =>
              void jalankan(
                () =>
                  supabase.rpc("mark_ready", {
                    p_order_id: order.id,
                  }),
                "Order siap dikirim.",
              )
            }
          >
            Tandai siap dikirim
          </Button>
        </Card>
      ) : null}

      {aksi.kind === "KIRIM" || order.status === "DIKIRIM" || bisaKirim ? (
        <Card className="flex flex-col gap-3 p-4">
          <p className="font-label-lg font-semibold text-label-lg text-on-surface">
            {order.status === "DIKIRIM" ? "Pengiriman" : "Kirim pesanan"}
          </p>
          <p className="font-body-sm text-body-sm text-text-secondary">
            {order.status === "DIKIRIM"
              ? "Perbarui kurir/resi bila perlu."
              : "Isi kurir dan nomor resi agar pembeli bisa melacak. Kosongkan bila diantar sendiri."}
          </p>
          <div className="grid gap-2 sm:grid-cols-2">
            <label className="flex flex-col gap-1">
              <span className="font-label-md font-semibold text-label-md text-text-secondary">Kurir</span>
              <Input
                value={kirim.kurir_nama}
                onChange={(event) =>
                  setKirim((value) => ({ ...value, kurir_nama: event.target.value }))
                }
              />
              <FieldError>{galatField.kurir_nama}</FieldError>
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label-md font-semibold text-label-md text-text-secondary">Nomor resi</span>
              <Input
                value={kirim.nomor_resi}
                onChange={(event) =>
                  setKirim((value) => ({ ...value, nomor_resi: event.target.value }))
                }
              />
              <FieldError>{galatField.nomor_resi}</FieldError>
            </label>
          </div>
          {order.status === "DIKIRIM" && sisa > 0n ? (
            <p className="text-xs text-status-danger">
              Masih ada sisa {formatRupiah(sisa)} — catat pelunasan dulu.
            </p>
          ) : null}
          <div className="flex flex-wrap gap-2">
            {order.status === "DIKIRIM" ? (
              <Button
                type="button"
                variant="secondary"
                size="sm"
                disabled={busy}
                onClick={perbaruiResi}
              >
                Simpan resi
              </Button>
            ) : (
              <Button type="button" disabled={busy} onClick={kirimOrder}>
                Tandai dikirim
              </Button>
            )}
            {bisaTerima ? (
              <Button type="button" disabled={busy} onClick={terimaOrder}>
                Tandai diterima/selesai
              </Button>
            ) : null}
            {bisaGagalKirim ? (
              <Button
                type="button"
                variant="danger"
                size="sm"
                disabled={busy}
                onClick={() =>
                  void jalankan(
                    () =>
                      supabase.rpc("gagal_kirim", {
                        p_order_id: order.id,
                      }),
                    "Kiriman gagal; jurnal dan stok dibalik.",
                  )
                }
              >
                Lapor gagal kirim
              </Button>
            ) : null}
          </div>
        </Card>
      ) : null}

      {bisaBatal ? (
        <div>
          <Button
            type="button"
            variant="danger"
            size="sm"
            disabled={busy}
            onClick={() =>
              void jalankan(
                () =>
                  supabase.rpc("cancel_order", {
                    p_order_id: order.id,
                  }),
                "Order dibatalkan.",
              )
            }
          >
            Batalkan order
          </Button>
        </div>
      ) : null}

      {info ? <p className="font-body-md font-medium text-body-md text-status-success">{info}</p> : null}
      {galat ? (
        <p role="alert" className="font-body-md font-medium text-body-md text-status-danger">
          {galat}
        </p>
      ) : null}
      <p className="font-body-sm text-body-sm text-text-secondary">
        Jurnal otomatis aktif; kiriman gagal dibatalkan lewat reversi.
      </p>
    </main>
  );
}
