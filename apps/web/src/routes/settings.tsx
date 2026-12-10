// Pengaturan identitas toko & rekening (M8 Task 10) — edit store_profiles +
// bank_accounts via RLS owner. Halaman pembeli /t/:token membaca data ini.
// BUKAN pengaturan profil usaha (businesses) — backlog M1 tetap terpisah.
import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router";

import {
  identitasTokoFormSchema,
  rekeningFormSchema,
  tautanWaKatalog,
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
import { useBusinesses } from "@/hooks/use-businesses";
import { useLanggananSaya } from "@/hooks/use-langganan";
import { ringkasLangganan } from "@/lib/langganan";
import {
  useHapusLogo,
  useSimpanDeskripsiToko,
  useSimpanKatalogToko,
  useSimpanProfilUsaha,
  useUnggahLogo,
} from "@/hooks/use-profil-usaha";
import { Copy, ExternalLink, QrCode, Share2 } from "lucide-react";
import { KartuUploadGambar } from "@/components/kartu-upload-gambar";
import { BUCKET_GAMBAR, urlGambarPublik } from "@/lib/katalog-media";
import { batasDeskripsi, profilUsahaSchema } from "@/lib/profil-usaha";

const fieldClass =
  "min-h-12 rounded-xl bg-surface px-3 font-body-md text-body-md shadow-sm outline-none placeholder:text-outline focus:bg-surface-bright transition-all";

// Label jenis usaha (presentasi; pola map lokal sama dengan home.tsx).
const jenisLabel: Record<string, string> = {
  makanan: "Makanan / minuman",
  fashion: "Fashion",
  kerajinan: "Kerajinan",
  lainnya: "Lainnya",
};

export function SettingsPage() {
  const { business } = usePrimaryBusiness();
  const profil = useProfilToko();

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-6 px-5 py-10">
      <HeaderToko
        judul="Pengaturan usaha"
        deskripsi="Profil usaha (internal), identitas toko yang dilihat pembeli, dan pengaturan katalog publik."
        kembali={{ to: "/", label: "← Beranda" }}
      />

      {profil.data?.profil ? (
        <>
          <section className="flex items-center gap-3 rounded-2xl bg-surface p-4 shadow-sm">
            {profil.data.profil.logo_path ? (
              <img
                alt={`Logo ${profil.data.profil.nama_toko}`}
                className="size-16 shrink-0 rounded-full object-cover"
                src={urlGambarPublik(profil.data.profil.logo_path)}
              />
            ) : (
              <span className="flex size-16 shrink-0 items-center justify-center rounded-full bg-secondary-container font-headline-sm font-bold text-headline-sm text-primary">
                {(profil.data.profil.nama_toko ?? business?.nama ?? "T").slice(0, 1).toUpperCase()}
              </span>
            )}
            <div className="min-w-0 flex-1">
              <p className="truncate font-label-lg font-bold text-label-lg text-on-surface">
                {profil.data.profil.nama_toko}
              </p>
              <p className="truncate font-body-sm text-body-sm text-text-secondary">
                {business ? (jenisLabel[business.jenis] ?? business.jenis) : ""} ·{" "}
                {profil.data.profil.katalog_aktif
                  ? "Katalog publik aktif"
                  : "Katalog publik nonaktif"}
              </p>
            </div>
          </section>

          <KartuWaUsaha kontak={profil.data.profil.kontak} />
        </>
      ) : null}

      <FormProfilUsaha />

      {profil.isPending ? (
        <p className="font-body-md font-medium text-body-md text-text-secondary">Memuat pengaturan…</p>
      ) : profil.error ? (
        <p role="alert" className="font-body-md font-medium text-body-md text-status-danger">
          Gagal memuat pengaturan. Coba muat ulang halaman.
        </p>
      ) : (
        <>
          <FormIdentitasToko
            namaUsaha={business?.nama ?? ""}
            profil={profil.data.profil}
          />

          {profil.data.profil ? (
            <KartuKatalogPublik
              aktifAwal={profil.data.profil.katalog_aktif}
              namaToko={profil.data.profil.nama_toko}
              slugAwal={profil.data.profil.slug ?? ""}
            />
          ) : null}

          <DaftarRekening rekening={profil.data.rekening} />

          <KartuQris />

          <KartuLangganan businessId={business?.id} />
        </>
      )}

      <p className="border-t border-border pt-4 font-body-sm text-body-sm text-text-secondary">
        <Link className="underline decoration-dotted" to="/privasi">
          Kebijakan Privasi
        </Link>{" "}
        ·{" "}
        <Link className="underline decoration-dotted" to="/syarat">
          Syarat Layanan
        </Link>
      </p>

    </main>
  );
}

