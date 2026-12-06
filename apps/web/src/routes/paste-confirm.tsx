import { useState } from "react";
import { Link, Navigate } from "react-router";
import { ImageIcon, Minus, Plus, Trash2 } from "lucide-react";

import { formatRupiah, moneyMultiply, moneySubtract, parseRupiah } from "@gerailo/shared";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { usePrimaryBusiness } from "@/hooks/use-primary-business";
import { useProducts } from "@/hooks/use-products";
import {
  bacaDraftSmartPaste,
  hapusDraftSmartPaste,
  type DraftSmartPaste,
} from "@/hooks/use-smart-paste";
import type { FieldSource, MetodeBayar } from "@/lib/api";
import { urlGambarPublik } from "@/lib/katalog-media";
import { naikQty, turunQty } from "@/lib/qty-stepper";
import { supabase } from "@/lib/supabase";

const METODE_BAYAR_OPSI: Array<{ label: string; value: MetodeBayar }> = [
  { label: "Transfer", value: "TRANSFER" },
  { label: "COD", value: "COD" },
  { label: "QRIS", value: "QRIS" },
  { label: "Lainnya", value: "LAINNYA" },
];

type ItemForm = {
  product_id: string;
  qty: string;
};

type FormKonfirmasi = {
  nama: string;
  telepon: string;
  alamat: string;
  items: ItemForm[];
  ongkir: string;
  dp: string;
  metode_bayar: MetodeBayar[];
  catatan: string;
};

function formKosong(): FormKonfirmasi {
  return {
    nama: "",
    telepon: "",
    alamat: "",
    items: [],
    ongkir: "0",
    dp: "0",
    metode_bayar: ["TRANSFER"],
    catatan: "",
  };
}

function dariDraft(draft: DraftSmartPaste): FormKonfirmasi {
  const extraction = draft.extraction;

  return {
    nama: extraction.pelanggan.nama.value ?? "",
    telepon: extraction.pelanggan.telepon.value ?? "",
    alamat: extraction.pelanggan.alamat.value ?? "",
    items: extraction.items.flatMap((item) =>
      item.product_id
        ? [{ product_id: item.product_id, qty: String(item.qty.value ?? 1) }]
        : [],
    ),
    ongkir: extraction.ongkir.value ?? "0",
    dp: extraction.dp.value ?? "0",
    metode_bayar: extraction.metode_bayar.value
      ? [extraction.metode_bayar.value]
      : ["TRANSFER"],
    catatan: "",
  };
}

function uangAman(input: string): bigint {
  try {
    return parseRupiah(input.trim() === "" ? "0" : input.trim());
  } catch {
    return 0n;
  }
}

function qtyAman(input: string): number {
  const nilai = Number(input);

  if (!Number.isSafeInteger(nilai) || nilai < 1 || nilai > 1000) {
    return 0;
  }

  return nilai;
}

function penanda(source: FieldSource) {
  if (source === "katalog") {
    return { label: "Dari katalog", variant: "success" as const };
  }

  if (source === "teks") {
    return { label: "Dari chat", variant: "warning" as const };
  }

  return { label: "Perlu diisi", variant: "danger" as const };
}

function Penanda({ source }: { source: FieldSource }) {
  const info = penanda(source);

  return <Badge variant={info.variant}>{info.label}</Badge>;
}

function pesanRpc(pesan: string): string {
  if (
    pesan.includes("PRODUK_TIDAK_DITEMUKAN") ||
    pesan.includes("PRODUK_NONAKTIF")
  ) {
    return "Ada produk yang tidak aktif. Pilih ulang dari katalog.";
  }

  if (pesan.includes("AUTH_REQUIRED") || pesan.includes("USAHA_TIDAK_DITEMUKAN")) {
    return "Sesi atau usaha tidak valid. Masuk lagi.";
  }

  if (pesan.includes("ITEM_TIDAK_VALID")) {
    return "Periksa lagi produk dan jumlah item.";
  }

  if (pesan.includes("DP_MELEBIHI_TOTAL")) {
    return "DP tidak boleh melebihi total pesanan.";
  }

  if (pesan.includes("DP_TIDAK_VALID")) {
    return "Nominal DP tidak valid.";
  }

  return "Gagal menyimpan pesanan. Coba lagi sebentar.";
}

