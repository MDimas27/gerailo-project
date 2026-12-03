import { useState } from "react";

import { Card } from "@/components/ui/card";
import { HeaderToko } from "@/components/header-toko";
import { useAdminPelanggan, useAktifkanLangganan, useIsAppAdmin, type AdminPelanggan } from "@/hooks/use-langganan";
import { formatBerakhir, labelStatus, validasiDurasi } from "@/lib/langganan";

const fieldClass =
  "min-h-10 rounded-control border border-border bg-surface px-3 text-sm text-ink outline-none focus:border-primary";

function BarisPelanggan({ pelanggan }: { pelanggan: AdminPelanggan }) {
  const aktifkan = useAktifkanLangganan();
  const [status, setStatus] = useState<"TRIAL" | "AKTIF">("TRIAL");
  const [durasi, setDurasi] = useState("14");
  const [catatan, setCatatan] = useState("");

  const valid = validasiDurasi(durasi);
  const sedang = aktifkan.isPending;

  const kirim = () => {
    if (!valid.valid || sedang) {
      return;
    }
    aktifkan.mutate({
      businessId: pelanggan.business_id,
      status,
      durasi: valid.nilai,
      catatan: catatan.trim() || undefined,
    });
  };

  return (
    <div data-business-id={pelanggan.business_id}>
      <Card className="flex flex-col gap-2 p-4">
        <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 flex-col">
          <span className="truncate text-sm font-semibold text-ink">{pelanggan.nama}</span>
          <span className="text-xs text-muted">{pelanggan.jenis}</span>
        </div>
        <span className="shrink-0 rounded-full border border-border px-2 py-0.5 text-[11px] font-medium text-ink">
          {pelanggan.langganan_status
            ? `${labelStatus(pelanggan.langganan_status)} · ${
                pelanggan.langganan_berakhir
                  ? formatBerakhir(pelanggan.langganan_berakhir)
                  : "-"
              }`
            : "Belum aktif"}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <label className="flex flex-col gap-1 text-xs font-medium text-ink">
          Status
          <select
            className={fieldClass}
            value={status}
            onChange={(e) => setStatus(e.target.value === "AKTIF" ? "AKTIF" : "TRIAL")}
          >
            <option value="TRIAL">Trial</option>
            <option value="AKTIF">Aktif</option>
          </select>
        </label>
        <label className="flex flex-col gap-1 text-xs font-medium text-ink">
          Durasi (hari)
          <input
            inputMode="numeric"
            className={fieldClass}
            value={durasi}
            onChange={(e) => setDurasi(e.target.value)}
          />
        </label>
      </div>

      <label className="flex flex-col gap-1 text-xs font-medium text-ink">
        Catatan (opsional)
        <input
          className={fieldClass}
          placeholder="Contoh: kohort pilot gelombang 1"
          value={catatan}
          onChange={(e) => setCatatan(e.target.value)}
        />
      </label>

      {!valid.valid && durasi.length > 0 ? (
        <p role="alert" className="text-xs font-medium text-danger">
          Durasi harus 1–366 hari.
        </p>
      ) : null}

      {aktifkan.error ? (
        <p role="alert" className="text-xs font-medium text-danger">
          Gagal: {aktifkan.error.message}
        </p>
      ) : null}

        <button
          className="min-h-10 rounded-control bg-primary px-4 text-sm font-semibold text-white disabled:opacity-60"
          disabled={!valid.valid || sedang}
          onClick={kirim}
          type="button"
        >
          {sedang ? "Menyimpan..." : "Aktifkan / perpanjang"}
        </button>
      </Card>
    </div>
  );
}

export function AdminBillingPage() {
  const admin = useIsAppAdmin();
  const pelanggan = useAdminPelanggan(Boolean(admin.data));

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-5 px-5 py-10">
      <HeaderToko
        judul="Billing langganan"
        deskripsi="Aktivasi manual kohort pilot (tanpa gateway)."
        kembali={{ to: "/settings", label: "← Pengaturan" }}
      />

      {admin.isPending ? (
        <p className="text-sm text-muted">Memeriksa akses…</p>
      ) : admin.error ? (
        <p role="alert" className="text-sm font-medium text-danger">
          Gagal memeriksa akses. Coba muat ulang.
        </p>
      ) : !admin.data ? (
        <Card className="p-5">
          <h2 className="text-base font-semibold text-ink">Tidak berwenang</h2>
          <p className="mt-1 text-sm text-muted">
            Halaman ini hanya untuk admin Gerailo. Hubungi tim bila kamu perlu
            aktivasi langganan.
          </p>
        </Card>
      ) : pelanggan.isPending ? (
        <p className="text-sm text-muted">Memuat pelanggan…</p>
      ) : pelanggan.error ? (
        <p role="alert" className="text-sm font-medium text-danger">
          Gagal memuat pelanggan: {pelanggan.error.message}
        </p>
      ) : (pelanggan.data ?? []).length === 0 ? (
        <p className="text-sm text-muted">Belum ada usaha terdaftar.</p>
      ) : (
        <div className="flex flex-col gap-3">
          {(pelanggan.data ?? []).map((satu) => (
            <BarisPelanggan key={satu.business_id} pelanggan={satu} />
          ))}
        </div>
      )}

      <p className="text-xs text-muted">
        Slice launch: aktivasi manual, tanpa gateway/invoice. Fitur tidak diblokir
        saat trial habis (soft) — tagihan manual lewat tim Gerailo.
      </p>
    </main>
  );
}
