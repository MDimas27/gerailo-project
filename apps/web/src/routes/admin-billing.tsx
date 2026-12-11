import { useState } from "react";

import { Card } from "@/components/ui/card";
import { HeaderToko } from "@/components/header-toko";
import { useAdminPelanggan, useAktifkanLangganan, useIsAppAdmin, type AdminPelanggan } from "@/hooks/use-langganan";
import { formatBerakhir, labelStatus, validasiDurasi } from "@/lib/langganan";

const fieldClass =
  "min-h-10 rounded-xl bg-surface px-3 font-body-md text-body-md shadow-sm outline-none placeholder:text-outline focus:bg-surface-bright transition-all focus:border-primary";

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
          <span className="truncate font-label-md font-semibold text-label-md text-on-surface">{pelanggan.nama}</span>
          <span className="font-body-sm text-body-sm text-text-secondary">{pelanggan.jenis}</span>
        </div>
        <span className="shrink-0 rounded-full bg-surface-container px-2 py-0.5 font-label-sm font-medium text-label-sm text-on-surface">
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
        <label className="flex flex-col gap-1 font-label-md font-medium text-label-md text-on-surface">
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
        <label className="flex flex-col gap-1 font-label-md font-medium text-label-md text-on-surface">
          Durasi (hari)
          <input
            inputMode="numeric"
            className={fieldClass}
            value={durasi}
            onChange={(e) => setDurasi(e.target.value)}
          />
        </label>
      </div>

      <label className="flex flex-col gap-1 font-label-md font-medium text-label-md text-on-surface">
        Catatan (opsional)
        <input
          className={fieldClass}
          placeholder="Contoh: kohort pilot gelombang 1"
          value={catatan}
          onChange={(e) => setCatatan(e.target.value)}
        />
      </label>

      {!valid.valid && durasi.length > 0 ? (
        <p role="alert" className="font-label-md font-medium text-label-md text-status-danger">
          Durasi harus 1–366 hari.
        </p>
      ) : null}

      {aktifkan.error ? (
        <p role="alert" className="font-label-md font-medium text-label-md text-status-danger">
          Gagal: {aktifkan.error.message}
        </p>
      ) : null}

        <button
          className="min-h-10 rounded-lg bg-primary px-4 font-label-md font-semibold text-label-md text-on-primary disabled:opacity-60"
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
        <p className="font-body-md text-body-md text-text-secondary">Memeriksa akses…</p>
      ) : admin.error ? (
        <p role="alert" className="font-body-md font-medium text-body-md text-status-danger">
          Gagal memeriksa akses. Coba muat ulang.
        </p>
      ) : !admin.data ? (
        <Card className="p-5">
          <h2 className="font-label-lg font-semibold text-label-lg text-on-surface">Tidak berwenang</h2>
          <p className="mt-1 font-body-md text-body-md text-text-secondary">
            Halaman ini hanya untuk admin Gerailo. Hubungi tim bila kamu perlu
            aktivasi langganan.
          </p>
        </Card>
      ) : pelanggan.isPending ? (
        <p className="font-body-md text-body-md text-text-secondary">Memuat pelanggan…</p>
      ) : pelanggan.error ? (
        <p role="alert" className="font-body-md font-medium text-body-md text-status-danger">
          Gagal memuat pelanggan: {pelanggan.error.message}
        </p>
      ) : (pelanggan.data ?? []).length === 0 ? (
        <p className="font-body-md text-body-md text-text-secondary">Belum ada usaha terdaftar.</p>
      ) : (
        <div className="flex flex-col gap-3">
          {(pelanggan.data ?? []).map((satu) => (
            <BarisPelanggan key={satu.business_id} pelanggan={satu} />
          ))}
        </div>
      )}

      <p className="font-body-sm text-body-sm text-text-secondary">
        Slice launch: aktivasi manual, tanpa gateway/invoice. Fitur tidak diblokir
        saat trial habis (soft) — tagihan manual lewat tim Gerailo.
      </p>
    </main>
  );
}
