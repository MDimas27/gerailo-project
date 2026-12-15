import { identitasTokoFormSchema, susunIdentitasToko, type CreateBusinessInput, parseAliasInput, parseRupiah, productFormSchema, type businessTypes, type paymentMethods } from "@gerailo/shared";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, RotateCcw, Sparkles } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Link, Navigate, useNavigate } from "react-router";

import { useBusinesses } from "@/hooks/use-businesses";
import { supabase } from "@/lib/supabase";
import { timestampSekarang } from "@/lib/consent-pdp.js";

const fieldClass =
  "min-h-12 rounded-xl bg-surface px-3 font-body-md text-body-md shadow-sm outline-none placeholder:text-outline focus:bg-surface-bright transition-all focus:border-primary";

export function OnboardingPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const businesses = useBusinesses();

  // Step state
  const [step, setStep] = useState(1);
  const [stepError, setStepError] = useState<string | null>(null);

  // Step 1: Profil usaha
  const {
    register: register1,
    formState: { errors: errors1, isSubmitting: isSubmitting1 },
  } = useForm<CreateBusinessInput>({
    defaultValues: {
      nama: "",
      jenis: "makanan",
      metode_bayar: "TRANSFER",
      consent: false,
    },
  });

  const createBusiness = useMutation({
    mutationFn: async (input: CreateBusinessInput) => {
      const { data, error } = await supabase.rpc("create_business", {
        p_nama: input.nama,
        p_jenis: input.jenis,
        p_metode_bayar: input.metode_bayar,
      });

      if (error) {
        throw error;
      }

      return data;
    },
    onSuccess: async (data) => {
      // Consent PDP (Task ③): kolom sudah ter-grant update (0003:17); timestamp saja.
      try {
        await supabase
          .from("businesses")
          .update({ pdpr_consent_at: timestampSekarang() })
          .eq("id", data);
      } catch {
        // best effort — jangan halangi onboarding
      }

      // Trial 14 hari otomatis (Task ⑤ wiring; RPC 0023 tanpa parameter).
      try {
        await supabase.rpc("trial_start");
      } catch {
        // SUDAH_PUNYA_LANGGANAN dibiarkan (idempoten untuk re-onboarding).
      }

      setStep(2);
      await queryClient.invalidateQueries({ queryKey: ["businesses"] });
      await queryClient.invalidateQueries({ queryKey: ["products"] });
    },
  });

  // Step 2: Tambah produk pertama
  const [form2, setForm2] = useState<{
    nama: string;
    harga_jual: string;
    stok_min: string;
    aliases: string;
    stok_awal: string;
    harga_beli: string;
  }>({
    nama: "",
    harga_jual: "",
    stok_min: "",
    aliases: "",
    stok_awal: "",
    harga_beli: "",
  });

  const onSubmitStep2 = async (values: typeof form2) => {
    const parsed = productFormSchema.safeParse({
      ...values,
      stok_min: values.stok_min.trim() === "" ? "0" : values.stok_min,
      stok_awal: values.stok_awal.trim() === "" ? "0" : values.stok_awal,
    });
    if (!parsed.success) {
      const masalah = parsed.error.issues[0]?.message ?? "";
      setStepError(
        masalah && !/Invalid input|Expected/i.test(masalah)
          ? masalah
          : "Periksa kembali data produk.",
      );
      return;
    }

    const hargaJual = parseRupiah(parsed.data.harga_jual);
    const aliases = parseAliasInput(parsed.data.aliases);
    const hargaBeli = parsed.data.harga_beli === ""
      ? null
      : parseRupiah(parsed.data.harga_beli);

    try {
      const businessId = businesses.data?.[0]?.id;
      if (!businessId) {
        setStepError("Tidak ada usaha terdaftar");
        return;
      }
      const { error } = await supabase.rpc("create_product", {
        p_business_id: businessId,
        p_nama: parsed.data.nama,
        p_harga_jual: hargaJual.toString() as unknown as number,
        p_stok_min: parsed.data.stok_min,
        p_aliases: aliases,
        p_stok_awal: parsed.data.stok_awal,
        p_harga_beli: hargaBeli === null ? undefined : (hargaBeli.toString() as unknown as number),
      });

      if (error) {
        setStepError(error.message || "Gagal membuat produk");
        return;
      }

      await queryClient.invalidateQueries({ queryKey: ["products"] });
      setFormIdentitas((nilai) => ({
        ...nilai,
        nama_toko: businesses.data?.[0]?.nama || nilai.nama_toko,
      }));
      setStep(2.5);
    } catch (e) {
      setStepError(e instanceof Error ? e.message : "Gagal membuat produk");
    }
  };

  // Step 2b (opsional): identitas toko & rekening — dipakai halaman pembeli M8.
  const [formIdentitas, setFormIdentitas] = useState({
    nama_toko: "",
    kontak: "",
    alamat_singkat: "",
    bank: "",
    nomor_rekening: "",
    atas_nama: "",
  });

  const onSubmitIdentitas = async (lewat: boolean) => {
    setStepError(null);

    if (lewat) {
      setStep(3);
      return;
    }

    const parsed = identitasTokoFormSchema.safeParse(formIdentitas);

    if (!parsed.success) {
      const masalah = parsed.error.issues[0]?.message ?? "";
      setStepError(
        masalah && !/Invalid input|Expected/i.test(masalah)
          ? masalah
          : "Periksa kembali identitas toko.",
      );
      return;
    }

    const businessId = businesses.data?.[0]?.id;

    if (!businessId) {
      setStepError("Tidak ada usaha terdaftar");
      return;
    }

    const identitas = susunIdentitasToko(parsed.data);

    try {
      const { error } = await supabase
        .from("store_profiles")
        .upsert(
          {
            business_id: businessId,
            nama_toko: identitas.nama_toko,
            kontak: identitas.kontak,
            alamat_singkat: identitas.alamat_singkat,
          },
          { onConflict: "business_id" },
        );

      if (error) {
        setStepError(error.message || "Gagal menyimpan identitas toko");
        return;
      }

      if (identitas.rekening) {
        const { error: errorRek } = await supabase
          .from("bank_accounts")
          .insert({ business_id: businessId, ...identitas.rekening });

        if (errorRek) {
          setStepError(errorRek.message || "Gagal menyimpan rekening");
          return;
        }
      }

      await queryClient.invalidateQueries({ queryKey: ["store-profile"] });
      setStep(3);
    } catch (e) {
      setStepError(
        e instanceof Error ? e.message : "Gagal menyimpan identitas",
      );
    }
  };

  // Step 3: Demo Smart Paste
  const chatSiti = "Halo kak, saya mau pesan 3 Sosis @Rp75.000 ya.\nOngkir Rp15.000.\nSudah transfer DP Rp100.000.\nNama: Siti\nTelepon: 0812-8899-7766\nAlamat: Jl. Melati No. 45";

  interface ParsedChat {
    products: Array<{ nama: string; harga: number; qty: number }>;
    customer: string;
    phone: string;
    alamat: string;
    ongkir: number;
    dp: number;
    total: number;
  }

  const parsedChat: ParsedChat = {
    products: [{ nama: "Sosis", harga: 75000, qty: 3 }],
    customer: "Siti",
    phone: "6281288997766",
    alamat: "Jl. Melati No. 45",
    ongkir: 15000,
    dp: 100000,
    total: 240000,
  };

  const onSubmitStep3 = async () => {
    // Tandai onboarding selesai (kolom sudah ter-grant update 0002:19) supaya
    // redirect login (K6, tujuanSetelahMasuk) tidak mengembalikan pengguna ke wizard.
    try {
      const businessId = businesses.data?.[0]?.id;
      if (businessId) {
        try {
          const { error: eStep } = await supabase.rpc("set_onboarding_step", {
            p_business_id: businessId,
            p_step: 2,
          });
          if (eStep) throw eStep;
        } catch {
          await supabase
            .from("businesses")
            .update({ onboarding_selesai: true })
            .eq("id", businessId);
        }
        await queryClient.invalidateQueries({ queryKey: ["businesses"] });
      }
    } catch {
      // best effort — jangan halangi pengguna masuk beranda
    }
    navigate("/", { replace: true });
  };

  // Check for existing business
  if (businesses.data && businesses.data.length > 0) {
    if (step === 1) {
      return <Navigate to="/" replace />;
    }
  }

  if (step === 1) {
    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-6 px-5 py-10">
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between font-label-sm font-semibold text-label-sm text-text-secondary uppercase tracking-wide">
            <span>Langkah 1 dari 3</span>
            <span className="text-primary">Profil usaha</span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-border">
            <div className="h-full w-1/3 rounded-full bg-primary" />
          </div>
          <h1 className="font-headline-md font-semibold text-headline-md text-on-surface">Kenalkan usahamu</h1>
          <p className="font-body-md text-body-md text-text-secondary">
            Data ini dipakai untuk menyiapkan buku usaha dan laporanmu. Bisa
            diubah nanti di Pengaturan.
          </p>
        </div>

        <form
          className="flex flex-col gap-4 rounded-card border border-border bg-surface p-5"
          onSubmit={(event) => {
            event.preventDefault();
            const formData = new FormData(event.currentTarget);
            const input: CreateBusinessInput = {
              nama: formData.get("nama") as string,
              jenis: formData.get("jenis") as (typeof businessTypes)[number],
              metode_bayar: formData.get("metode_bayar") as (typeof paymentMethods)[number],
              consent: formData.get("consent") === "on",
            };
            void createBusiness.mutate(input);
          }}
        >
          <label className="flex flex-col gap-1.5 font-body-md font-medium text-body-md text-on-surface">
            Nama usaha
            <input
              type="text"
              autoComplete="organization"
              placeholder="Contoh: Dapur Bu Siti"
              className={fieldClass}
              {...register1("nama")}
            />
            {errors1.nama ? (
              <span className="font-label-md font-medium text-label-md text-status-danger">
                {errors1.nama.message}
              </span>
            ) : null}
          </label>

          <label className="flex flex-col gap-1.5 font-body-md font-medium text-body-md text-on-surface">
            Jenis usaha
            <select className={fieldClass} {...register1("jenis")}>
              <option value="makanan">Makanan / minuman</option>
              <option value="fashion">Fashion</option>
              <option value="kerajinan">Kerajinan</option>
              <option value="lainnya">Lainnya</option>
            </select>
            {errors1.jenis ? (
              <span className="font-label-md font-medium text-label-md text-status-danger">
                {errors1.jenis.message}
              </span>
            ) : null}
          </label>

          <label className="flex flex-col gap-1.5 font-body-md font-medium text-body-md text-on-surface">
            Metode pembayaran utama
            <select className={fieldClass} {...register1("metode_bayar")}>
              <option value="TRANSFER">Transfer bank</option>
              <option value="COD">COD</option>
              <option value="QRIS">QRIS</option>
              <option value="LAINNYA">Lainnya</option>
            </select>
            {errors1.metode_bayar ? (
              <span className="font-label-md font-medium text-label-md text-status-danger">
                {errors1.metode_bayar.message}
              </span>
            ) : null}
          </label>

          <label className="flex items-start gap-3 font-body-md text-body-md text-on-surface">
            <input
              type="checkbox"
              className="mt-0.5 size-5 rounded border-border text-primary"
              {...register1("consent")}
            />
            <span>
              Saya setuju dengan{" "}
              <Link className="font-semibold text-primary" to="/privasi">
                Kebijakan Privasi
              </Link>{" "}
              dan{" "}
              <Link className="font-semibold text-primary" to="/syarat">
                Syarat Layanan
              </Link>
              .
            </span>
          </label>
          {errors1.consent ? (
            <span className="font-label-md font-medium text-label-md text-status-danger">
              {errors1.consent.message}
            </span>
          ) : null}

          {createBusiness.error ? (
            <p role="alert" className="font-body-md font-medium text-body-md text-status-danger">
              Gagal membuat usaha. Coba lagi sebentar.
            </p>
          ) : null}

          <button
            type="submit"
            disabled={isSubmitting1 || createBusiness.isPending}
            className="min-h-12 rounded-lg bg-primary px-4 font-label-md font-semibold text-label-md text-on-primary disabled:opacity-60"
          >
            {createBusiness.isPending ? "Menyiapkan buku usaha..." : "Simpan dan lanjut"}
          </button>
        </form>
      </main>
    );
  }

  if (step === 2) {
    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-6 px-5 py-10">
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between font-label-sm font-semibold text-label-sm text-text-secondary uppercase tracking-wide">
            <span>Langkah 2 dari 3</span>
            <span className="text-primary">Produk pertama</span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-border">
            <div className="h-full w-2/3 rounded-full bg-primary" />
          </div>
          <h1 className="font-headline-md font-semibold text-headline-md text-on-surface">Tambah produk pertama</h1>
          <p className="font-body-md text-body-md text-text-secondary">
            Produk ini akan tersedia di katalog dan bisa dipakai saat pelanggan
            memesan melalui WhatsApp.
          </p>
        </div>

        <form
          className="flex flex-col gap-4 rounded-card border border-border bg-surface p-5"
          onSubmit={(event) => {
            event.preventDefault();
            void onSubmitStep2(form2);
          }}
        >
          <label className="flex flex-col gap-1.5 font-body-md font-medium text-body-md text-on-surface">
            Nama produk
            <input
              autoComplete="off"
              placeholder="Contoh: Sambal Cumi Pedas 200g"
              className={fieldClass}
              value={form2.nama}
              onChange={(e) => setForm2({ ...form2, nama: e.target.value })}
            />
          </label>

          <label className="flex flex-col gap-1.5 font-body-md font-medium text-body-md text-on-surface">
            Harga jual
            <input
              inputMode="numeric"
              placeholder="15000"
              className={fieldClass}
              value={form2.harga_jual}
              onChange={(e) => setForm2({ ...form2, harga_jual: e.target.value })}
            />
          </label>

          <label className="flex flex-col gap-1.5 font-body-md font-medium text-body-md text-on-surface">
            Stok minimum (untuk peringatan menipis)
            <input
              inputMode="numeric"
              min={0}
              type="number"
              placeholder="0"
              className={fieldClass}
              value={form2.stok_min}
              onChange={(e) => setForm2({ ...form2, stok_min: e.target.value })}
            />
          </label>

          <label className="flex flex-col gap-1.5 font-body-md font-medium text-body-md text-on-surface">
            Nama lain yang sering dipakai pembeli (opsional)
            <input
              placeholder="daster jmb, DJ bunga"
              className={fieldClass}
              value={form2.aliases}
              onChange={(e) => setForm2({ ...form2, aliases: e.target.value })}
            />
            <p className="font-body-sm font-normal text-body-sm text-text-secondary">
              Isi yang paling sering muncul saja, tidak harus semua. Contoh: daster jmb, DJ
              bunga. Pisahkan dengan koma.
            </p>
          </label>

          <label className="flex flex-col gap-1.5 font-body-md font-medium text-body-md text-on-surface">
            Stok awal (opsional)
            <input
              inputMode="numeric"
              min={0}
              type="number"
              placeholder="0"
              className={fieldClass}
              value={form2.stok_awal}
              onChange={(e) => setForm2({ ...form2, stok_awal: e.target.value })}
            />
          </label>

          <label className="flex flex-col gap-1.5 font-body-md font-medium text-body-md text-on-surface">
            Harga beli per unit (opsional, untuk HPP nanti)
            <input
              inputMode="numeric"
              placeholder="8000"
              className={fieldClass}
              value={form2.harga_beli}
              onChange={(e) => setForm2({ ...form2, harga_beli: e.target.value })}
            />
          </label>

          {stepError ? (
            <p role="alert" className="rounded-xl bg-status-danger/10 px-3 py-2 font-body-md font-medium text-body-md text-status-danger">
              {stepError}
            </p>
          ) : null}

          <button
            type="submit"
            className="min-h-12 rounded-lg bg-primary px-4 font-label-md font-semibold text-label-md text-on-primary disabled:opacity-60"
          >
            Simpan produk dan lanjut
          </button>

          <button
            onClick={() => setStep(1)}
            className="min-h-12 rounded-xl bg-surface-container px-4 font-body-md font-medium text-body-md text-on-surface disabled:opacity-60"
          >
            Kembali
          </button>
        </form>
      </main>
    );
  }

  if (step === 2.5) {
    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-6 px-5 py-10">
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between font-label-sm font-semibold text-label-sm text-text-secondary uppercase tracking-wide">
            <span>Langkah opsional</span>
            <span className="text-primary">Identitas toko</span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-border">
            <div className="h-full w-2/3 rounded-full bg-primary" />
          </div>
          <h1 className="font-headline-md font-semibold text-headline-md text-on-surface">
            Identitas toko &amp; rekening (opsional)
          </h1>
          <p className="font-body-md text-body-md text-text-secondary">
            Dipakai di halaman transaksi pembeli: nama toko tampil di header dan
            rekening menjadi instruksi pembayaran. Bisa dilewati dan diisi
            nanti.
          </p>
        </div>

        <form
          className="flex flex-col gap-4 rounded-card border border-border bg-surface p-5"
          onSubmit={(event) => {
            event.preventDefault();
            void onSubmitIdentitas(false);
          }}
        >
          <label className="flex flex-col gap-1.5 font-body-md font-medium text-body-md text-on-surface">
            Nama toko
            <input
              autoComplete="organization"
              placeholder="Sama dengan nama usaha"
              className={fieldClass}
              value={formIdentitas.nama_toko}
              onChange={(e) =>
                setFormIdentitas({ ...formIdentitas, nama_toko: e.target.value })
              }
            />
          </label>

          <label className="flex flex-col gap-1.5 font-body-md font-medium text-body-md text-on-surface">
            Kontak / nomor WhatsApp toko (opsional)
            <input
              inputMode="tel"
              placeholder="0812-9999-8888"
              className={fieldClass}
              value={formIdentitas.kontak}
              onChange={(e) =>
                setFormIdentitas({ ...formIdentitas, kontak: e.target.value })
              }
            />
          </label>

          <label className="flex flex-col gap-1.5 font-body-md font-medium text-body-md text-on-surface">
            Alamat singkat (opsional)
            <input
              placeholder="Jl. Sosis 1, Bekasi"
              className={fieldClass}
              value={formIdentitas.alamat_singkat}
              onChange={(e) =>
                setFormIdentitas({
                  ...formIdentitas,
                  alamat_singkat: e.target.value,
                })
              }
            />
          </label>

          <div className="flex flex-col gap-1.5 font-body-md font-medium text-body-md text-on-surface">
            <span>Rekening pembayaran (opsional)</span>
            <div className="grid grid-cols-2 gap-2">
              <input
                placeholder="Nama bank (BCA)"
                className={fieldClass}
                value={formIdentitas.bank}
                onChange={(e) =>
                  setFormIdentitas({ ...formIdentitas, bank: e.target.value })
                }
              />
              <input
                inputMode="numeric"
                placeholder="Nomor rekening"
                className={fieldClass}
                value={formIdentitas.nomor_rekening}
                onChange={(e) =>
                  setFormIdentitas({
                    ...formIdentitas,
                    nomor_rekening: e.target.value,
                  })
                }
              />
            </div>
            <input
              placeholder="Atas nama (a.n.)"
              className={fieldClass}
              value={formIdentitas.atas_nama}
              onChange={(e) =>
                setFormIdentitas({
                  ...formIdentitas,
                  atas_nama: e.target.value,
                })
              }
            />
          </div>

          {stepError ? (
            <p
              role="alert"
              className="rounded-xl bg-status-danger/10 px-3 py-2 font-body-md font-medium text-body-md text-status-danger"
            >
              {stepError}
            </p>
          ) : null}

          <button
            type="submit"
            className="min-h-12 rounded-lg bg-primary px-4 font-label-md font-semibold text-label-md text-on-primary disabled:opacity-60"
          >
            Simpan dan lanjut
          </button>

          <button
            type="button"
            onClick={() => void onSubmitIdentitas(true)}
            className="min-h-12 rounded-xl bg-surface-container px-4 font-body-md font-medium text-body-md text-on-surface"
          >
            Lewati dulu
          </button>
        </form>
      </main>
    );
  }

  if (step === 3) {
    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-6 px-5 py-10">
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between font-label-sm font-semibold text-label-sm text-text-secondary uppercase tracking-wide">
            <span>Langkah 3 dari 3</span>
            <span className="text-status-success">Smart Paste</span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-border">
            <div className="h-full w-full rounded-full bg-primary" />
          </div>
          <h1 className="font-headline-md font-semibold text-headline-md text-on-surface">Demo Smart Paste</h1>
          <p className="font-body-md text-body-md text-text-secondary">
            Salin teks order dari chat WhatsApp pelanggan untuk membuat draf pesanan
            otomatis.
          </p>
        </div>

        <div className="bg-surface rounded-xl p-6 shadow-sm mb-6">
          <h2 className="font-headline-sm text-headline-sm text-on-surface mb-4">
            Contoh chat pembeli
          </h2>

          <div className="bg-surface-container-low rounded-lg p-4 mb-4">
            <textarea
              className="w-full bg-transparent font-body-sm text-body-sm text-on-surface focus:outline-none resize-none leading-relaxed"
              rows={3}
              readOnly
            >
{chatSiti}
</textarea>
          </div>

          <div className="flex gap-3 mb-4">
            <button
              className="flex items-center gap-2 rounded-lg bg-primary-container text-on-primary font-label-md text-label-lg flex items-center justify-center gap-2 py-2 shadow-sm active:bg-primary transition-all"
            >
              <Sparkles aria-hidden="true" className="size-4" />
              <span>Baca &amp; Ekstraksi</span>
            </button>
            <button
              className="flex items-center gap-2 rounded-lg bg-surface hover:bg-surface-bright text-text-secondary font-label-md text-label-md flex items-center justify-center gap-2 py-2 transition-all"
            >
              <RotateCcw aria-hidden="true" className="size-4" />
              <span>Reset</span>
            </button>
          </div>

          {parsedChat && (
            <div className="bg-secondary-container/60 rounded-xl p-4 mb-4">
              <h3 className="font-label-md text-label-md text-on-secondary-container mb-3">
                Hasil Ekstraksi
              </h3>
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <CheckCircle2
                    aria-hidden="true"
                    className="size-5 shrink-0 text-status-success"
                  />
                  <div>
                    <span className="font-label-md text-label-md text-on-surface">
                      Item teridentifikasi
                    </span>
                    <span className="font-body-sm text-body-sm text-text-secondary">
                      1/1 terpetakan
                    </span>
                  </div>
                </div>

                {parsedChat.products.map((p, idx: number) => (
                  <div key={idx} className="bg-surface-bright rounded-xl p-3 flex items-start gap-3">
                    <div
                      aria-hidden="true"
                      className="w-10 h-10 rounded-lg shrink-0 bg-secondary-container"
                    />
                    <div className="flex-1 min-w-0">
                      <h4 className="font-label-lg text-label-lg text-on-surface truncate">
                        {p.nama}
                      </h4>
                      <div className="flex items-center gap-2 text-text-secondary">
                        <span className="font-currency-body text-currency-body text-on-surface">
                          Rp{p.harga.toLocaleString("id-ID")}
                        </span>
                        <span className="font-body-sm text-body-sm">
                          × {p.qty} pcs
                        </span>
                      </div>
                    </div>
                  </div>
                ))}

                <div className="mt-4 pt-4 border-t border-border">
                  <div className="flex justify-between items-center text-text-secondary font-body-sm">
                    <span>Subtotal Produk</span>
                    <span className="font-currency-display text-on-surface">
                      Rp{parsedChat.products.reduce((sum, p) => sum + p.harga * p.qty, 0).toLocaleString("id-ID")}
                    </span>
                  </div>
                  <div className="flex justify-between items-center text-text-secondary font-body-sm">
                    <span>Ongkos Kirim</span>
                    <span className="font-currency-display text-on-surface" id="displayOngkir">
                      Rp{parsedChat.ongkir.toLocaleString("id-ID")}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="font-label-lg text-label-lg text-on-surface">
                      Total
                    </span>
                    <span className="font-currency-display text-primary" id="displayTotal">
                      Rp{parsedChat.total.toLocaleString("id-ID")}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

          <div className="mt-6">
            <p className="text-sm text-text-secondary">
              Nama produk, harga, qty, ongkir, dan DP terbaca dari chat. Periksa
              kembali sebelum konfirmasi.
            </p>
            <p className="text-xs text-text-secondary/60 mt-1">
              Pengirim: {parsedChat?.customer || "Siti"} |{" "}
              {parsedChat?.phone || "6281288997766"}
            </p>
          </div>
        </div>

        <button
          onClick={onSubmitStep3}
          className="w-full h-12 rounded-xl bg-primary-container text-on-primary font-label-lg text-label-lg flex items-center justify-center gap-2 shadow-md active:bg-primary transition-all"
        >
          Konfirmasi & Simpan Pesanan
        </button>

        <button
          onClick={() => setStep(2)}
          className="my-4 min-h-12 rounded-xl bg-surface-container px-4 font-body-md font-medium text-body-md text-on-surface transition-all"
        >
          Kembali ke produk
        </button>
      </main>
    );
  }

  return null;
}