// Kartu ringkas nomor WhatsApp usaha (wa.me) — membaca `store_profiles.kontak`
// yang SUDAH dimuat useProfilToko (nol query baru). Tanpa fabrikasi: kosong =
// empty-state jujur + arahkan ke form Identitas toko di bawah.
function KartuWaUsaha({ kontak }: { kontak: string | null }) {
  const [tersalin, setTersalin] = useState(false);
  const wa = kontak ? tautanWaKatalog(kontak, "") : null;

  const salin = async () => {
    if (!kontak) {
      return;
    }
    try {
      await navigator.clipboard.writeText(kontak);
      setTersalin(true);
      window.setTimeout(() => setTersalin(false), 2000);
    } catch {
      setTersalin(false);
    }
  };

  return (
    <section className="flex flex-col gap-2 rounded-2xl bg-surface p-4 shadow-sm">
      <h2 className="font-label-lg font-semibold text-label-lg text-on-surface">Nomor WhatsApp Usaha</h2>
      {kontak ? (
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate font-label-lg font-semibold text-label-lg text-on-surface">{kontak}</p>
            {wa ? (
              <a
                className="font-label-md font-medium text-label-md text-primary underline decoration-dotted"
                href={wa}
                rel="noreferrer"
                target="_blank"
              >
                Buka WhatsApp
              </a>
            ) : null}
          </div>
          <button
            className="shrink-0 rounded-xl bg-surface-container px-3 py-1.5 font-label-md text-label-md text-primary"
            onClick={() => void salin()}
            type="button"
          >
            {tersalin ? "Tersalin" : "Salin"}
          </button>
        </div>
      ) : (
        <p className="font-body-md font-medium text-body-md text-text-secondary">
          Belum diisi — lengkapi nomor WA di bagian <strong>Identitas toko</strong> di bawah.
        </p>
      )}
      <p className="font-body-sm text-body-sm text-text-secondary">
        Digunakan untuk tombol pesan katalog &amp; kirim link pelacakan pelanggan.
      </p>
    </section>
  );
}

// Profil usaha (internal) — businesses; identitas publik & logo ada di
// FormIdentitasToko; deskripsi dua-lapis (UI maxlength + CHECK DB 0020).
function FormProfilUsaha() {
  const businesses = useBusinesses();
  const profil = useProfilToko();
  const business = businesses.data?.[0];

  if (businesses.isPending || profil.isPending) {
    return (
      <Card>
        <p className="font-body-md font-medium text-body-md text-text-secondary">Memuat profil usaha…</p>
      </Card>
    );
  }

  if (businesses.error || profil.error || !business) {
    return (
      <Card>
        <p className="font-body-md font-medium text-body-md text-status-danger" role="alert">
          Gagal memuat profil usaha. Coba muat ulang halaman.
        </p>
      </Card>
    );
  }

  return <FormProfilFields business={business} />;
}