export function PasteConfirmPage() {
  const [draft] = useState(bacaDraftSmartPaste);
  const [form, setForm] = useState(() => (draft ? dariDraft(draft) : formKosong()));
  const { business } = usePrimaryBusiness();
  const products = useProducts(business?.id);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [orderId, setOrderId] = useState<string | null>(null);
  const [diubah, setDiubah] = useState(false);

  if (!draft) {
    return <Navigate to="/paste" replace />;
  }

  const hargaProduk = (productId: string): string =>
    products.data?.find((product) => product.id === productId)?.harga_jual ?? "0";

  const produkFoto = (productId: string): string | null => {
    const produk = products.data?.find((product) => product.id === productId);
    const path = produk?.foto_paths?.[0];

    return path ? urlGambarPublik(path) : null;
  };

  const produkNama = (productId: string): string =>
    products.data?.find((product) => product.id === productId)?.nama ?? "";

  /** Banner verifikasi ala Stitch — hitung dari draft, TANPA persentase karangan. */
  const verifikasi = (() => {
    const bidang = [
      draft.extraction.pelanggan.nama,
      draft.extraction.pelanggan.telepon,
      draft.extraction.pelanggan.alamat,
      draft.extraction.metode_bayar,
    ];
    const bidangCocok = bidang.filter((satu) => satu.source !== "kosong").length;
    const itemCocok = form.items.filter((item) => item.product_id).length;

    return {
      cocok: bidangCocok + itemCocok,
      perlu: bidang.length - bidangCocok + (form.items.length - itemCocok),
      itemCocok,
      itemTotal: form.items.length,
    };
  })();

  const subtotal = form.items.reduce(
    (jumlah, item) =>
      jumlah + moneyMultiply(hargaProduk(item.product_id), qtyAman(item.qty)),
    0n,
  );
  const ongkir = uangAman(form.ongkir);
  const dp = uangAman(form.dp);
  const total = subtotal + ongkir;
  const sisa = total > dp ? moneySubtract(total, dp) : 0n;

  const ubah = <K extends keyof FormKonfirmasi>(
    kunci: K,
    nilai: FormKonfirmasi[K],
  ) => {
    setForm((sebelum) => ({ ...sebelum, [kunci]: nilai }));
    setDiubah(true);
    setError(null);
  };

  const ubahItem = (indeks: number, patch: Partial<ItemForm>) => {
    setForm((sebelum) => ({
      ...sebelum,
      items: sebelum.items.map((item, posisi) =>
        posisi === indeks ? { ...item, ...patch } : item,
      ),
    }));
    setDiubah(true);
    setError(null);
  };

  const ubahMetodeBayar = (metode: MetodeBayar) => {
    const berikut = form.metode_bayar.includes(metode)
      ? form.metode_bayar.filter((satu) => satu !== metode)
      : [...form.metode_bayar, metode];
    ubah("metode_bayar", berikut);
  };

  const konfirmasi = async () => {
    if (!form.nama.trim() || !form.telepon.trim()) {
      setError("Nama dan telepon pembeli wajib diisi.");
      return;
    }

    if (form.items.length === 0 || form.items.some((item) => !item.product_id || qtyAman(item.qty) === 0)) {
      setError("Setiap item butuh produk dan jumlah yang valid.");
      return;
    }

    if (form.metode_bayar.length === 0) {
      setError("Pilih minimal satu metode bayar.");
      return;
    }

    if (dp > total) {
      setError("DP tidak boleh melebihi total pesanan.");
      return;
    }

    setBusy(true);
    setError(null);

    try {
      const { data, error: rpcError } = await supabase.rpc("confirm_draft_order", {
        p_items: form.items.map((item) => ({
          product_id: item.product_id,
          qty: qtyAman(item.qty),
        })),
        p_ongkir: ongkir.toString() as unknown as number,
        p_dp: dp.toString() as unknown as number,
        p_nama: form.nama.trim(),
        p_telepon: form.telepon.trim(),
        p_alamat: form.alamat.trim() || undefined,
        p_catatan: form.catatan.trim() || undefined,
        p_metode_bayar: form.metode_bayar,
      });

      if (rpcError) {
        throw new Error(pesanRpc(`${rpcError.message} ${rpcError.details ?? ""}`));
      }

      setOrderId(String(data));
      hapusDraftSmartPaste();

      if (draft.logId && diubah) {
        void supabase
          .rpc("mark_extraction_corrected", { p_log_id: draft.logId })
          .then(() => undefined, () => undefined);
      }
    } catch (kesalahan) {
      setError(
        kesalahan instanceof Error ? kesalahan.message : "Gagal menyimpan pesanan.",
      );
    } finally {
      setBusy(false);
    }
  };

  if (orderId) {
    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-3xl flex-col gap-5 px-5 py-8">
        <Card className="flex flex-col gap-3">
          <h1 className="text-2xl font-semibold text-ink">Pesanan tersimpan</h1>
          <p className="text-sm text-muted">
            Draft pesanan <span className="font-semibold text-ink">{orderId}</span>{" "}
            berhasil dibuat. Periksa lalu konfirmasi di halaman pesanan.
          </p>
          <Link
            className="inline-flex min-h-11 items-center justify-center rounded-control bg-primary px-4 text-sm font-semibold text-white"
            to={`/orders/${orderId}`}
          >
            Buka detail pesanan
          </Link>
          <Link
            className="inline-flex min-h-11 items-center justify-center rounded-control border border-border px-4 text-sm font-semibold text-ink hover:bg-background"
            to="/orders"
          >
            Ke daftar pesanan
          </Link>
        </Card>
      </main>
    );
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-3xl flex-col gap-5 px-5 py-8">
      <div className="flex flex-col gap-1">
        <Link className="text-xs font-semibold text-primary" to="/paste">
          ← Kembali ke hasil
        </Link>
        <h1 className="text-2xl font-semibold text-ink">Periksa &amp; simpan pesanan</h1>
        <p className="text-sm text-muted">
          Koreksi data yang belum tepat. Harga tetap diambil dari katalog.
        </p>
      </div>

      <Card className="flex flex-col gap-1 border-primary/30 bg-primary-soft/40">
        <p className="text-sm font-semibold text-ink">
          {verifikasi.cocok} informasi cocok otomatis, {verifikasi.perlu} butir
          perlu diperiksa.
        </p>
        <p className="text-xs text-muted">
          Item terpetakan {verifikasi.itemCocok}/{verifikasi.itemTotal} — total
          dihitung server saat disimpan.
        </p>
      </Card>

      <Card className="flex flex-col gap-3">
        <h2 className="text-base font-semibold text-ink">Data pembeli</h2>
        <div className="flex flex-col gap-1">
          <div className="flex items-center justify-between gap-2">
            <Label htmlFor="nama-pembeli">Nama pembeli</Label>
            <Penanda source={draft.extraction.pelanggan.nama.source} />
          </div>
          <Input
            id="nama-pembeli"
            value={form.nama}
            onChange={(event) => ubah("nama", event.target.value)}
          />
        </div>
        <div className="flex flex-col gap-1">
          <div className="flex items-center justify-between gap-2">
            <Label htmlFor="telepon-pembeli">No. WhatsApp</Label>
            <Penanda source={draft.extraction.pelanggan.telepon.source} />
          </div>
          <Input
            id="telepon-pembeli"
            type="tel"
            value={form.telepon}
            onChange={(event) => ubah("telepon", event.target.value)}
          />
        </div>
        <div className="flex flex-col gap-1">
          <div className="flex items-center justify-between gap-2">
            <Label htmlFor="alamat-pembeli">Alamat</Label>
            <Penanda source={draft.extraction.pelanggan.alamat.source} />
          </div>
          <Textarea
            id="alamat-pembeli"
            value={form.alamat}
            onChange={(event) => ubah("alamat", event.target.value)}
          />
        </div>
        <fieldset className="flex flex-col gap-2">
          <legend className="text-sm font-medium text-ink">Metode bayar</legend>
          <div className="grid grid-cols-2 gap-2">
            {METODE_BAYAR_OPSI.map((opsi) => (
              <label
                className="flex min-h-11 items-center gap-2 rounded-control border border-border px-3 text-sm text-ink"
                key={opsi.value}
              >
                <input
                  checked={form.metode_bayar.includes(opsi.value)}
                  className="size-4 accent-primary"
                  onChange={() => ubahMetodeBayar(opsi.value)}
                  type="checkbox"
                />
                {opsi.label}
              </label>
            ))}
          </div>
          <p className="text-xs text-muted">Bisa pilih lebih dari satu.</p>
        </fieldset>
      </Card>

      <Card className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-ink">Item pesanan</h2>
          <Button
            size="sm"
            type="button"
            variant="secondary"
            onClick={() =>
              ubah("items", [...form.items, { product_id: "", qty: "1" }])
            }
          >
            <Plus aria-hidden="true" className="size-4" />
            Tambah item
          </Button>
        </div>

        {form.items.length === 0 ? (
          <p className="text-sm text-muted">Belum ada item. Tambah produk dulu.</p>
        ) : (
          form.items.map((item, indeks) => (
            <div
              className="flex flex-col gap-2 rounded-control border border-border p-3"
              key={`${item.product_id || "baru"}-${indeks}`}
            >
              <div className="flex items-start gap-3">
                {produkFoto(item.product_id) ? (
                  <img
                    alt={produkNama(item.product_id) || "Foto produk"}
                    className="size-14 shrink-0 rounded-control border border-border object-cover"
                    src={produkFoto(item.product_id) ?? ""}
                  />
                ) : (
                  <span className="flex size-14 shrink-0 items-center justify-center rounded-control border border-border bg-background text-muted">
                    <ImageIcon aria-hidden="true" className="size-5" />
                  </span>
                )}
                <label className="flex min-w-0 flex-1 flex-col gap-1 text-xs text-muted">
                  Produk
                  <select
                    className="min-h-11 rounded-control border border-border bg-surface px-3 text-sm text-ink"
                    value={item.product_id}
                    onChange={(event) => ubahItem(indeks, { product_id: event.target.value })}
                  >
                    <option value="">Pilih produk</option>
                    {(products.data ?? []).map((product) => (
                      <option key={product.id} value={product.id}>
                        {product.nama} · {formatRupiah(product.harga_jual)}
                      </option>
                    ))}
                  </select>
                  <span className="text-xs text-muted">
                    Harga {formatRupiah(hargaProduk(item.product_id))} / item
                  </span>
                </label>
              </div>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Button
                    aria-label={`Kurangi jumlah item ${indeks + 1}`}
                    size="icon"
                    type="button"
                    variant="secondary"
                    onClick={() => ubahItem(indeks, { qty: turunQty(item.qty) })}
                  >
                    <Minus aria-hidden="true" className="size-4" />
                  </Button>
                  <Input
                    aria-label={`Jumlah item ${indeks + 1}`}
                    className="w-16 text-center"
                    inputMode="numeric"
                    value={item.qty}
                    onChange={(event) => ubahItem(indeks, { qty: event.target.value })}
                  />
                  <Button
                    aria-label={`Tambah jumlah item ${indeks + 1}`}
                    size="icon"
                    type="button"
                    variant="secondary"
                    onClick={() => ubahItem(indeks, { qty: naikQty(item.qty) })}
                  >
                    <Plus aria-hidden="true" className="size-4" />
                  </Button>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold tabular-nums text-ink">
                    {formatRupiah(
                      moneyMultiply(hargaProduk(item.product_id), qtyAman(item.qty)),
                    )}
                  </span>
                  <Button
                    aria-label={`Hapus item ${indeks + 1}`}
                    size="icon"
                    type="button"
                    variant="secondary"
                    onClick={() =>
                      ubah(
                        "items",
                        form.items.filter((_, posisi) => posisi !== indeks),
                      )
                    }
                  >
                    <Trash2 aria-hidden="true" className="size-4" />
                  </Button>
                </div>
              </div>
            </div>
          ))
        )}
      </Card>

      <Card className="flex flex-col gap-3">
        <h2 className="text-base font-semibold text-ink">Ringkasan</h2>
        <div className="flex flex-col gap-1 rounded-control bg-warning/10 p-3">
          <p className="text-sm font-semibold text-warning">
            Butuh konfirmasi ongkos kirim
          </p>
          <p className="text-xs text-muted">
            Ongkir dari chat sering belum final — pastikan nominalnya.
          </p>
          <Input
            aria-label="Ongkos kirim"
            id="ongkir"
            inputMode="numeric"
            value={form.ongkir}
            onChange={(event) => ubah("ongkir", event.target.value)}
          />
        </div>
        <div className="flex flex-col gap-1">
          <Label htmlFor="dp">DP yang disebut pembeli</Label>
          <Input
            id="dp"
            inputMode="numeric"
            value={form.dp}
            onChange={(event) => ubah("dp", event.target.value)}
          />
        </div>
        <div className="flex flex-col gap-1">
          <Label htmlFor="catatan">Catatan</Label>
          <Textarea
            id="catatan"
            placeholder="Catatan packing atau pengiriman"
            value={form.catatan}
            onChange={(event) => ubah("catatan", event.target.value)}
          />
        </div>
        <div className="flex justify-between text-sm text-muted">
          <span>Subtotal produk</span>
          <span className="tabular-nums">{formatRupiah(subtotal)}</span>
        </div>
        <div className="flex justify-between text-sm text-muted">
          <span>Ongkos kirim</span>
          <span className="tabular-nums">{formatRupiah(ongkir)}</span>
        </div>
        <div className="flex justify-between border-t border-border pt-2 text-base font-semibold text-ink">
          <span>Total</span>
          <span className="tabular-nums">{formatRupiah(total)}</span>
        </div>
        {dp > 0n ? (
          <div className="flex justify-between text-sm font-medium text-success">
            <span>DP diterima</span>
            <span className="tabular-nums">− {formatRupiah(dp)}</span>
          </div>
        ) : null}
        <div className="flex justify-between rounded-control bg-warning/10 p-2 text-sm font-semibold text-warning">
          <span>Sisa tagihan</span>
          <span className="tabular-nums">{formatRupiah(sisa)}</span>
        </div>
        {dp > total ? (
          <p className="text-xs font-semibold text-danger">
            DP melebihi total — kurangi nominal DP dulu.
          </p>
        ) : null}
      </Card>

      <div className="flex flex-col gap-2">
        {error ? (
          <p role="alert" className="text-sm font-medium text-danger">
            {error}
          </p>
        ) : null}
        <Button
          className="w-full"
          disabled={busy}
          type="button"
          onClick={() => void konfirmasi()}
        >
          {busy ? "Menyimpan..." : "Konfirmasi & simpan pesanan"}
        </Button>
      </div>
    </main>
  );
}
