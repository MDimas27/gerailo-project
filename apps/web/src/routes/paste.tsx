import { useState } from "react";
import { Eraser, WandSparkles } from "lucide-react";
import { useLocation, useNavigate } from "react-router";

import { formatRupiah } from "@gerailo/shared";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { usePrimaryBusiness } from "@/hooks/use-primary-business";
import { useProducts } from "@/hooks/use-products";
import {
  useSmartPaste,
  simpanDraftSmartPaste,
  type DraftSmartPaste,
} from "@/hooks/use-smart-paste";
import type { FieldSource, HasilEkstraksi } from "@/lib/api";
import { perluBantuanAi } from "@/lib/smart-paste-fallback";

function penandaSumber(source: FieldSource) {
  if (source === "katalog") {
    return { label: "Dari katalog", variant: "success" as const };
  }

  if (source === "teks") {
    return { label: "Dari chat", variant: "warning" as const };
  }

  return { label: "Perlu diisi", variant: "danger" as const };
}

function Penanda({ source }: { source: FieldSource }) {
  const penanda = penandaSumber(source);

  return <Badge variant={penanda.variant}>{penanda.label}</Badge>;
}

/**
 * Ringkasan verifikasi untuk banner ala Stitch — HITUNG dari data extraction
 * (tanpa persentase karangan; aturan parser: tidak mengarang).
 */
function ringkasVerifikasi(extraction: HasilEkstraksi["extraction"]) {
  const bidang = [
    extraction.pelanggan.nama,
    extraction.pelanggan.telepon,
    extraction.pelanggan.alamat,
    extraction.metode_bayar,
  ];
  const bidangCocok = bidang.filter((satu) => satu.source !== "kosong").length;
  const itemCocok = extraction.items.filter((item) => item.product_id).length;
  const cocok = bidangCocok + itemCocok;
  const perlu =
    bidang.length - bidangCocok + (extraction.items.length - itemCocok);

  return { cocok, perlu };
}

function BarisNilai({
  label,
  nilai,
  sumber,
}: {
  label: string;
  nilai: string;
  sumber: FieldSource;
}) {
  return (
    <div className="flex items-start justify-between gap-3 border-b border-border py-2 last:border-0">
      <div className="min-w-0">
        <p className="font-body-sm text-body-sm text-text-secondary">{label}</p>
        <p className="break-words font-body-md font-medium text-body-md text-on-surface">{nilai}</p>
      </div>
      <Penanda source={sumber} />
    </div>
  );
}

