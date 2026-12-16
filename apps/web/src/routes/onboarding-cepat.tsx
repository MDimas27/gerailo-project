import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowRight, CheckCircle2, Layers, ShoppingBag, Sparkles, Wrench, Zap } from "lucide-react";
import { onboardingCepatSchema, slugDariNama } from "@gerailo/shared";

import { useBusinesses } from "@/hooks/use-businesses";
import { supabase } from "@/lib/supabase";
import { buatUsaha } from "@/lib/api/business";
import { AuthLayout } from "@/components/auth/auth-layout";

const KELAS_INPUT =
  "w-full h-12 rounded-xl bg-surface-container-low border border-border font-body-md text-body-md text-on-surface placeholder:text-outline focus:outline-none focus:ring-2 focus:ring-primary-container focus:bg-surface transition-all";

const OPSI_JENIS = [
  {
    nilai: "produk",
    label: "Jual Produk",
    sub: "Kuliner, fashion, hampers, stok & resi",
    ikon: ShoppingBag,
    dataIkon: "shopping_bag",
    dataM1: "mode-produk",
    populer: false,
  },
  {
    nilai: "jasa",
    label: "Jasa & Proyek",
    sub: "Servis AC, bengkel, desain, kontraktor",
    ikon: Wrench,
    dataIkon: "engineering",
    dataM1: "mode-jasa",
    populer: false,
  },
  {
    nilai: "campur",
    label: "Keduanya (Produk + Jasa)",
    sub: "Satu pintu untuk order barang & pengerjaan",
    ikon: Layers,
    dataIkon: "layers",
    dataM1: "mode-campur",
    populer: true,
  },
] as const;

