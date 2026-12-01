// Pengaturan identitas toko & rekening (M8 Task 10) — edit store_profiles +
// bank_accounts via RLS owner. Halaman pembeli /t/:token membaca data ini.
// BUKAN pengaturan profil usaha (businesses) — backlog M1 tetap terpisah.
import { useState } from "react";
import { Link } from "react-router";

import {
  identitasTokoFormSchema,
  rekeningFormSchema,
} from "@gerailo/shared";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { HeaderToko } from "@/components/header-toko";
import {
  useSimpanProfilToko,
  useTambahRekening,
  useToggleRekening,
  useProfilToko,
} from "@/hooks/use-store-profile";
import {
  useHapusQris,
  useQris,
  useToggleQris,
  useUnggahQris,
  useUrlQris,
} from "@/hooks/use-qris";
import { usePrimaryBusiness } from "@/hooks/use-primary-business";

const fieldClass =
  "min-h-12 rounded-control border border-border bg-surface px-3 text-base outline-none focus:border-primary focus:ring-2 focus:ring-primary-soft";

export function SettingsPage() {
  const { business } = usePrimaryBusiness();
  const profil = useProfilToko();

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-6 px-5 py-10">
      <HeaderToko
        judul="Identitas toko"
        deskripsi="Dipakai di halaman transaksi pembeli (nama toko, kontak, dan rekening instruksi pembayaran). Bisa diubah kapan saja."
        kembali={{ to: "/", label: "← Beranda" }}
      />

      {profil.isPending ? (
        <p className="text-sm text-muted">Memuat pengaturan…</p>
      ) : profil.error ? (
        <p role="alert" className="text-sm font-medium text-danger">
          Gagal memuat pengaturan. Coba muat ulang halaman.
        </p>
      ) : (
        <>
          <FormIdentitasToko
            namaUsaha={business?.nama ?? ""}
            profil={profil.data.profil}
          />

          <DaftarRekening rekening={profil.data.rekening} />

          <KartuQris />
        </>
      )}

      <Link
        className="inline-flex min-h-11 items-center justify-center rounded-control border border-border bg-surface px-4 text-sm font-medium text-ink"
        to="/"
      >
        Kembali ke beranda
      </Link>
    </main>
  );
}

function FormIdentitasToko({
  namaUsaha,
  profil,
}: {
  namaUsaha: string;
  profil: { nama_toko: string; kontak: string | null; alamat_singkat: string | null } | null;
}) {
  const [form, setForm] = useState({
    nama_toko: profil?.nama_toko ?? namaUsaha,
    kontak: profil?.kontak ?? "",
    alamat_singkat: profil?.alamat_singkat ?? "",
  });
  const [galat, setGalat] = useState<string | null>(null);
  const [sukses, setSukses] = useState<string | null>(null);
  const simpan = useSimpanProfilToko();

  return (
    <Card className="flex flex-col gap-4 p-5">
      <div className="flex flex-col gap-1">
        <h2 className="text-base font-semibold text-ink">Profil toko</h2>
        <p className="text-xs text-muted">
          {`Nama toko tampil di header halaman pembeli. Default: nama usaha (${namaUsaha}).`}
        </p>
      </div>

      <label className="flex flex-col gap-1.5 text-sm font-medium text-ink">
        Nama toko
        <input
          autoComplete="organization"
          className={fieldClass}
          value={form.nama_toko}
          onChange={(e) => setForm({ ...form, nama_toko: e.target.value })}
        />
      </label>

      <label className="flex flex-col gap-1.5 text-sm font-medium text-ink">
        Kontak / nomor WhatsApp toko (opsional)
        <input
          inputMode="tel"
          placeholder="0812-9999-8888"
          className={fieldClass}
          value={form.kontak}
          onChange={(e) => setForm({ ...form, kontak: e.target.value })}
        />
      </label>

      <label className="flex flex-col gap-1.5 text-sm font-medium text-ink">
        Alamat singkat (opsional)
        <input
          placeholder="Jl. Sosis 1, Bekasi"
          className={fieldClass}
          value={form.alamat_singkat}
          onChange={(e) => setForm({ ...form, alamat_singkat: e.target.value })}
        />
      </label>

      {galat ? (
        <p role="alert" className="text-sm font-medium text-danger">
          {galat}
        </p>
      ) : null}
      {sukses ? (
        <p className="text-sm font-medium text-success">{sukses}</p>
      ) : null}

      <Button
        disabled={simpan.isPending}
        onClick={() => {
          setGalat(null);
          setSukses(null);

          const parsed = identitasTokoFormSchema.safeParse({
            nama_toko: form.nama_toko,
            kontak: form.kontak,
            alamat_singkat: form.alamat_singkat,
            bank: "",
            nomor_rekening: "",
            atas_nama: "",
          });

          if (!parsed.success) {
            setGalat(
              parsed.error.issues[0]?.message ?? "Periksa kembali data toko.",
            );
            return;
          }

          simpan.mutate(
            {
              nama_toko: parsed.data.nama_toko,
              kontak: parsed.data.kontak === "" ? null : parsed.data.kontak ?? null,
              alamat_singkat:
                parsed.data.alamat_singkat === ""
                  ? null
                  : parsed.data.alamat_singkat ?? null,
            },
            {
              onSuccess: () =>
                setSukses("Profil toko tersimpan — halaman pembeli ikut berubah."),
              onError: (e) =>
                setGalat(e instanceof Error ? e.message : "Gagal menyimpan."),
            },
          );
        }}
      >
        {simpan.isPending ? "Menyimpan…" : "Simpan profil toko"}
      </Button>
    </Card>
  );
}