export function PastePage() {
  const navigate = useNavigate();
  const location = useLocation();
  const teksDariNavigasi = (location.state as { teks?: string } | null)?.teks;
  const smartPaste = useSmartPaste();
  const { business } = usePrimaryBusiness();
  const products = useProducts(business?.id);
  const [teks, setTeks] = useState(() => teksDariNavigasi ?? "");
  const [hasil, setHasil] = useState<HasilEkstraksi | null>(null);
  const [pesan, setPesan] = useState<string | null>(null);

  // Satu tombol: pola selalu dulu (cepat, tanpa kuota); AI otomatis hanya bila
  // hasil pola tidak cukup (tanpa item / RENDAH / produk tak dikenal).
  const jalankan = async () => {
    if (!teks.trim()) {
      setPesan("Tempel chat pembeli dulu ya.");
      return;
    }

    setPesan(null);

    try {
      const respons = await smartPaste.mutateAsync({
        teks: teks.trim(),
        pakaiAi: false,
      });

      let akhir = respons;

      if (perluBantuanAi(respons.extraction)) {
        try {
          akhir = await smartPaste.mutateAsync({
            teks: teks.trim(),
            pakaiAi: true,
          });
        } catch (kesalahanAi) {
          const pesanAi =
            kesalahanAi instanceof Error ? kesalahanAi.message : "";
          setPesan(
            pesanAi === "AI tidak aktif, lanjut manual."
              ? "Pesanan rumit — bantuan AI tidak aktif. Hasil otomatis tetap bisa diperiksa manual."
              : "Bantuan AI gagal — hasil otomatis tetap bisa diperiksa manual.",
          );
        }
      }

      setHasil(akhir);

      if (akhir.pesan) {
        setPesan(akhir.pesan);
      }
    } catch (kesalahan) {
      setHasil(null);
      setPesan(
        kesalahan instanceof Error
          ? kesalahan.message
          : "Gagal membaca pesanan. Coba lagi.",
      );
    }
  };

  const pilihProduk = (indeks: number, productId: string) => {
    if (!hasil) {
      return;
    }

    const produk = (products.data ?? []).find((satu) => satu.id === productId);

    if (!produk) {
      return;
    }

    const items = hasil.extraction.items.map((item, posisi) =>
      posisi === indeks
        ? {
            ...item,
            product_id: produk.id,
            nama_produk: { value: produk.nama, source: "katalog" as const },
            harga_satuan: {
              value: produk.harga_jual,
              source: "katalog" as const,
            },
          }
        : item,
    );

    setHasil({
      ...hasil,
      extraction: { ...hasil.extraction, items },
    });
  };

  const lanjutKonfirmasi = () => {
    if (!hasil) {
      return;
    }

    const draft: DraftSmartPaste = {
      teks: teks.trim(),
      extraction: hasil.extraction,
      logId: hasil.logId,
    };

    simpanDraftSmartPaste(draft);
    navigate("/paste/confirm");
  };

  const extraction = hasil?.extraction;
  const akurasi =
    extraction?.confidence === "TINGGI"
      ? ("success" as const)
      : extraction?.confidence === "SEDANG"
        ? ("warning" as const)
        : ("danger" as const);

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-3xl flex-col gap-5 px-5 py-8">
      <div className="flex flex-col gap-1">
        <div className="flex items-center gap-2">
          <span className="flex size-9 items-center justify-center rounded-xl bg-secondary-container text-primary">
            <WandSparkles aria-hidden="true" className="size-5" />
          </span>
          <h1 className="font-headline-md font-semibold text-headline-md text-on-surface">Smart Paste</h1>
        </div>
        <p className="font-body-md text-body-md text-text-secondary">
          Tempel chat WhatsApp, lalu periksa hasilnya sebelum disimpan. Pola
          dibaca dulu — bantuan AI hanya bila perlu.
        </p>
      </div>

      <Card className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <label className="font-label-lg font-semibold text-label-lg text-on-surface" htmlFor="teks-pesanan">
            Teks pesanan WhatsApp
          </label>
          <button
            className="inline-flex items-center gap-1 font-label-sm font-semibold text-label-sm text-text-secondary hover:text-status-danger"
            type="button"
            onClick={() => {
              setTeks("");
              setHasil(null);
              setPesan(null);
            }}
          >
            <Eraser aria-hidden="true" className="size-3.5" />
            Bersihkan
          </button>
        </div>
        <div className="rounded-lg bg-background p-space-sm transition-all focus-within:bg-surface focus-within:shadow-md">
          <Textarea
            className="min-h-36 w-full border-0 bg-transparent font-body-sm text-body-sm text-on-surface"
            id="teks-pesanan"
            placeholder="Tempel chat pembeli di sini..."
            value={teks}
            onChange={(event) => {
              setTeks(event.target.value);
              setPesan(null);
            }}
          />
        </div>
        <p className="text-right font-body-sm tabular-nums text-body-sm text-text-secondary">
          {teks.length} karakter
        </p>
        <Button
          className="w-full"
          disabled={smartPaste.isPending}
          type="button"
          onClick={() => void jalankan()}
        >
          <WandSparkles aria-hidden="true" className="size-4" />
          {smartPaste.isPending ? "Membaca pesanan..." : "Baca pesanan"}
        </Button>
        {pesan ? (
          <p role="alert" className="font-body-md font-medium text-body-md text-status-warning">
            {pesan}
          </p>
        ) : null}
      </Card>

      {extraction ? (
        <>
          <Card className="flex flex-col gap-2 border-primary/30 bg-secondary-container/40">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-label-lg font-semibold text-label-lg text-on-surface">Hasil deteksi</h2>
              <Badge variant={akurasi}>
                Akurasi {extraction.confidence.toLowerCase()}
              </Badge>
            </div>
            <p className="font-body-md text-body-md text-on-surface">
              {ringkasVerifikasi(extraction).cocok} informasi cocok otomatis,{" "}
              {ringkasVerifikasi(extraction).perlu} butir perlu diperiksa.
            </p>
            <p className="font-body-sm text-body-sm text-text-secondary">
              {extraction.sumber === "AI" ? "Dibantu AI" : "Dibaca otomatis"} ·
              Total sementara {formatRupiah(extraction.total)}
            </p>
            {extraction.flags.map((flag) => (
              <p key={flag} className="font-body-md text-body-md text-status-warning">
                {flag}
              </p>
            ))}
          </Card>

          <Card className="flex flex-col gap-2">
            <h2 className="font-label-lg font-semibold text-label-lg text-on-surface">Data pembeli</h2>
            <BarisNilai
              label="Nama"
              nilai={extraction.pelanggan.nama.value ?? "Belum ditemukan"}
              sumber={extraction.pelanggan.nama.source}
            />
            <BarisNilai
              label="Telepon"
              nilai={extraction.pelanggan.telepon.value ?? "Belum ditemukan"}
              sumber={extraction.pelanggan.telepon.source}
            />
            <BarisNilai
              label="Alamat"
              nilai={extraction.pelanggan.alamat.value ?? "Belum ditemukan"}
              sumber={extraction.pelanggan.alamat.source}
            />
            <BarisNilai
              label="Metode bayar"
              nilai={extraction.metode_bayar.value ?? "Belum ditemukan"}
              sumber={extraction.metode_bayar.source}
            />
          </Card>

          <Card className="flex flex-col gap-3">
            <h2 className="font-label-lg font-semibold text-label-lg text-on-surface">Item terdeteksi</h2>
            {extraction.items.length === 0 ? (
              <p className="font-body-md text-body-md text-text-secondary">
                Produk belum ditemukan. Pilih manual di halaman konfirmasi.
              </p>
            ) : (
              extraction.items.map((item, indeks) => (
                <div
                  key={`${item.product_id ?? "kosong"}-${indeks}`}
                  className="flex flex-col gap-2 rounded-xl bg-surface p-3 shadow-sm"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-label-lg font-semibold text-label-lg text-on-surface">
                        {item.nama_produk.value ?? "Produk belum ditemukan"}
                      </p>
                      <p className="font-body-sm text-body-sm text-text-secondary">
                        {item.qty.value ?? 0} × {formatRupiah(item.harga_satuan.value ?? "0")}
                      </p>
                    </div>
                    <Penanda source={item.nama_produk.source} />
                  </div>

                  {item.candidates.length > 1 ? (
                    <div className="flex flex-wrap gap-2">
                      {item.candidates.map((candidate) => (
                        <Button
                          key={candidate.product_id}
                          className="min-h-9"
                          size="sm"
                          type="button"
                          variant={
                            item.product_id === candidate.product_id
                              ? "primary"
                              : "secondary"
                          }
                          onClick={() => pilihProduk(indeks, candidate.product_id)}
                        >
                          {candidate.nama}
                        </Button>
                      ))}
                    </div>
                  ) : null}

                  <label className="flex flex-col gap-1 font-body-sm text-body-sm text-text-secondary">
                    Produk katalog
                    <select
                      className="min-h-11 rounded-xl bg-surface px-3 font-body-md text-body-md shadow-sm outline-none placeholder:text-outline focus:bg-surface-bright transition-all"
                      value={item.product_id ?? ""}
                      onChange={(event) => pilihProduk(indeks, event.target.value)}
                    >
                      <option value="">Pilih produk</option>
                      {(products.data ?? []).map((product) => (
                        <option key={product.id} value={product.id}>
                          {product.nama} · {formatRupiah(product.harga_jual)}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
              ))
            )}
          </Card>

          <Button type="button" onClick={lanjutKonfirmasi}>
            Periksa &amp; konfirmasi
          </Button>
        </>
      ) : null}
    </main>
  );
}
