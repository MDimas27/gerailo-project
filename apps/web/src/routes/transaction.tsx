// Halaman transaksi pembeli publik ber-token (M8 P0) — /t/:token, TANPA login.
// Kontrak UI: docs/UI-UX.md §8 (timeline 9 langkah, 3 kondisi, masking PII,
// footer powered-by); rules/00 §13: TANPA telepon/alamat penuh/HPP, badge aman.
import { useParams } from "react-router";
import { useState } from "react";
import { Check } from "lucide-react";

import {
  chipStatusBuyer,
  formatTanggalBuyer,
  panelPembayaranBuyer,
  tahapanBuyer,
  tautanLacak,
  templateKonfirmasiBayar,
  templateKonfirmasiPesanan,
} from "@gerailo/shared";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { useQrisPublik } from "@/hooks/use-public-order";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  kirimLaporanPembayaran,
  usePublicOrder,
  type PublicOrder,
} from "@/hooks/use-public-order";
import { formatRupiah, moneyAdd, moneyMultiply, parseRupiah } from "@gerailo/shared";

const PATTERN_TOKEN = /^[0-9a-f]{32}$/;

export function TransactionPage() {
  const params = useParams<{ token: string }>();
  const token = params.token ?? "";
  const queryClient = useQueryClient();
  // Hook selalu dipanggil (rules react-hooks); token invalid dinonaktifkan
  // lewat `enabled` di dalam hook, lalu dinilai ulang di bawah.
  const kueri = usePublicOrder(token);

  if (!PATTERN_TOKEN.test(token)) {
    return <HalamanTidakDitemukan />;
  }

  if (kueri.isLoading) {
    return (
      <Layar>
        <p className="font-body-md text-body-md text-text-secondary">Memuat pesanan…</p>
      </Layar>
    );
  }

  if (kueri.isError) {
    return (
      <Layar>
        <Card className="text-center">
          <p className="font-body-md font-medium text-body-md text-on-surface">
            Gagal memuat halaman transaksi.
          </p>
          <Button
            className="mt-3"
            variant="secondary"
            onClick={() => void kueri.refetch()}
          >
            Muat ulang
          </Button>
        </Card>
      </Layar>
    );
  }

  if (!kueri.data) {
    return <HalamanTidakDitemukan />;
  }

  return (
    <Layar>
      <KontenHalamanBuyer
        order={kueri.data}
        onMuatUlang={() => void queryClient.invalidateQueries({
          queryKey: ["public-order", token],
        })}
        token={token}
      />
    </Layar>
  );
}

function HalamanTidakDitemukan() {
  return (
    <Layar>
      <Card className="text-center">
        <p className="text-base font-semibold text-on-surface">
          Halaman transaksi tidak ditemukan
        </p>
        <p className="mt-2 font-body-md text-body-md text-text-secondary">
          Tautan mungkin salah, sudah dicabut penjual, atau pesanan sudah
          selesai. Silakan hubungi toko untuk mendapatkan tautan terbaru.
        </p>
      </Card>
      <FooterGerailo />
    </Layar>
  );
}