function FormProfilFields({
  business,
}: {
  business: { nama: string; jenis: string; metode_bayar: string };
}) {
  const [nama, setNama] = useState(business.nama);
  const [jenis, setJenis] = useState(business.jenis);
  const [metode, setMetode] = useState(business.metode_bayar);
  const [galat, setGalat] = useState<string | null>(null);
  const [sukses, setSukses] = useState<string | null>(null);
  const [sibuk, setSibuk] = useState(false);

  const simpanUsaha = useSimpanProfilUsaha();

  const kirim = async (event: FormEvent) => {
    event.preventDefault();
    setGalat(null);
    setSukses(null);

    const hasil = profilUsahaSchema.safeParse({
      nama,
      jenis,
      metode_bayar: metode,
    });

    if (!hasil.success) {
      setGalat("Periksa nama (1–120) dan jenis usaha (1–60).");
      return;
    }

    setSibuk(true);
    try {
      await simpanUsaha.mutateAsync({
        nama: hasil.data.nama,
        jenis: hasil.data.jenis,
        metode_bayar: hasil.data.metode_bayar,
      });
      setSukses("Data usaha tersimpan.");
    } catch (error) {
      setGalat(error instanceof Error ? error.message : "Gagal menyimpan data usaha.");
    } finally {
      setSibuk(false);
    }
  };

  return (
    <Card className="flex flex-col gap-4">
      <div>
        <h2 className="font-label-lg font-semibold text-label-lg text-on-surface">Profil usaha</h2>
        <p className="mt-0.5 font-body-sm text-body-sm text-text-secondary">
          Data dasar usaha untuk pencatatan internal. Tidak tampil di halaman
          pembeli maupun katalog.
        </p>
      </div>

      <form className="flex flex-col gap-3" onSubmit={(event) => void kirim(event)}>
        <label className="flex flex-col gap-1 font-body-md font-medium text-body-md text-on-surface">
          Nama usaha
          <input
            className={fieldClass}
            maxLength={120}
            onChange={(event) => setNama(event.target.value)}
            required
            value={nama}
          />
        </label>

        <label className="flex flex-col gap-1 font-body-md font-medium text-body-md text-on-surface">
          Jenis usaha
          <input
            className={fieldClass}
            maxLength={60}
            onChange={(event) => setJenis(event.target.value)}
            required
            value={jenis}
          />
        </label>

        <label className="flex flex-col gap-1 font-body-md font-medium text-body-md text-on-surface">
          Metode pembayaran utama
          <select
            className={fieldClass}
            onChange={(event) => setMetode(event.target.value)}
            value={metode}
          >
            <option value="TRANSFER">Transfer bank</option>
            <option value="COD">COD</option>
            <option value="QRIS">QRIS</option>
            <option value="LAINNYA">Lainnya</option>
          </select>
        </label>

        <div className="flex flex-wrap items-center gap-3">
          <Button disabled={sibuk} type="submit">
            {sibuk ? "Menyimpan..." : "Simpan profil usaha"}
          </Button>
          {sukses ? <p className="font-body-md font-medium text-body-md text-status-success">{sukses}</p> : null}
        </div>

        {galat ? (
          <p className="font-body-md font-medium text-body-md text-status-danger" role="alert">
            {galat}
          </p>
        ) : null}
      </form>
    </Card>
  );
}