// M1 Extended E6 — Onboarding Cepat 30 Detik (SATU LAYAR, ACC C1).
// Desain: design/stitch/onboarding_cepat_30_detik/code.html.
// W4-0033 (ACC 16 Des): 3 jenis usaha (produk/jasa/campur), default 'campur' = "Keduanya"
// mengikuti Stitch SSoT visual; nilai dikirim ke RPC create_business (whitelist 0033).
export function OnboardingCepatPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const businesses = useBusinesses();
  const [nama, setNama] = useState("");
  const [wa, setWa] = useState("");
  const [jenis, setJenis] = useState<"produk" | "jasa" | "campur">("campur");
  const [contoh, setContoh] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errorNama, setErrorNama] = useState<string | undefined>(undefined);
  const [errorWa, setErrorWa] = useState<string | undefined>(undefined);

  const slug = slugDariNama(nama);

  if (businesses.data && businesses.data.length > 0) {
    return <Navigate to="/" replace />;
  }

  const kirim = async () => {
    const parsed = onboardingCepatSchema.safeParse({
      nama_usaha: nama,
      whatsapp: wa,
      jenis,
      contoh_order: contoh,
      slug,
    });
    if (!parsed.success) {
      const issueNama = parsed.error.issues.find((i) => i.path[0] === "nama_usaha");
      const issueWa = parsed.error.issues.find((i) => i.path[0] === "whatsapp");
      setErrorNama(issueNama?.message);
      setErrorWa(issueWa?.message);
      setError(
        issueNama || issueWa
          ? null
          : (parsed.error.issues[0]?.message ?? "Periksa kembali data toko Anda."),
      );
      return;
    }
    setErrorNama(undefined);
    setErrorWa(undefined);
    setError(null);
    setBusy(true);
    try {
      const bizId = await buatUsaha({
        nama: parsed.data.nama_usaha,
        jenis: parsed.data.jenis,
        metodeBayar: "TRANSFER",
      });

      // Consent PDP — best effort (jangan halangi pembuatan toko).
      try {
        await supabase
          .from("businesses")
          .update({ pdpr_consent_at: new Date().toISOString() })
          .eq("id", bizId);
      } catch {
        // abaikan
      }

      // Identitas toko: store_profiles upsert; bila slug bentrok (23505) coba suffix sekali.
      let slugFinal = parsed.data.slug ?? slug;
      for (let coba = 0; coba < 2; coba += 1) {
        const { error: eProf } = await supabase.from("store_profiles").upsert(
          {
            business_id: bizId,
            nama_toko: parsed.data.nama_usaha,
            kontak: parsed.data.whatsapp,
            slug: slugFinal,
          },
          { onConflict: "business_id" },
        );
        if (!eProf) break;
        if (eProf.code === "23505" && coba === 0) {
          slugFinal = `${slugFinal.slice(0, 40)}-${Date.now().toString(36).slice(-4)}`;
          continue;
        }
        break;
      }

      // Trial 14 hari STARTER (RPC 0023) — best effort/idempoten.
      try {
        await supabase.rpc("trial_start");
      } catch {
        // abaikan
      }

      // Tandai onboarding selesai lewat RPC (0030); fallback REST bila gagal.
      try {
        const { error: eStep } = await supabase.rpc("set_onboarding_step", {
          p_business_id: bizId,
          p_step: 1,
        });
        if (eStep) {
          await supabase.from("businesses").update({ onboarding_selesai: true }).eq("id", bizId);
        }
      } catch {
        try {
          await supabase.from("businesses").update({ onboarding_selesai: true }).eq("id", bizId);
        } catch {
          // abaikan
        }
      }

      if (parsed.data.contoh_order) {
        try {
          await supabase.rpc("create_sample_order");
        } catch {
          // abaikan — order contoh opsional
        }
      }

      await queryClient.invalidateQueries({ queryKey: ["businesses"] });
      navigate("/", { replace: true });
    } catch {
      setError("Gagal membuat toko. Coba lagi sebentar.");
    }
    setBusy(false);
  };

  return (
    <AuthLayout
      header={
        <header className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-2.5">
            <img
              src="/icons/icon-192.png"
              alt="Logo Gerailo"
              className="w-10 h-10 rounded-xl object-cover shadow-sm shrink-0"
            />
            <div>
              <span className="font-headline-sm text-headline-sm text-on-surface block leading-none">
                Gerailo
              </span>
              <span className="font-body-sm text-[11px] text-text-secondary">app.gerailo.com</span>
            </div>
          </div>
          <Link
            to="/onboarding"
            className="font-label-md text-label-md text-text-secondary hover:text-primary px-2.5 py-1.5 rounded-lg hover:bg-surface-container transition-colors"
          >
            Lewati dulu
          </Link>
        </header>
      }
      footer={
        <p className="text-center font-body-sm text-[11px] text-text-secondary">
          {/* ACC founder 15 Des 2026 (E12): copy edit marketing */}
          Mulai gratis • Tanpa kartu kredit
        </p>
      }
    >
      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          void kirim();
        }}
      >
        {/* Progress Indicator (Super Ringkas: 1 Layar Saja) */}
        <div className="mb-5">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-secondary-container text-primary font-label-sm text-label-sm font-semibold mb-2">
            <Zap className="h-3.5 w-3.5" aria-hidden data-icon="bolt" />
            <span>Setup Cepat • Cuma 30 Detik</span>
          </div>
          <h1 className="font-headline-md text-headline-md text-on-surface">
            Siapkan Toko WhatsApp Anda
          </h1>
          <p className="font-body-md text-body-md text-text-secondary mt-1">
            Cukup isi 2 info dasar di bawah. Produk, rekening, dan pengaturan lain bisa menyusul
            nanti.
          </p>
        </div>

        {/* Card 1: Nama Usaha & No WA */}
        <section className="bg-surface rounded-2xl p-4 shadow-sm space-y-4 mb-4">
          <div>
            <label
              htmlFor="biz-name"
              className="block font-label-md text-label-md text-on-surface font-semibold mb-1.5"
            >
              1. Nama Usaha / Toko
            </label>
            <input
              id="biz-name"
              type="text"
              autoComplete="organization"
              value={nama}
              disabled={busy}
              onChange={(event) => {
                setNama(event.target.value);
                if (errorNama) setErrorNama(undefined);
              }}
              placeholder="Misal: Dapur Bu Rena"
              aria-invalid={errorNama ? true : undefined}
              className={KELAS_INPUT}
              data-m1="nama-usaha"
            />
            {errorNama ? (
              <p role="alert" className="font-body-sm text-[11px] text-status-danger mt-1">
                {errorNama}
              </p>
            ) : null}
            <div
              className="mt-2 px-3 py-2 rounded-lg bg-surface-bright flex items-center justify-between gap-2"
              data-m1="slug-preview"
            >
              <span className="font-body-sm text-body-sm text-text-secondary truncate">
                Link toko:{" "}
                <strong className="text-primary">gerailo.com/toko/{slug}</strong>
              </span>
              <CheckCircle2
                className="h-4 w-4 text-status-success shrink-0"
                aria-hidden
                data-icon="check_circle"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="biz-wa"
              className="block font-label-md text-label-md text-on-surface font-semibold mb-1.5"
            >
              2. Nomor WhatsApp Bisnis
            </label>
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 font-label-md text-label-md text-text-secondary">
                +62
              </span>
              <input
                id="biz-wa"
                type="tel"
                inputMode="tel"
                value={wa}
                disabled={busy}
                onChange={(event) => {
                  setWa(event.target.value);
                  if (errorWa) setErrorWa(undefined);
                }}
                placeholder="812-xxxx-xxxx"
                aria-invalid={errorWa ? true : undefined}
                className={`${KELAS_INPUT} pl-12 pr-3.5`}
                data-m1="nomor-wa"
              />
            </div>
            {errorWa ? (
              <p role="alert" className="font-body-sm text-[11px] text-status-danger mt-1">
                {errorWa}
              </p>
            ) : null}
            <p className="font-body-sm text-[11px] text-text-secondary mt-1">
              Dipakai untuk menerima pesanan dari katalog &amp; kirim link tracking.
            </p>
          </div>
        </section>

        {/* Card 2: Apa yang Anda jalankan? — 3 jenis usaha (W4-0033, ACC 16 Des, default campur) */}
        <section className="bg-surface rounded-2xl p-4 shadow-sm space-y-3 mb-4">
          <div>
            <span className="block font-label-md text-label-md text-on-surface font-semibold">
              3. Apa yang Anda jalankan?
            </span>
            <span className="font-body-sm text-body-sm text-text-secondary">
              Bisa diubah atau digabung kapan saja di pengaturan.
            </span>
          </div>
          <div className="space-y-2" role="radiogroup" aria-label="Apa yang Anda jalankan?">
            {OPSI_JENIS.map((opsi) => {
              const Icon = opsi.ikon;
              const aktif = jenis === opsi.nilai;
              return (
                <button
                  key={opsi.nilai}
                  type="button"
                  role="radio"
                  aria-checked={aktif}
                  aria-label={opsi.label}
                  data-m1={opsi.dataM1}
                  disabled={busy}
                  onClick={() => setJenis(opsi.nilai)}
                  className={`w-full p-3 rounded-xl text-left flex items-center gap-3 transition-all ${
                    aktif
                      ? "border-2 border-primary-container bg-secondary-container/40"
                      : "border border-border bg-surface-container-low hover:bg-surface-container"
                  }`}
                >
                  <div
                    className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${
                      aktif ? "bg-primary-container text-on-primary" : "bg-surface text-primary"
                    }`}
                  >
                    <Icon className="h-5 w-5" aria-hidden data-icon={opsi.dataIkon} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`font-label-lg text-label-lg block ${
                          aktif ? "text-primary font-semibold" : "text-on-surface"
                        }`}
                      >
                        {opsi.label}
                      </span>
                      {opsi.populer ? (
                        <span className="px-1.5 py-0.5 rounded bg-surface text-primary font-label-sm text-[10px] font-semibold">
                          Populer
                        </span>
                      ) : null}
                    </div>
                    <span className="font-body-sm text-body-sm text-text-secondary block">
                      {opsi.sub}
                    </span>
                  </div>
                  {aktif ? (
                    <CheckCircle2
                      className="h-5 w-5 text-primary shrink-0"
                      aria-hidden
                      data-icon="check_circle"
                    />
                  ) : null}
                </button>
              );
            })}
          </div>
        </section>

        {/* Optional Quick Sample Toggle — default TIDAK dicentang (GS-E5) */}
        <label className="bg-surface rounded-xl p-3.5 shadow-sm flex items-center justify-between gap-3 mb-6 cursor-pointer">
          <div className="flex items-center gap-2.5 min-w-0">
            <Sparkles
              className="h-5 w-5 text-primary shrink-0"
              aria-hidden
              data-icon="auto_awesome"
            />
            <div className="min-w-0">
              <span className="font-label-md text-label-md text-on-surface font-semibold block">
                Isi contoh order &amp; produk awal
              </span>
              <span className="font-body-sm text-[11px] text-text-secondary block">
                Biar langsung lihat cara kerjanya (bisa dihapus)
              </span>
            </div>
          </div>
          <input
            type="checkbox"
            checked={contoh}
            disabled={busy}
            onChange={(event) => setContoh(event.target.checked)}
            className="w-5 h-5 accent-[#005c55] rounded shrink-0"
            data-m1="contoh-order"
          />
        </label>

        {error ? (
          <p role="alert" className="font-body-md font-medium text-body-md text-status-danger mb-4">
            {error}
          </p>
        ) : null}

        {/* Primary CTA */}
        <div className="mt-auto space-y-2.5">
          <button
            type="submit"
            disabled={busy}
            className="w-full h-13 py-3.5 rounded-xl bg-primary-container hover:bg-primary text-on-primary font-bold text-sm flex items-center justify-center gap-2 shadow-sm active:scale-[0.98] transition-all disabled:opacity-60"
          >
            <span>{busy ? "Menyiapkan toko..." : "Buat Toko & Mulai Sekarang"}</span>
            <ArrowRight className="h-5 w-5" aria-hidden data-icon="arrow_forward" />
          </button>
        </div>
      </form>
    </AuthLayout>
  );
}