function DaftarRekening({
  rekening,
}: {
  rekening: {
    id: string;
    bank: string;
    nomor_rekening: string;
    atas_nama: string;
    aktif: boolean;
  }[];
}) {
  const [form, setForm] = useState({ bank: "", nomor_rekening: "", atas_nama: "" });
  const [galat, setGalat] = useState<string | null>(null);
  const tambah = useTambahRekening();
  const toggle = useToggleRekening();

  return (
    <Card className="flex flex-col gap-4 p-5">
      <div className="flex flex-col gap-1">
        <h2 className="text-base font-semibold text-ink">Rekening pembayaran</h2>
        <p className="text-xs text-muted">
          Rekening aktif tampil sebagai instruksi bayar di halaman pembeli.
          Nonaktifkan bila salah — jangan dihapus.
        </p>
      </div>

      {rekening.length === 0 ? (
        <p className="text-sm text-muted">
          Belum ada rekening. Buyer akan diminta menghubungi toko.
        </p>
      ) : (
        <ul className="flex flex-col gap-2">
          {rekening.map((rek) => (
            <li
              key={rek.id}
              className="flex items-center justify-between gap-2 rounded-control border border-border bg-background p-3"
            >
              <div className="min-w-0">
                <p className="text-sm font-semibold text-ink">
                  {rek.bank}{" "}
                  <span className="text-xs font-normal text-muted">
                    ({rek.aktif ? "aktif" : "nonaktif"})
                  </span>
                </p>
                <p className="font-mono text-sm text-ink tabular-nums">
                  {rek.nomor_rekening}
                </p>
                <p className="text-xs text-muted">a.n. {rek.atas_nama}</p>
              </div>
              <Button
                variant={rek.aktif ? "secondary" : "primary"}
                size="sm"
                disabled={toggle.isPending}
                onClick={() =>
                  toggle.mutate(
                    { id: rek.id, aktif: !rek.aktif },
                    {
                      onError: (e) =>
                        setGalat(
                          e instanceof Error ? e.message : "Gagal mengubah rekening.",
                        ),
                    },
                  )
                }
              >
                {rek.aktif ? "Nonaktifkan" : "Aktifkan"}
              </Button>
            </li>
          ))}
        </ul>
      )}

      <div className="flex flex-col gap-2 border-t border-border pt-3">
        <p className="text-sm font-medium text-ink">Tambah rekening baru</p>
        <input
          placeholder="Nama bank (BCA)"
          className={fieldClass}
          value={form.bank}
          onChange={(e) => setForm({ ...form, bank: e.target.value })}
        />
        <input
          inputMode="numeric"
          placeholder="Nomor rekening"
          className={fieldClass}
          value={form.nomor_rekening}
          onChange={(e) => setForm({ ...form, nomor_rekening: e.target.value })}
        />
        <input
          placeholder="Atas nama (a.n.)"
          className={fieldClass}
          value={form.atas_nama}
          onChange={(e) => setForm({ ...form, atas_nama: e.target.value })}
        />
        {galat ? (
          <p role="alert" className="text-xs font-medium text-danger">
            {galat}
          </p>
        ) : null}
        <Button
          variant="secondary"
          disabled={tambah.isPending}
          onClick={() => {
            setGalat(null);

            const parsed = rekeningFormSchema.safeParse(form);

            if (!parsed.success) {
              setGalat(
                parsed.error.issues[0]?.message ?? "Periksa kembali data rekening.",
              );
              return;
            }

            tambah.mutate(parsed.data, {
              onSuccess: () => {
                setForm({ bank: "", nomor_rekening: "", atas_nama: "" });
              },
              onError: (e) =>
                setGalat(
                  e instanceof Error ? e.message : "Gagal menambah rekening.",
                ),
            });
          }}
        >
          {tambah.isPending ? "Menyimpan…" : "Tambah rekening"}
        </Button>
      </div>
    </Card>
  );
}