function FormIdentitasToko({
  namaUsaha,
  profil,
}: {
  namaUsaha: string;
  profil: {
    nama_toko: string;
    kontak: string | null;
    alamat_singkat: string | null;
    deskripsi_singkat: string | null;
    logo_path: string | null;
  } | null;
}) {
  const [form, setForm] = useState({
    nama_toko: profil?.nama_toko ?? namaUsaha,
    kontak: profil?.kontak ?? "",
    alamat_singkat: profil?.alamat_singkat ?? "",
  });
  const [deskripsi, setDeskripsi] = useState(profil?.deskripsi_singkat ?? "");
  const [galat, setGalat] = useState<string | null>(null);
  const [sukses, setSukses] = useState<string | null>(null);
  const simpan = useSimpanProfilToko();
  const simpanDeskripsi = useSimpanDeskripsiToko();
  const unggahLogo = useUnggahLogo();
  const hapusLogo = useHapusLogo();

  return (
    <Card className="flex flex-col gap-4 p-5">
      <div className="flex flex-col gap-1">
        <h2 className="font-label-lg font-semibold text-label-lg text-on-surface">Identitas toko</h2>
        <p className="font-body-sm text-body-sm text-text-secondary">
          Yang dilihat pembeli di halaman transaksi (/t/…) dan katalog publik
          (/toko/…). Default nama toko: nama usaha (
          {namaUsaha}).
        </p>
      </div>

      <label className="flex flex-col gap-1.5 font-body-md font-medium text-body-md text-on-surface">
        Nama toko (tampil ke pembeli)
        <input
          autoComplete="organization"
          className={fieldClass}
          value={form.nama_toko}
          onChange={(e) => setForm({ ...form, nama_toko: e.target.value })}
        />
      </label>

      <label className="flex flex-col gap-1.5 font-body-md font-medium text-body-md text-on-surface">
        Kontak / nomor WhatsApp toko (opsional)
        <input
          inputMode="tel"
          placeholder="0812-9999-8888"
          className={fieldClass}
          value={form.kontak}
          onChange={(e) => setForm({ ...form, kontak: e.target.value })}
        />
      </label>

      <label className="flex flex-col gap-1.5 font-body-md font-medium text-body-md text-on-surface">
        Alamat singkat (opsional)
        <input
          placeholder="Jl. Sosis 1, Bekasi"
          className={fieldClass}
          value={form.alamat_singkat}
          onChange={(e) => setForm({ ...form, alamat_singkat: e.target.value })}
        />
      </label>

      <label className="flex flex-col gap-1.5 font-body-md font-medium text-body-md text-on-surface">
        Deskripsi singkat toko (maks {batasDeskripsi})
        <textarea
          className={`${fieldClass} min-h-20 py-2`}
          maxLength={batasDeskripsi}
          onChange={(event) => setDeskripsi(event.target.value)}
          placeholder="Contoh: Sambal rumahan tanpa pengawet, kirim se-Indonesia."
          value={deskripsi}
        />
        <span className="font-body-sm font-normal text-body-sm text-text-secondary">
          {deskripsi.length}/{batasDeskripsi} — tampil di header katalog publik.
        </span>
      </label>

      <KartuUploadGambar
        altGambar="Logo toko"
        bucket={BUCKET_GAMBAR}
        deskripsi="Tampil di header aplikasi dan katalog publik. JPG/PNG/WebP maks 1 MB."
        judul="Logo toko"
        onHapus={() => hapusLogo.mutateAsync()}
        onUnggah={(berkas) => unggahLogo.mutateAsync(berkas)}
        path={profil?.logo_path ?? null}
      />

      {galat ? (
        <p role="alert" className="font-body-md font-medium text-body-md text-status-danger">
          {galat}
        </p>
      ) : null}
      {sukses ? (
        <p className="font-body-md font-medium text-body-md text-status-success">{sukses}</p>
      ) : null}

      <Button
        disabled={simpan.isPending || simpanDeskripsi.isPending}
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

          if (deskripsi.length > batasDeskripsi) {
            setGalat(`Deskripsi maksimal ${batasDeskripsi} karakter.`);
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
              onSuccess: () => {
                simpanDeskripsi.mutate(deskripsi, {
                  onSuccess: () =>
                    setSukses(
                      "Identitas toko tersimpan — halaman transaksi & katalog ikut berubah.",
                    ),
                  onError: (e) =>
                    setGalat(
                      e instanceof Error
                        ? e.message
                        : "Identitas tersimpan, tetapi deskripsi gagal.",
                    ),
                });
              },
              onError: (e) =>
                setGalat(e instanceof Error ? e.message : "Gagal menyimpan."),
            },
          );
        }}
      >
        {simpan.isPending || simpanDeskripsi.isPending
          ? "Menyimpan…"
          : "Simpan identitas toko"}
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
        <h2 className="font-label-lg font-semibold text-label-lg text-on-surface">Rekening pembayaran</h2>
        <p className="font-body-sm text-body-sm text-text-secondary">
          Rekening aktif tampil sebagai instruksi bayar di halaman pembeli.
          Nonaktifkan bila salah — jangan dihapus.
        </p>
      </div>

      {rekening.length === 0 ? (
        <p className="font-body-md font-medium text-body-md text-text-secondary">
          Belum ada rekening. Buyer akan diminta menghubungi toko.
        </p>
      ) : (
        <ul className="flex flex-col gap-2">
          {rekening.map((rek) => (
            <li
              key={rek.id}
              className="flex items-center justify-between gap-2 rounded-xl bg-surface-container-low p-3"
            >
              <div className="min-w-0">
                <p className="font-label-lg font-semibold text-label-lg text-on-surface">
                  {rek.bank}{" "}
                  <span className="font-body-sm font-normal text-body-sm text-text-secondary">
                    ({rek.aktif ? "aktif" : "nonaktif"})
                  </span>
                </p>
                <p className="font-mono text-sm text-on-surface tabular-nums">
                  {rek.nomor_rekening}
                </p>
                <p className="font-body-sm text-body-sm text-text-secondary">a.n. {rek.atas_nama}</p>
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
        <p className="font-body-md font-medium text-body-md text-on-surface">Tambah rekening baru</p>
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
          <p role="alert" className="font-label-sm font-medium text-label-sm text-status-danger">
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
        <h2 className="font-label-lg font-semibold text-label-lg text-on-surface">QRIS (opsional)</h2>
        <p className="font-body-sm text-body-sm text-text-secondary">
          Pembeli bisa scan QRIS di halaman pembayaran. Tetap opsional —
          pencatatan uang dilakukan manual oleh Anda.
        </p>
      </div>

      {qris.isPending ? (
        <p className="font-body-md font-medium text-body-md text-text-secondary">Memuat QRIS…</p>
      ) : qris.error ? (
        <p role="alert" className="font-body-md font-medium text-body-md text-status-danger">
          Gagal memuat QRIS. Coba muat ulang halaman.
        </p>
      ) : data ? (
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2">
            <p className="font-body-md font-medium text-body-md text-on-surface">QRIS toko</p>
            <span
              className={
                "rounded-full px-2 py-0.5 text-xs font-semibold " +
                (data.aktif
                  ? "bg-status-success/10 text-status-success"
                  : "bg-surface-container text-text-secondary")
              }
            >
              {data.aktif ? "Tampil ke pembeli" : "Nonaktif"}
            </span>
          </div>

          {url.data ? (
            <img
              alt="QRIS toko"
              className="max-h-64 w-auto self-start rounded-xl bg-white p-2 shadow-sm"
              src={url.data}
            />
          ) : (
            <p className="font-body-sm text-body-sm text-text-secondary">Menyiapkan pratinjau…</p>
          )}

          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex min-h-9 cursor-pointer items-center justify-center rounded-xl bg-surface-container px-3 font-label-md text-label-md text-on-surface-variant">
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
        <label className="flex min-h-28 cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-border bg-surface px-4 py-6 text-center">
          <span className="font-label-lg font-semibold text-label-lg text-on-surface">
            Unggah gambar QRIS
          </span>
          <span className="font-body-sm text-body-sm text-text-secondary">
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
        <p role="alert" className="font-body-md font-medium text-body-md text-status-danger">
          {galat}
        </p>
      ) : null}
      {info ? <p className="font-body-md font-medium text-body-md text-status-success">{info}</p> : null}
      {unggah.isPending ? (
        <p className="font-body-md font-medium text-body-md text-text-secondary">Mengunggah QRIS…</p>
      ) : null}
    </Card>
  );
}

// M9 Fase 1 — katalog publik seller: slug, toggle katalog_aktif, salin link,
// Share WhatsApp, QR (dinamis; chunk `qrcode` hanya dimuat di halaman ini —
// ACC Q3①), preview. QR = aset publikasi seller (kemasan/poster/status WA/bio).
const POLA_SLUG = /^[a-z0-9][a-z0-9-]{1,48}$/;

function KartuKatalogPublik({
  slugAwal,
  aktifAwal,
  namaToko,
}: {
  slugAwal: string;
  aktifAwal: boolean;
  namaToko: string;
}) {
  const simpan = useSimpanKatalogToko();
  const [slug, setSlug] = useState(slugAwal);
  const [aktif, setAktif] = useState(aktifAwal);
  const [info, setInfo] = useState<string | null>(null);
  const [galat, setGalat] = useState<string | null>(null);
  const [qr, setQr] = useState<string | null>(null);

  const link = `${window.location.origin}/toko/${slug}`;
  const slugValid = POLA_SLUG.test(slug);

  // QR dibuat otomatis saat slug valid (tidak perlu klik) — seller langsung
  // melihat aset untuk ditempel di kemasan/poster/status WA/bio sosmed.
  useEffect(() => {
    if (!slugValid) {
      return;
    }

    let batal = false;

    void import("qrcode")
      .then((QRCode) => QRCode.toDataURL(link, { width: 512, margin: 1 }))
      .then((url) => {
        if (!batal) {
          setQr(url);
        }
      })
      .catch(() => {
        if (!batal) {
          setGalat("Gagal membuat QR. Coba muat ulang halaman.");
        }
      });

    return () => {
      batal = true;
    };
  }, [link, slugValid]);

  const simpanSlug = async () => {
    setInfo(null);
    setGalat(null);

    if (!POLA_SLUG.test(slug)) {
      setGalat("Slug 3–49 karakter: huruf kecil, angka, tanda hubung.");
      return;
    }

    try {
      await simpan.mutateAsync({ slug, katalog_aktif: aktif });
      setInfo("Slug katalog tersimpan.");
    } catch (e) {
      const pesan = e instanceof Error ? e.message : "";
      setGalat(
        pesan.includes("duplicate") || pesan.includes("23505")
          ? "Slug sudah dipakai toko lain. Pilih slug berbeda."
          : "Gagal menyimpan slug. Coba lagi.",
      );
    }
  };

  const toggleKatalog = async () => {
    const baru = !aktif;
    setInfo(null);
    setGalat(null);

    try {
      await simpan.mutateAsync({ slug, katalog_aktif: baru });
      setAktif(baru);
      setInfo(
        baru
          ? "Katalog aktif — halaman publik tayang."
          : "Katalog dimatikan — halaman publik 404.",
      );
    } catch {
      setGalat("Gagal mengubah status katalog. Coba lagi.");
    }
  };

  const salin = async () => {
    setInfo(null);
    setGalat(null);

    try {
      await navigator.clipboard.writeText(link);
      setInfo("Link katalog disalin.");
    } catch {
      setGalat("Gagal menyalin link. Salin manual dari kolom link.");
    }
  };

  return (
    <Card className="flex flex-col gap-3">
      <div>
        <h2 className="font-label-lg font-semibold text-label-lg text-on-surface">Katalog publik</h2>
        <p className="font-body-sm text-body-sm text-text-secondary">
          Halaman daftar produk untuk dibagikan ke pembeli:{" "}
          <span className="font-mono">/toko/{slug || "slug"}</span>. Produk
          diatur di menu <strong>Produk</strong> (centang "Tampilkan di
          katalog"). Status: {aktif ? "aktif" : "mati (404)"}.
        </p>
      </div>

      <label className="flex flex-col gap-1 font-body-md font-medium text-body-md text-on-surface">
        Slug katalog
        <input
          className={fieldClass}
          onChange={(event) =>
            setSlug(
              event.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""),
            )
          }
          placeholder="toko-bu-siti"
          value={slug}
        />
      </label>
      <p className="break-all font-body-sm text-body-sm text-text-secondary">Link: {link}</p>

      <div className="flex flex-wrap gap-2">
        <Button
          disabled={simpan.isPending}
          onClick={() => void simpanSlug()}
          size="sm"
          type="button"
          variant="secondary"
        >
          Simpan slug
        </Button>
        <Button
          onClick={() => void salin()}
          size="sm"
          type="button"
          variant="secondary"
        >
          <Copy aria-hidden="true" className="size-3.5" />
          Salin link
        </Button>
        <a
          className="inline-flex min-h-9 items-center justify-center gap-1.5 rounded-xl bg-surface-container px-3 font-label-lg font-semibold text-label-lg text-on-surface-variant"
          href={`https://wa.me/?text=${encodeURIComponent(
            `Lihat katalog ${namaToko || "toko kami"}: ${link}`,
          )}`}
          rel="noreferrer"
          target="_blank"
        >
          <Share2 aria-hidden="true" className="size-3.5" />
          Share WhatsApp
        </a>
        <a
          className="inline-flex min-h-9 items-center justify-center gap-1.5 rounded-xl bg-surface-container px-3 font-label-lg font-semibold text-label-lg text-on-surface-variant"
          href={`/toko/${slug}`}
          rel="noreferrer"
          target="_blank"
        >
          <ExternalLink aria-hidden="true" className="size-3.5" />
          Preview
        </a>
      </div>

      <Button
        onClick={() => void toggleKatalog()}
        size="sm"
        type="button"
        variant="secondary"
      >
        {aktif ? "Matikan katalog (404)" : "Aktifkan katalog"}
      </Button>

      <div className="flex flex-col gap-2 rounded-xl bg-surface-container-low p-3">
        <p className="font-label-lg font-semibold text-label-lg text-on-surface">QR katalog</p>
        <p className="font-body-sm text-body-sm text-text-secondary">
          Scan untuk membuka katalog. Tempel di kemasan, poster, status WA, atau
          bio sosmed.
        </p>

        {slugValid ? (
          qr ? (
            <div className="flex flex-col items-center gap-2 pt-1">
              <img
                alt="QR katalog publik"
                className="h-40 w-40 rounded-lg bg-white p-1 shadow-sm"
                src={qr}
              />
              <a
                className="inline-flex min-h-9 items-center justify-center rounded-xl bg-surface-container px-3 font-label-md font-semibold text-label-md text-primary"
                download={`qr-${slug || "katalog"}.png`}
                href={qr}
              >
                <QrCode aria-hidden="true" className="mr-1 size-3.5" />
                Unduh QR PNG
              </a>
            </div>
          ) : (
            <p className="font-body-sm text-body-sm text-text-secondary">Membuat QR…</p>
          )
        ) : (
          <p className="font-body-sm text-body-sm text-text-secondary">
            Isi slug dulu (huruf kecil, angka, tanda hubung) untuk membuat QR.
          </p>
        )}
      </div>

      {galat ? (
        <p className="font-body-md font-medium text-body-md text-status-danger" role="alert">
          {galat}
        </p>
      ) : null}
      {info ? <p className="font-body-md font-medium text-body-md text-status-success">{info}</p> : null}
    </Card>
  );
}

function KartuLangganan({ businessId }: { businessId: string | null | undefined }) {
  const langganan = useLanggananSaya(businessId);
  const ringkas = ringkasLangganan(langganan.data ?? null);

  return (
    <Card className="flex flex-col gap-2 p-5">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-label-lg font-semibold text-label-lg text-on-surface">Langganan</h2>
        <span className="rounded-full bg-primary-container px-2 py-0.5 font-label-sm text-[10px] font-semibold text-on-primary">
          {ringkas.label}
        </span>
      </div>
      <p className="font-body-md font-medium text-body-md text-text-secondary">{ringkas.keterangan}</p>
      <p className="font-body-sm text-body-sm text-text-secondary">
        Paket STARTER (fase pilot). Status saja — fitur tetap bisa dipakai selama
        pilot; tagihan manual lewat tim Gerailo.
      </p>
    </Card>
  );
}