function KontenHalamanBuyer({
  order,
  onMuatUlang,
  token,
}: {
  order: PublicOrder;
  onMuatUlang: () => void;
  token: string;
}) {
  const status = order.status;
  const dpDibayar = order.dp_dibayar ?? "0";
  const sisa = order.sisa ?? "0";
  const total = order.total ?? "0";
  const chip = chipStatusBuyer(status, dpDibayar);
  const adaLaporan = order.laporan_pending === true;
  const tahap = tahapanBuyer(status, dpDibayar, sisa, adaLaporan, {
    kurir: order.kurir_nama,
    resi: order.nomor_resi,
  });
  const panel = panelPembayaranBuyer(dpDibayar, sisa);
  // PERHATIAN: BIGINT di dalam jsonb PostgREST = number JSON (bukan string
  // seperti kolom int8 top-level) — selalu lewat parseRupiah, dilarang Number().
  const belumBayar =
    parseRupiah(dpDibayar) === 0n && parseRupiah(sisa) > 0n;
  const tanggal = formatTanggalBuyer(order.created_at);
  const dalamPengiriman = status === "DIKIRIM" || status === "SELESAI";
  const lacak = tautanLacak(order.kurir_nama, order.nomor_resi);
  const tahapAktif =
    tahap.find((t) => t.status === "aktif")?.label ??
    tahap[tahap.length - 1]?.label ??
    "Pesanan";

  return (
    <div className="flex flex-col gap-3">
      <Card className="flex items-center gap-3">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-secondary-container font-headline-sm font-bold text-headline-sm text-primary">
          {inisial(order.nama_toko)}
        </span>
        <div className="min-w-0">
          <p className="truncate font-label-lg font-bold text-label-lg text-on-surface">
            {order.nama_toko ?? "Toko"}
          </p>
          {order.kontak ? (
            <p className="truncate font-body-sm text-body-sm text-text-secondary">{order.kontak}</p>
          ) : null}
        </div>
        <Badge variant="success" className="ml-auto shrink-0 font-label-sm text-label-sm">
          Aman · tanpa login
        </Badge>
      </Card>

      <Card>
        <p className="font-body-md text-body-md text-text-secondary">
          Terima kasih telah berbelanja. Pantau setiap tahap pesanan di sini.
        </p>
        <div className="mt-2 flex items-start justify-between gap-2">
          <div>
            <p className="text-xs font-medium text-text-secondary">Nomor pesanan</p>
            <p className="font-mono font-headline-sm font-bold text-headline-sm text-on-surface tabular-nums">
              {order.nomor}
            </p>
            {tanggal ? (
              <p className="mt-1 font-body-sm text-body-sm text-text-secondary">{tanggal}</p>
            ) : null}
          </div>
          <Badge
            variant={
              status === "SELESAI"
                ? "success"
                : status === "BATAL"
                  ? "danger"
                  : "warning"
            }
            className="font-label-sm text-label-sm"
          >
            {chip}
          </Badge>
        </div>
        <button
          type="button"
          onClick={onMuatUlang}
          className="no-print mt-2 font-label-md font-medium text-label-md text-primary"
        >
          Perbarui status
        </button>
        <Button
          variant="secondary"
          size="sm"
          className="no-print mt-2"
          onClick={() => window.print()}
        >
          Cetak / Simpan PDF
        </Button>
      </Card>

      <Card>
        <div className="mb-3 flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="font-label-md font-semibold text-label-md text-text-secondary uppercase tracking-wide">
              Status terkini
            </p>
            <p className="mt-0.5 truncate font-headline-sm font-bold text-headline-sm text-on-surface">
              {tahapAktif}
            </p>
          </div>
          {dalamPengiriman && order.kurir_nama ? (
            <span className="shrink-0 rounded-full bg-secondary-container px-2.5 py-1 font-label-sm font-semibold text-label-sm text-on-secondary-container uppercase">
              {order.kurir_nama}
            </span>
          ) : null}
        </div>
        <ol className="flex flex-col">
          {tahap.map((t, index) => {
            const terakhir = index === tahap.length - 1;

            return (
              <li key={t.kunci} className="relative flex gap-3 pb-4 last:pb-0">
                {!terakhir ? (
                  <span
                    className="absolute left-[11px] top-6 h-[calc(100%-24px)] w-px bg-border"
                    aria-hidden="true"
                  />
                ) : null}
                <span
                  className={
                    "relative z-10 flex size-6 shrink-0 items-center justify-center rounded-full " +
                    (t.status === "selesai"
                      ? "bg-primary-container text-on-primary"
                      : t.status === "aktif"
                        ? "bg-primary-container text-on-primary ring-2 ring-on-primary/20"
                        : "bg-surface-container-low ring-1 ring-border")
                  }
                  aria-label={t.status}
                >
                  {t.status === "selesai" ? (
                    <Check aria-hidden="true" className="size-3.5" />
                  ) : null}
                  {t.status === "aktif" ? (
                    <span className="size-2 rounded-full bg-on-primary" />
                  ) : null}
                </span>
                <div className="min-w-0 pt-0.5">
                  <p
                    className={
                      "font-body-md " +
                      (t.status === "aktif"
                        ? "font-semibold text-on-surface"
                        : t.status === "selesai"
                          ? "font-medium text-on-surface"
                          : "text-text-secondary")
                    }
                  >
                    {t.label}
                  </p>
                  {t.detail ? (
                    <p className="font-body-sm text-body-sm text-text-secondary">{t.detail}</p>
                  ) : null}
                  {t.status === "aktif" ? (
                    <p className="mt-0.5 text-[11px] font-medium text-primary">
                      Tahap saat ini
                    </p>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ol>
      </Card>

      {status === "BATAL" ? (
        <Card className="border-status-danger/30 bg-status-danger/5">
          <p className="font-body-md font-semibold text-body-md text-status-danger">
            Pesanan dibatalkan
          </p>
          {parseRupiah(sisa) > 0n && parseRupiah(dpDibayar) > 0n ? (
            <p className="mt-1 font-body-sm text-body-sm text-text-secondary">
              Sisa pembayaran {formatRupiah(sisa)} tidak perlu dilunaskan lagi.
              Hubungi toko untuk pengembalian uang muka.
            </p>
          ) : null}
        </Card>
      ) : null}

      <Card>
        <p className="mb-2 font-label-md font-semibold text-label-md text-text-secondary uppercase tracking-wide">
          Detail produk
        </p>
        <ul className="flex flex-col gap-2">
          {(order.items ?? []).map((item, index) => (
            <li key={index} className="flex items-start justify-between gap-3">
              <div>
                <p className="font-body-md font-medium text-body-md text-on-surface">{item.nama}</p>
                <p className="font-body-sm text-body-sm text-text-secondary">
                  {item.qty} × {formatRupiah(item.harga_satuan)}
                </p>
              </div>
              <span className="font-label-lg font-semibold text-label-lg text-on-surface tabular-nums">
                {formatRupiah(moneyMultiply(item.harga_satuan, item.qty))}
              </span>
            </li>
          ))}
        </ul>
        <div className="mt-3 border-t border-border pt-3 text-sm">
          <BarisAngka
            label="Subtotal"
            nilai={formatRupiah(
              moneySubItems((order.items ?? []).map((i) => [i.harga_satuan, i.qty])),
            )}
          />
          <BarisAngka label="Ongkos kirim" nilai={formatRupiah(order.ongkir ?? "0")} />
          <BarisAngka label="Total" nilai={formatRupiah(total)} tebal />
        </div>
      </Card>

      {panel.tampilPanelDp ? (
        <Card className="border-status-warning/40 text-status-warning/5">
          <p className="font-body-md font-semibold text-body-md text-status-warning">
            {panel.chipJatuhTempo}
          </p>
          <div className="mt-2 text-sm">
            <BarisAngka label="Total tagihan" nilai={formatRupiah(total)} />
            <BarisAngka label="DP dibayar" nilai={formatRupiah(dpDibayar)} />
            <BarisAngka label="Sisa" nilai={formatRupiah(sisa)} tebal />
            {order.due_date ? (
              <p className="mt-1 font-body-sm text-body-sm text-text-secondary">
                Jatuh tempo: {formatTanggalBuyer(order.due_date)}
              </p>
            ) : null}
          </div>
        </Card>
      ) : null}

      {parseRupiah(dpDibayar) > 0n ? (
        <Card className="border-primary/30 bg-secondary-container/50">
          <p className="font-body-md font-semibold text-body-md text-status-success">
            Pembayaran dikonfirmasi ✓
          </p>
          <p className="mt-1 font-body-sm text-body-sm text-text-secondary">
            Uang sebesar {formatRupiah(dpDibayar)} sudah diterima toko.
          </p>
        </Card>
      ) : null}

      {belumBayar ? <InstruksiBayar order={order} token={token} /> : null}

      {belumBayar && !adaLaporan ? (
        <FormLaporPembayaran
          token={token}
          sisa={sisa}
          kontak={order.kontak ?? null}
          nomor={order.nomor}
          onSelesai={onMuatUlang}
        />
      ) : null}

      {adaLaporan ? (
        <Card className="border-status-warning/40 text-status-warning/5">
          <p className="font-body-md font-semibold text-body-md text-status-warning">
            Menunggu konfirmasi — toko memeriksa pembayaranmu
          </p>
          <p className="mt-1 font-body-sm text-body-sm text-text-secondary">
            Toko akan mengonfirmasi setelah memeriksa transfer. Halaman ini
            berubah sendiri saat dikonfirmasi.
          </p>
        </Card>
      ) : null}

      {dalamPengiriman ? (
        <Card>
          <p className="mb-1 font-label-md font-semibold text-label-md text-text-secondary uppercase tracking-wide">
            Pengiriman
          </p>
          <p className="font-body-md font-medium text-body-md text-on-surface">
            {order.kurir_nama ?? "Kurir"}
          </p>
          <p className="font-body-md text-body-md text-text-secondary">
            Resi: {order.nomor_resi ?? "—"}
            {lacak ? (
              <>
                {" · "}
                <a
                  href={lacak}
                  target="_blank"
                  rel="noreferrer"
                  className="font-medium text-primary underline"
                >
                  Lacak paket
                </a>
              </>
            ) : null}
          </p>
          {order.telepon_masked ? (
            <p className="mt-1 font-body-sm text-body-sm text-text-secondary">
              Penerima: {order.telepon_masked}
            </p>
          ) : null}
        </Card>
      ) : null}

      <FooterGerailo />
    </div>
  );
}

function InstruksiBayar({
  order,
  token,
}: {
  order: PublicOrder;
  token: string;
}) {
  const rekening = order.rekening ?? [];
  const qrisUrl = useQrisPublik(token).data ?? null;
  const [perbesar, setPerbesar] = useState(false);

  return (
    <Card>
      <p className="mb-2 font-label-lg font-semibold text-label-lg text-on-surface">
        Instruksi pembayaran
      </p>

      {qrisUrl ? (
        <div className="mb-3 flex flex-col items-start gap-1">
          <button
            className="rounded-xl bg-white p-2 shadow-sm"
            onClick={() => setPerbesar(true)}
            type="button"
          >
            <img
              alt="QRIS toko"
              className="size-40 object-contain"
              src={qrisUrl}
            />
          </button>
          <p className="font-body-sm text-body-sm text-text-secondary">
            Scan QRIS dengan aplikasi bank/e-wallet. Ketuk gambar untuk
            memperbesar.
          </p>
        </div>
      ) : null}

      {qrisUrl && rekening.length > 0 ? (
        <p className="mb-2 font-label-md font-semibold text-label-md text-text-secondary">
          atau transfer ke rekening:
        </p>
      ) : null}

      {rekening.length > 0 ? (
        <ul className="flex flex-col gap-2">
          {rekening.map((rek, index) => (
            <SalinRekening key={index} rekening={rek} />
          ))}
        </ul>
      ) : (
        <p className="font-body-md text-body-md text-text-secondary">
          Hubungi toko untuk mengetahui cara pembayaran.
        </p>
      )}
      <p className="mt-3 rounded-xl bg-surface-container-low p-2 font-body-sm text-body-sm text-text-secondary">
        Pastikan nama penerima rekening sesuai dengan informasi toko sebelum
        melakukan transfer.
      </p>
      {order.kontak ? (
        <TombolWhatsApp kontak={order.kontak} order={order} token={token} />
      ) : null}

      {perbesar && qrisUrl ? (
        <div
          aria-label="QRIS diperbesar"
          aria-modal="true"
          className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-3 bg-black/70 p-4"
          onClick={() => setPerbesar(false)}
          role="dialog"
        >
          {/* Lightbox memakai objek yang sudah termuat (N2) — tanpa fetch ulang. */}
          <img
            alt="QRIS toko diperbesar"
            className="max-h-[80vh] w-auto rounded-lg bg-white p-3"
            src={qrisUrl}
          />
          <button
            className="rounded-lg bg-white px-4 py-2 font-label-md font-semibold text-label-md text-on-surface"
            onClick={() => setPerbesar(false)}
            type="button"
          >
            Tutup
          </button>
        </div>
      ) : null}
    </Card>
  );
}

/** P1: konfirmasi bayar buyer — SATU ketukan: laporan DILAPORKAN + WhatsApp seller. */
function FormLaporPembayaran({
  token,
  sisa,
  kontak,
  nomor,
  onSelesai,
}: {
  token: string;
  sisa: string | number;
  kontak: string | null;
  nomor: string;
  onSelesai: () => void;
}) {
  const [galat, setGalat] = useState<string | null>(null);

  const mut = useMutation({
    mutationFn: () =>
      kirimLaporanPembayaran(
        token,
        String(sisa),
        "Konfirmasi cepat dari halaman transaksi",
      ),
    onSuccess: () => {
      setGalat(null);
      onSelesai();

      // Langsung arahkan ke WhatsApp seller dengan pesan siap kirim.
      const wa = kontak ? nomorWhatsApp(kontak) : null;
      if (wa) {
        const teks = encodeURIComponent(
          templateKonfirmasiBayar(
            { nomor, jumlah: sisa, shareToken: token },
            window.location.origin,
          ),
        );
        window.location.href = `https://wa.me/${wa}?text=${teks}`;
      }
    },
    onError: (e) =>
      setGalat(
        pesanLapor(e instanceof Error ? e.message : "LAPOR_GAGAL"),
      ),
  });

  return (
    <Card>
      <p className="font-label-lg font-semibold text-label-lg text-on-surface">Sudah transfer?</p>
      <p className="mt-0.5 font-body-sm text-body-sm text-text-secondary">
        Sisa tagihan {formatRupiah(sisa)}. Satu ketukan: toko diberi tahu dan
        WhatsApp terbuka dengan pesan siap kirim.
      </p>
      <Button
        className="mt-2 w-full"
        disabled={mut.isPending}
        onClick={() => void mut.mutate()}
      >
        {mut.isPending ? "Mengirim…" : "Saya sudah transfer"}
      </Button>
      {galat ? (
        <p role="alert" className="mt-2 font-label-md font-medium text-label-md text-status-danger">
          {galat}
        </p>
      ) : null}
    </Card>
  );
}

function pesanLapor(kode: string): string {
  switch (kode) {
    case "JUMLAH_TIDAK_VALID":
      return "Jumlah harus angka rupiah bulat lebih dari nol (tanpa titik).";
    case "CATATAN_WAJIB":
      return "Tulis catatan singkat (maksimal 500 huruf).";
    case "TERLALU_SERING":
      return "Terlalu sering. Tunggu sebentar lalu coba lagi.";
    case "PESANAN_TIDAK_DITEMUKAN":
      return "Halaman tidak berlaku lagi. Muat ulang halaman.";
    default:
      return "Gagal mengirim laporan. Coba lagi sebentar.";
  }
}

function SalinRekening({
  rekening,
}: {
  rekening: { bank: string; nomor_rekening: string; atas_nama: string };
}) {
  const [tersalin, setTersalin] = useState(false);

  async function salin() {
    try {
      await navigator.clipboard.writeText(rekening.nomor_rekening);
      setTersalin(true);
      window.setTimeout(() => setTersalin(false), 2000);
    } catch {
      setTersalin(false);
    }
  }

  return (
    <li className="flex items-center justify-between gap-2 rounded-xl bg-surface-container-low p-2">
      <div>
        <p className="font-label-lg font-semibold text-label-lg text-on-surface">{rekening.bank}</p>
        <p className="font-mono font-label-md font-semibold text-label-md tabular-nums text-on-surface">
          {rekening.nomor_rekening}
        </p>
        <p className="font-body-sm text-body-sm text-text-secondary">a.n. {rekening.atas_nama}</p>
      </div>
      <Button variant="secondary" size="sm" onClick={() => void salin()}>
        {tersalin ? "Tersalin ✓" : "Salin nomor"}
      </Button>
    </li>
  );
}

function TombolWhatsApp({
  kontak,
  order,
  token,
}: {
  kontak: string;
  order: PublicOrder;
  token: string;
}) {
  const wa = nomorWhatsApp(kontak);

  if (!wa) {
    return null;
  }

  const teks = encodeURIComponent(
    templateKonfirmasiPesanan(
      {
        nomor: order.nomor,
        toko: order.nama_toko,
        items: (order.items ?? []).map((item) => ({
          nama: item.nama,
          qty: item.qty,
        })),
        total: order.total ?? "0",
        shareToken: token,
      },
      window.location.origin,
    ),
  );

  return (
    <a
      className="mt-3 block"
      href={`https://wa.me/${wa}?text=${teks}`}
      target="_blank"
      rel="noreferrer"
    >
      <Button className="w-full" variant="secondary">
        Tanya / konfirmasi ke toko via WhatsApp
      </Button>
    </a>
  );
}

function BarisAngka({
  label,
  nilai,
  tebal,
}: {
  label: string;
  nilai: string;
  tebal?: boolean;
}) {
  return (
    <div className="flex items-center justify-between">
      <span className={tebal ? "font-semibold text-on-surface" : "text-text-secondary"}>
        {label}
      </span>
      <span
        className={
          "tabular-nums " + (tebal ? "font-bold text-on-surface" : "text-text-secondary")
        }
      >
        {nilai}
      </span>
    </div>
  );
}

function Layar({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-3 bg-background px-4 py-6">
      {children}
    </div>
  );
}

function FooterGerailo() {
  return (
    <p className="mt-auto pt-4 text-center font-body-sm text-body-sm text-text-secondary">
      Halaman transaksi diterbitkan melalui Gerailo.
    </p>
  );
}

function inisial(nama?: string): string {
  const kata = (nama ?? "Toko").trim().split(/\s+/);

  return (kata[0]?.[0] ?? "T").toUpperCase() + (kata[1]?.[0] ?? "").toUpperCase();
}

function moneySubItems(
  pasangan: [string | number, number][],
): bigint {
  return pasangan.reduce<bigint>(
    (total, [harga, qty]) => moneyAdd(total, moneyMultiply(harga, qty)),
    0n,
  );
}

function nomorWhatsApp(kontak: string): string | null {
  const digit = kontak.replace(/\D/g, "");

  if (digit.length < 8 || digit.length > 15) {
    return null;
  }

  return digit.startsWith("0") ? `62${digit.slice(1)}` : digit;
}