// QRIS seller (opsional): upload/ganti/nonaktif/hapus. Tampil ke pembeli di
// halaman /t/:token (Worker menandatangani URL hanya saat aktif).
function KartuQris() {
  const qris = useQris();
  const url = useUrlQris(qris.data?.image_path ?? null);
  const unggah = useUnggahQris();
  const toggle = useToggleQris();
  const hapus = useHapusQris();
  const [galat, setGalat] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const pilih = (berkas: File | undefined) => {
    if (!berkas) {
      return;
    }

    setGalat(null);
    setInfo(null);
    unggah.mutate(
      { berkas, lama: qris.data ?? null },
      {
        onSuccess: () =>
          setInfo("QRIS tersimpan. Pembeli melihatnya di halaman pembayaran."),
        onError: (e) =>
          setGalat(e instanceof Error ? e.message : "Gagal mengunggah QRIS."),
      },
    );
  };

  const data = qris.data;

  return (
    <Card className="flex flex-col gap-3 p-5">
      <div className="flex flex-col gap-1">
        <h2 className="text-base font-semibold text-ink">QRIS (opsional)</h2>
        <p className="text-xs text-muted">
          Pembeli bisa scan QRIS di halaman pembayaran. Tetap opsional —
          pencatatan uang dilakukan manual oleh Anda.
        </p>
      </div>

      {qris.isPending ? (
        <p className="text-sm text-muted">Memuat QRIS…</p>
      ) : qris.error ? (
        <p role="alert" className="text-sm font-medium text-danger">
          Gagal memuat QRIS. Coba muat ulang halaman.
        </p>
      ) : data ? (
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm font-medium text-ink">QRIS toko</p>
            <span
              className={
                "rounded-full px-2 py-0.5 text-xs font-semibold " +
                (data.aktif
                  ? "bg-success/10 text-success"
                  : "bg-muted/10 text-muted")
              }
            >
              {data.aktif ? "Tampil ke pembeli" : "Nonaktif"}
            </span>
          </div>

          {url.data ? (
            <img
              alt="QRIS toko"
              className="max-h-64 w-auto self-start rounded-control border border-border bg-white p-2"
              src={url.data}
            />
          ) : (
            <p className="text-xs text-muted">Menyiapkan pratinjau…</p>
          )}

          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex min-h-9 cursor-pointer items-center justify-center rounded-control border border-border bg-surface px-3 text-xs font-semibold text-ink">
              Ganti gambar QRIS
              <input
                accept="image/jpeg,image/png"
                className="hidden"
                onChange={(event) => pilih(event.target.files?.[0])}
                type="file"
              />
            </label>
            <Button
              disabled={toggle.isPending}
              onClick={() => {
                setGalat(null);
                setInfo(null);
                toggle.mutate(
                  { id: data.id, aktif: !data.aktif },
                  {
                    onSuccess: () =>
                      setInfo(
                        data.aktif
                          ? "QRIS dinonaktifkan. Pembeli tidak melihatnya lagi."
                          : "QRIS diaktifkan kembali.",
                      ),
                    onError: (e) =>
                      setGalat(
                        e instanceof Error
                          ? e.message
                          : "Gagal mengubah status QRIS.",
                      ),
                  },
                );
              }}
              size="sm"
              type="button"
              variant="secondary"
            >
              {data.aktif ? "Nonaktifkan QRIS" : "Aktifkan QRIS"}
            </Button>
            <Button
              disabled={hapus.isPending}
              onClick={() => {
                if (!window.confirm("Hapus QRIS toko?")) {
                  return;
                }

                setGalat(null);
                setInfo(null);
                hapus.mutate(data, {
                  onSuccess: () => setInfo("QRIS dihapus."),
                  onError: (e) =>
                    setGalat(
                      e instanceof Error ? e.message : "Gagal menghapus QRIS.",
                    ),
                });
              }}
              size="sm"
              type="button"
              variant="secondary"
            >
              Hapus QRIS
            </Button>
          </div>
        </div>
      ) : (
        <label className="flex min-h-28 cursor-pointer flex-col items-center justify-center gap-1 rounded-control border border-dashed border-border bg-surface px-4 py-6 text-center">
          <span className="text-sm font-semibold text-ink">
            Unggah gambar QRIS
          </span>
          <span className="text-xs text-muted">
            JPG atau PNG, maksimal 1 MB. Bisa dihapus kapan saja.
          </span>
          <input
            accept="image/jpeg,image/png"
            className="hidden"
            onChange={(event) => pilih(event.target.files?.[0])}
            type="file"
          />
        </label>
      )}

      {galat ? (
        <p role="alert" className="text-sm font-medium text-danger">
          {galat}
        </p>
      ) : null}
      {info ? <p className="text-sm font-medium text-success">{info}</p> : null}
      {unggah.isPending ? (
        <p className="text-sm text-muted">Mengunggah QRIS…</p>
      ) : null}
    </Card>
  );
}
