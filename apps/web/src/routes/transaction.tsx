// Halaman transaksi pembeli publik ber-token (M8 P0) — /t/:token, TANPA login.
// Kontrak UI: docs/UI-UX.md §8 (timeline 9 langkah, 3 kondisi, masking PII,
// footer powered-by); rules/00 §13: TANPA telepon/alamat penuh/HPP, badge aman.
import { useParams } from "react-router";
import { useState } from "react";

import {
  chipStatusBuyer,
  formatTanggalBuyer,
  panelPembayaranBuyer,
  tautanLacak,
  timelineBuyer,
} from "@gerailo/shared";
import { useMutation, useQueryClient } from "@tanstack/react-query";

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
        <p className="text-sm text-muted">Memuat pesanan…</p>
      </Layar>
    );
  }

  if (kueri.isError) {
    return (
      <Layar>
        <Card className="text-center">
          <p className="text-sm font-medium text-ink">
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
        <p className="text-base font-semibold text-ink">
          Halaman transaksi tidak ditemukan
        </p>
        <p className="mt-2 text-sm text-muted">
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
  const timeline = timelineBuyer(status, dpDibayar, sisa, adaLaporan).filter(
    (l) => l.aktif,
  );
  const panel = panelPembayaranBuyer(dpDibayar, sisa);
  // PERHATIAN: BIGINT di dalam jsonb PostgREST = number JSON (bukan string
  // seperti kolom int8 top-level) — selalu lewat parseRupiah, dilarang Number().
  const belumBayar =
    parseRupiah(dpDibayar) === 0n && parseRupiah(sisa) > 0n;
  const tanggal = formatTanggalBuyer(order.created_at);
  const dalamPengiriman = status === "DIKIRIM" || status === "SELESAI";
  const lacak = tautanLacak(order.kurir_nama, order.nomor_resi);

  return (
    <div className="flex flex-col gap-3">
      <Card className="flex items-center gap-3">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-primary-soft text-sm font-bold text-primary">
          {inisial(order.nama_toko)}
        </span>
        <div className="min-w-0">
          <p className="truncate text-sm font-bold text-ink">
            {order.nama_toko ?? "Toko"}
          </p>
          {order.kontak ? (
            <p className="truncate text-xs text-muted">{order.kontak}</p>
          ) : null}
        </div>
        <Badge variant="success" className="ml-auto shrink-0">
          Aman · tanpa login
        </Badge>
      </Card>

      <Card>
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-xs font-medium text-muted">Nomor pesanan</p>
            <p className="font-mono text-base font-bold text-ink tabular-nums">
              {order.nomor}
            </p>
            {tanggal ? (
              <p className="mt-1 text-xs text-muted">{tanggal}</p>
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
          >
            {chip}
          </Badge>
        </div>
        <button
          type="button"
          onClick={onMuatUlang}
          className="no-print mt-2 text-xs font-medium text-primary"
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
        <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">
          Status pesanan
        </p>
        <ol className="flex flex-col gap-2">
          {timeline.map((langkah, index) => (
            <li key={langkah.id} className="flex items-center gap-2">
              <span
                className={
                  "flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-bold " +
                  (langkah.aktif
                    ? "bg-primary text-white"
                    : "bg-background text-muted")
                }
              >
                {langkah.id}
              </span>
              <span
                className={
                  "text-sm " +
                  (index === timeline.length - 1
                    ? "font-semibold text-ink"
                    : "text-muted")
                }
              >
                {langkah.label}
              </span>
            </li>
          ))}
        </ol>
      </Card>

      {status === "BATAL" ? (
        <Card className="border-danger/30 bg-danger/5">
          <p className="text-sm font-semibold text-danger">
            Pesanan dibatalkan
          </p>
          {parseRupiah(sisa) > 0n && parseRupiah(dpDibayar) > 0n ? (
            <p className="mt-1 text-xs text-muted">
              Sisa pembayaran {formatRupiah(sisa)} tidak perlu dilunaskan lagi.
              Hubungi toko untuk pengembalian uang muka.
            </p>
          ) : null}
        </Card>
      ) : null}

      <Card>
        <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">
          Detail produk
        </p>
        <ul className="flex flex-col gap-2">
          {(order.items ?? []).map((item, index) => (
            <li key={index} className="flex items-start justify-between gap-3">
              <div>
                <p className="text-sm font-medium text-ink">{item.nama}</p>
                <p className="text-xs text-muted">
                  {item.qty} × {formatRupiah(item.harga_satuan)}
                </p>
              </div>
              <span className="text-sm font-semibold text-ink tabular-nums">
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
        <Card className="border-warning/40 bg-warning/5">
          <p className="text-sm font-semibold text-warning">
            {panel.chipJatuhTempo}
          </p>
          <div className="mt-2 text-sm">
            <BarisAngka label="Total tagihan" nilai={formatRupiah(total)} />
            <BarisAngka label="DP dibayar" nilai={formatRupiah(dpDibayar)} />
            <BarisAngka label="Sisa" nilai={formatRupiah(sisa)} tebal />
            {order.due_date ? (
              <p className="mt-1 text-xs text-muted">
                Jatuh tempo: {formatTanggalBuyer(order.due_date)}
              </p>
            ) : null}
          </div>
        </Card>
      ) : null}

      {parseRupiah(dpDibayar) > 0n ? (
        <Card className="border-primary/30 bg-primary-soft/50">
          <p className="text-sm font-semibold text-success">
            Pembayaran dikonfirmasi ✓
          </p>
          <p className="mt-1 text-xs text-muted">
            Uang sebesar {formatRupiah(dpDibayar)} sudah diterima toko.
          </p>
        </Card>
      ) : null}

      {belumBayar ? <InstruksiBayar order={order} /> : null}

      {belumBayar && !adaLaporan ? (
        <FormLaporPembayaran
          token={token}
          sisa={sisa}
          onSelesai={onMuatUlang}
        />
      ) : null}

      {adaLaporan ? (
        <Card className="border-warning/40 bg-warning/5">
          <p className="text-sm font-semibold text-warning">
            Menunggu konfirmasi — toko memeriksa pembayaranmu
          </p>
          <p className="mt-1 text-xs text-muted">
            Toko akan mengonfirmasi setelah memeriksa transfer. Halaman ini
            berubah sendiri saat dikonfirmasi.
          </p>
        </Card>
      ) : null}

      {dalamPengiriman ? (
        <Card>
          <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted">
            Pengiriman
          </p>
          <p className="text-sm font-medium text-ink">
            {order.kurir_nama ?? "Kurir"}
          </p>
          <p className="text-sm text-muted">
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
            <p className="mt-1 text-xs text-muted">
              Penerima: {order.telepon_masked}
            </p>
          ) : null}
        </Card>
      ) : null}

      <FooterGerailo />
    </div>
  );
}

function InstruksiBayar({ order }: { order: PublicOrder }) {
  const rekening = order.rekening ?? [];

  return (
    <Card>
      <p className="mb-2 text-sm font-semibold text-ink">
        Instruksi pembayaran
      </p>
      {rekening.length > 0 ? (
        <ul className="flex flex-col gap-2">
          {rekening.map((rek, index) => (
            <SalinRekening key={index} rekening={rek} />
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted">
          Hubungi toko untuk mengetahui cara pembayaran.
        </p>
      )}
      <p className="mt-3 rounded-control bg-background p-2 text-xs text-muted">
        Pastikan nama penerima rekening sesuai dengan informasi toko sebelum
        melakukan transfer.
      </p>
      {order.kontak ? <TombolWhatsApp kontak={order.kontak} nomor={order.nomor} /> : null}
    </Card>
  );
}

/** P1: form lapor pembayaran buyer — tulis publik satu-satunya (DILAPORKAN). */
function FormLaporPembayaran({
  token,
  sisa,
  onSelesai,
}: {
  token: string;
  sisa: string | number;
  onSelesai: () => void;
}) {
  const [form, setForm] = useState({ jumlah: "", catatan: "" });
  const [galat, setGalat] = useState<string | null>(null);

  const mut = useMutation({
    mutationFn: () =>
      kirimLaporanPembayaran(token, form.jumlah, form.catatan),
    onSuccess: () => {
      setForm({ jumlah: "", catatan: "" });
      setGalat(null);
      onSelesai();
    },
    onError: (e) =>
      setGalat(
        pesanLapor(e instanceof Error ? e.message : "LAPOR_GAGAL"),
      ),
  });

  return (
    <Card>
      <p className="text-sm font-semibold text-ink">Laporkan pembayaran</p>
      <p className="mt-0.5 text-xs text-muted">
        Sudah transfer? Laporkan di sini — sisa tagihan {formatRupiah(sisa)}.
        Toko akan memeriksa lalu mengonfirmasi.
      </p>
      <div className="mt-2 flex flex-col gap-2">
        <input
          inputMode="numeric"
          placeholder="Jumlah transfer (mis. 65000)"
          className="min-h-12 rounded-control border border-border bg-surface px-3 text-base outline-none focus:border-primary focus:ring-2 focus:ring-primary-soft"
          value={form.jumlah}
          onChange={(e) => setForm({ ...form, jumlah: e.target.value })}
        />
        <textarea
          rows={2}
          maxLength={500}
          placeholder="Catatan singkat (tanggal &amp; jam transfer)"
          className="rounded-control border border-border bg-surface px-3 py-2 text-base outline-none focus:border-primary focus:ring-2 focus:ring-primary-soft"
          value={form.catatan}
          onChange={(e) => setForm({ ...form, catatan: e.target.value })}
        />
        {galat ? (
          <p role="alert" className="text-xs font-medium text-danger">
            {galat}
          </p>
        ) : null}
        <Button
          disabled={mut.isPending}
          onClick={() => void mut.mutate()}
        >
          {mut.isPending ? "Mengirim…" : "Kirim laporan"}
        </Button>
      </div>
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
    <li className="flex items-center justify-between gap-2 rounded-control border border-border bg-background p-2">
      <div>
        <p className="text-sm font-semibold text-ink">{rekening.bank}</p>
        <p className="font-mono text-sm text-ink tabular-nums">
          {rekening.nomor_rekening}
        </p>
        <p className="text-xs text-muted">a.n. {rekening.atas_nama}</p>
      </div>
      <Button variant="secondary" size="sm" onClick={() => void salin()}>
        {tersalin ? "Tersalin ✓" : "Salin nomor"}
      </Button>
    </li>
  );
}

function TombolWhatsApp({ kontak, nomor }: { kontak: string; nomor: string }) {
  const wa = nomorWhatsApp(kontak);

  if (!wa) {
    return null;
  }

  const teks = encodeURIComponent(
    `Halo, saya mau konfirmasi pesanan ${nomor}.`,
  );

  return (
    <a
      className="mt-3 block"
      href={`https://wa.me/${wa}?text=${teks}`}
      target="_blank"
      rel="noreferrer"
    >
      <Button className="w-full">Konfirmasi via WhatsApp</Button>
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
      <span className={tebal ? "font-semibold text-ink" : "text-muted"}>
        {label}
      </span>
      <span
        className={
          "tabular-nums " + (tebal ? "font-bold text-ink" : "text-ink")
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
    <p className="mt-auto pt-4 text-center text-xs text-muted">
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
