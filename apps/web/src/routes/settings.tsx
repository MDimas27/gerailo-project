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
import {
  useSimpanProfilToko,
  useTambahRekening,
  useToggleRekening,
  useProfilToko,
} from "@/hooks/use-store-profile";
import { usePrimaryBusiness } from "@/hooks/use-primary-business";

const fieldClass =
  "min-h-12 rounded-control border border-border bg-surface px-3 text-base outline-none focus:border-primary focus:ring-2 focus:ring-primary-soft";

export function SettingsPage() {
  const { business } = usePrimaryBusiness();
  const profil = useProfilToko();

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-6 px-5 py-10">
      <header className="flex flex-col gap-1">
        <p className="text-sm font-semibold uppercase tracking-wide text-primary">
          Pengaturan
        </p>
        <h1 className="text-2xl font-semibold text-ink">Identitas toko</h1>
        <p className="text-sm text-muted">
          Dipakai di halaman transaksi pembeli (nama toko, kontak, dan
          rekening instruksi pembayaran). Bisa diubah kapan saja.
        </p>
      </header>

      {profil.isPending ? (
        <p className="text-sm text-muted">Memuat pengaturan…</p>
      ) : profil.error ? (
        <p role="alert" className="text-sm font-medium text-danger">
          Gagal memuat pengaturan. Coba muat ulang halaman.
        </p>
      ) : (
        <>
          <FormIdentitasToko
            businessId={business?.id ?? ""}
            namaUsaha={business?.nama ?? ""}
            profil={profil.data.profil}
          />

          <DaftarRekening rekening={profil.data.rekening} />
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
  businessId,
  namaUsaha,
  profil,
}: {
  businessId: string;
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
          Nama toko tampil di header halaman pembeli. Default: nama usaha
          {" ("}{namaUsaha}{"})"}.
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
      {businessId ? null : null}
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
