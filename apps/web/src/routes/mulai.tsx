import { Link } from "react-router";
import {
  ArrowRight,
  BadgeCheck,
  Calculator,
  Check,
  CheckCircle2,
  Inbox,
  Lightbulb,
  Link2,
  MessageCircle,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Store,
} from "lucide-react";

import {
  AKAR_MASALAH,
  CTA,
  FOOTER,
  HARGA,
  HERO,
  KREDIBILITAS,
  LABEL_SEGERA,
  MEREK,
  NAVIGASI,
  PILAR_SOLUSI,
  SEBELUM_SESUDAH,
  TAUTAN,
  TRUST,
  type NamaIkonLanding,
} from "@/lib/landing-konten";

// Modul 4 Fase 0 — Landing v4 (/mulai), statis tanpa query/DB.
// SSoT visual: design/stitch/landing_page_v4_solusi_bisnis_kredibilitas_keuangan_umkm/code.html.
// Copy mengikuti kontrak ACC plan §Kontrak copy (OPSI B: "Segera hadir" tanpa angka).
const IKON = {
  arrow_forward: ArrowRight,
  verified: BadgeCheck,
  check_circle: CheckCircle2,
  check: Check,
  workspace_premium: Sparkles,
  calculate: Calculator,
  psychology_alt: Lightbulb,
  verified_user: ShieldCheck,
  inbox_customize: Inbox,
  tune: SlidersHorizontal,
  storefront: Store,
  link: Link2,
  chat: MessageCircle,
} as const;

function Ikon({ nama, className }: { nama: NamaIkonLanding; className?: string }) {
  const Icon = IKON[nama];
  return <Icon data-icon={nama} aria-hidden="true" className={className ?? "h-4 w-4"} />;
}

function LencanaSegera() {
  return (
    <span
      data-landing="segera-hadir"
      className="inline-flex shrink-0 items-center rounded-full bg-secondary-container px-2.5 py-1 text-[11px] font-semibold text-primary"
    >
      {LABEL_SEGERA}
    </span>
  );
}

export function MulaiPage() {
  return (
    <main data-landing="landing" className="min-h-dvh bg-background text-on-surface">
      {/* Header sticky + nav anchor + CTA */}
      <header
        data-landing="header"
        className="sticky top-0 z-50 border-b border-border bg-surface/95 backdrop-blur-xl"
      >
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
          <Link data-landing="brand" to={TAUTAN.mulai} className="flex shrink-0 items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary-container text-on-primary shadow-sm">
              <Ikon nama="storefront" className="h-[18px] w-[18px]" />
            </span>
            <span className="min-w-0">
              <span className="block text-lg font-bold leading-none tracking-tight text-on-surface">
                {MEREK.nama}
              </span>
              <span className="hidden text-[11px] font-medium text-text-secondary sm:block">
                {MEREK.tagline}
              </span>
            </span>
          </Link>
          <nav className="hidden items-center gap-7 text-sm font-medium text-on-surface-variant md:flex">
            {NAVIGASI.map((item) => (
              <a
                className="transition-colors hover:text-primary"
                href={item.href}
                key={item.href}
              >
                {item.label}
              </a>
            ))}
          </nav>
          <div className="flex shrink-0 items-center gap-2">
            <Link
              data-landing="cta-masuk"
              to={TAUTAN.masuk}
              className="hidden h-10 items-center rounded-xl px-4 text-sm font-semibold text-on-surface transition-colors hover:bg-surface-container-low sm:inline-flex"
            >
              {CTA.masuk}
            </Link>
            <Link
              data-landing="cta-header"
              to={TAUTAN.daftar}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-primary-container px-3 text-sm font-semibold text-on-primary shadow-sm transition-colors hover:bg-primary sm:px-4"
            >
              {CTA.mulaiGratis}
              <Ikon nama="arrow_forward" className="h-[18px] w-[18px]" />
            </Link>
          </div>
        </div>
      </header>

      {/* Hero + kredibilitas (contoh perhitungan statis) */}
      <section data-landing="hero" className="overflow-hidden border-b border-border bg-surface">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-14 sm:px-6 lg:grid-cols-12 lg:gap-12 lg:py-20">
          <div className="space-y-6 lg:col-span-6">
            <p className="inline-flex items-center gap-2 rounded-full bg-secondary-container px-3.5 py-1.5 text-xs font-semibold text-primary">
              <Ikon nama="verified" className="h-4 w-4" />
              {HERO.lencana}
            </p>
            <h1
              data-landing="hero-title"
              className="text-4xl font-extrabold leading-[1.13] tracking-tight text-on-surface lg:text-[46px]"
            >
              {HERO.judul}
            </h1>
            <p
              data-landing="hero-sub"
              className="text-base leading-relaxed text-text-secondary lg:text-lg"
            >
              {HERO.subteks}
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                data-landing="cta-hero"
                to={TAUTAN.daftar}
                className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-primary-container px-6 text-base font-semibold text-on-primary shadow-md transition-all hover:bg-primary"
              >
                {CTA.hero}
                <Ikon nama="arrow_forward" className="h-5 w-5" />
              </Link>
              <a
                data-landing="cta-lihat"
                href="#sebelum-sesudah"
                className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-border bg-background px-5 text-base font-semibold text-on-surface transition-colors hover:bg-surface-container-low"
              >
                {CTA.lihat}
              </a>
            </div>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-2 text-xs font-medium text-text-secondary">
              {HERO.trust.map((item) => (
                <span className="flex items-center gap-1.5" key={item}>
                  <Ikon nama="check_circle" className="h-[18px] w-[18px] text-status-success" />
                  {item}
                </span>
              ))}
            </div>
          </div>

          <div data-landing="kredibilitas" className="space-y-4 lg:col-span-6">
            <h2 className="text-lg font-bold text-on-surface">{KREDIBILITAS.judul}</h2>
            <p className="text-xs font-semibold uppercase tracking-wide text-text-secondary">
              {KREDIBILITAS.labelContoh}
            </p>
            <div className="space-y-4 rounded-2xl border border-border bg-background p-5 shadow-xl lg:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
                <span className="flex items-center gap-2 text-xs font-bold text-on-surface">
                  <Ikon nama="workspace_premium" className="h-[15px] w-[15px] text-primary" />
                  {KREDIBILITAS.panelPembeli.judul}
                </span>
                <span className="rounded-full bg-secondary-container px-2.5 py-0.5 text-[11px] font-semibold text-primary">
                  {KREDIBILITAS.panelPembeli.chip}
                </span>
              </div>
              <div className="rounded-xl border border-border bg-surface p-4 shadow-sm">
                <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-primary">
                    <Ikon nama="link" className="h-[15px] w-[15px]" />
                    {KREDIBILITAS.panelPembeli.url}
                  </span>
                  <span className="flex items-center gap-1.5 text-[11px] font-semibold text-status-success">
                    <span className="h-2.5 w-2.5 rounded-full bg-status-success" />
                    {KREDIBILITAS.panelPembeli.status}
                  </span>
                </div>
                <p className="text-sm font-semibold text-on-surface">
                  {KREDIBILITAS.panelPembeli.produk}
                </p>
                <p className="mt-1 text-xs text-text-secondary">
                  {KREDIBILITAS.panelPembeli.detail}
                </p>
              </div>
              <div className="rounded-xl border border-border bg-surface p-4 shadow-sm">
                <div className="mb-2 flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-primary">
                  <Ikon nama="calculate" className="h-[15px] w-[15px]" />
                  {KREDIBILITAS.panelHitung.judul}
                </div>
                <div className="space-y-1.5 text-sm">
                  {KREDIBILITAS.panelHitung.baris.map((baris, index) => {
                    const akhir = index === KREDIBILITAS.panelHitung.baris.length - 1;
                    return (
                      <div
                        className={
                          akhir
                            ? "flex items-center justify-between border-t border-border pt-2"
                            : "flex items-center justify-between"
                        }
                        key={baris.label}
                      >
                        <span
                          className={
                            akhir ? "font-semibold text-status-success" : "text-text-secondary"
                          }
                        >
                          {baris.label}
                        </span>
                        <span
                          className={
                            akhir
                              ? "font-bold tabular-nums text-status-success"
                              : "font-semibold tabular-nums text-on-surface"
                          }
                        >
                          {baris.nilai}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
              <p className="text-xs font-semibold text-text-secondary">
                {KREDIBILITAS.panelHitung.catatan}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Akar masalah */}
      <section id="akar-masalah" className="py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mx-auto mb-12 max-w-3xl text-center">
            <p className="text-xs font-bold uppercase tracking-wider text-primary">
              {AKAR_MASALAH.eyebrow}
            </p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-on-surface">
              {AKAR_MASALAH.judul}
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-text-secondary">
              {AKAR_MASALAH.subteks}
            </p>
          </div>
          <div className="grid gap-6 md:grid-cols-3">
            {AKAR_MASALAH.kartu.map((item) => (
              <article
                data-landing="masalah-card"
                key={item.judul}
                className="rounded-2xl border border-border bg-surface p-7 shadow-sm"
              >
                <div
                  className={`mb-4 flex h-11 w-11 items-center justify-center rounded-xl ${item.warna}`}
                >
                  <Ikon nama={item.ikon} className="h-6 w-6" />
                </div>
                <h3 className="text-lg font-bold text-on-surface">{item.judul}</h3>
                <p className="mt-2 text-sm leading-relaxed text-text-secondary">{item.isi}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Sebelum vs sesudah */}
      <section id="sebelum-sesudah" className="border-y border-border bg-surface py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mx-auto mb-12 max-w-2xl text-center">
            <p className="text-xs font-bold uppercase tracking-wider text-primary">
              {SEBELUM_SESUDAH.eyebrow}
            </p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-on-surface">
              {SEBELUM_SESUDAH.judul}
            </h2>
            <p className="mt-2 text-sm text-text-secondary">{SEBELUM_SESUDAH.subteks}</p>
          </div>
          <div className="space-y-4">
            {SEBELUM_SESUDAH.baris.map((row) => (
              <div className="grid items-stretch gap-4 md:grid-cols-12" key={row.nomor}>
                <div className="flex flex-col justify-center rounded-2xl border border-border bg-background p-5 md:col-span-3">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-primary">
                    {row.nomor}
                  </p>
                  <p className="mt-1 text-base font-bold text-on-surface">{row.judul}</p>
                </div>
                <div
                  data-landing="sebelum"
                  className="rounded-2xl border border-status-danger/20 bg-status-danger/5 p-5 md:col-span-4"
                >
                  <p className="text-[11px] font-bold uppercase tracking-wider text-status-danger">
                    {SEBELUM_SESUDAH.labelSebelum}
                  </p>
                  <p className="mt-1.5 text-sm leading-relaxed text-on-surface">{row.sebelum}</p>
                </div>
                <div
                  data-landing="sesudah"
                  className="rounded-2xl border border-primary/25 bg-secondary-container/25 p-5 md:col-span-5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-primary">
                      {SEBELUM_SESUDAH.labelSesudah}
                    </p>
                    {row.badgeSesudah ? <LencanaSegera /> : null}
                  </div>
                  <p className="mt-1.5 text-sm leading-relaxed text-on-surface">{row.sesudah}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Tiga pilar */}
      <section id="pilar-solusi" className="py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mx-auto mb-12 max-w-2xl text-center">
            <p className="text-xs font-bold uppercase tracking-wider text-primary">
              {PILAR_SOLUSI.eyebrow}
            </p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-on-surface">
              {PILAR_SOLUSI.judul}
            </h2>
          </div>
          <div className="grid gap-6 lg:grid-cols-3">
            {PILAR_SOLUSI.kartu.map((p) => (
              <article
                data-landing="pilar-card"
                key={p.judul}
                className="flex flex-col justify-between rounded-2xl border border-border bg-surface p-7 shadow-sm"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${p.badgeSekunder}`}
                    >
                      <Ikon nama={p.ikon} className="h-[15px] w-[15px]" />
                      {p.badge}
                    </span>
                    {p.workMode ? <LencanaSegera /> : null}
                  </div>
                  <h3 className="mt-4 text-xl font-bold text-on-surface">{p.judul}</h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-text-secondary">{p.isi}</p>
                </div>
                <div className="mt-6 flex items-center justify-between border-t border-border pt-4 text-xs font-semibold text-primary">
                  <span className="flex items-center gap-1.5">
                    <Ikon nama="check_circle" className="h-[18px] w-[18px]" />
                    {p.bawah}
                  </span>
                  {p.workMode ? <LencanaSegera /> : null}
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Trust - Contoh Alur anonim */}
      <section data-landing="trust" className="border-y border-border bg-surface py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mx-auto mb-10 max-w-2xl text-center">
            <p className="text-xs font-bold uppercase tracking-wider text-primary">
              {TRUST.eyebrow}
            </p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-on-surface">
              {TRUST.judul}
            </h2>
          </div>
          <div className="grid gap-6 md:grid-cols-3">
            {TRUST.kartu.map((item) => (
              <article
                data-landing="contoh-alur"
                key={item.label}
                className="space-y-4 rounded-2xl border border-border bg-background p-6"
              >
                <p className="text-sm leading-relaxed text-on-surface">“{item.kutipan}”</p>
                <div className="flex items-center gap-3 border-t border-border pt-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-secondary-container text-primary">
                    <Ikon nama="chat" className="h-[18px] w-[18px]" />
                  </span>
                  <span>
                    <span className="block text-xs font-bold text-on-surface">{item.label}</span>
                    <span className="block text-[11px] text-text-secondary">
                      {item.keterangan}
                    </span>
                  </span>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Paket & harga OPSI B - Segera hadir tanpa angka */}
      <section id="harga" className="py-16">
        <div className="mx-auto max-w-5xl space-y-12 px-4 sm:px-6">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-bold uppercase tracking-wider text-primary">
              {HARGA.eyebrow}
            </p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-on-surface">
              {HARGA.judul}
            </h2>
            <p className="mt-2 text-sm text-text-secondary">{HARGA.subteks}</p>
          </div>
          <div className="grid gap-6 md:grid-cols-2">
            <article
              data-landing="harga-starter"
              className="flex flex-col justify-between rounded-2xl border border-border bg-surface p-7"
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-bold uppercase tracking-wider text-text-secondary">
                    {HARGA.starter.label}
                  </p>
                  <LencanaSegera />
                </div>
                <p className="mt-4 text-2xl font-extrabold text-on-surface">
                  {HARGA.starter.judulHarga}
                </p>
                <p className="mt-2 text-sm text-text-secondary">{HARGA.starter.deskripsi}</p>
                <ul className="mt-5 space-y-2.5 text-sm text-on-surface">
                  {HARGA.starter.fitur.map((fitur) => (
                    <li className="flex items-start gap-2" key={fitur}>
                      <Ikon
                        nama="check"
                        className="mt-0.5 h-[18px] w-[18px] shrink-0 text-status-success"
                      />
                      <span>{fitur}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <Link
                data-landing="cta-starter"
                to={TAUTAN.daftar}
                className="mt-7 flex h-11 w-full items-center justify-center rounded-xl border border-border bg-background text-sm font-semibold text-on-surface transition-colors hover:bg-surface-container-low"
              >
                {CTA.starter}
              </Link>
            </article>

            <article
              data-landing="harga-pro"
              className="relative flex flex-col justify-between rounded-2xl border-2 border-primary-container bg-surface p-7 shadow-md"
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-bold uppercase tracking-wider text-primary">
                    {HARGA.pro.label}
                  </p>
                  <LencanaSegera />
                </div>
                <p className="mt-4 text-2xl font-extrabold text-on-surface">
                  {HARGA.pro.judulHarga}
                </p>
                <p className="mt-2 text-sm text-text-secondary">{HARGA.pro.deskripsi}</p>
                <ul className="mt-5 space-y-2.5 text-sm text-on-surface">
                  {HARGA.pro.fitur.map((fitur) => (
                    <li className="flex items-start gap-2" key={fitur}>
                      <Ikon
                        nama="check_circle"
                        className="mt-0.5 h-[18px] w-[18px] shrink-0 text-primary"
                      />
                      <span>{fitur}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <button
                type="button"
                data-landing="cta-pro"
                aria-disabled="true"
                disabled
                className="mt-7 flex h-11 w-full cursor-not-allowed items-center justify-center rounded-xl bg-surface-container text-sm font-semibold text-on-surface-variant"
              >
                {CTA.pro}
              </button>
            </article>
          </div>

          <div className="flex flex-col items-center justify-between gap-6 rounded-2xl bg-primary-container p-8 text-on-primary shadow-lg md:flex-row lg:p-10">
            <div className="max-w-xl space-y-2 text-center md:text-left">
              <h2 className="text-2xl font-extrabold leading-tight lg:text-3xl">
                {HARGA.akhir.judul}
              </h2>
              <p data-landing="catatan-akhir" className="text-sm text-primary-fixed">
                {CTA.catatanAkhir}
              </p>
            </div>
            <Link
              data-landing="cta-akhir"
              to={TAUTAN.daftar}
              className="inline-flex h-12 shrink-0 items-center gap-2 rounded-xl bg-surface px-6 text-sm font-bold text-primary shadow-sm transition-colors hover:bg-primary-fixed"
            >
              {CTA.akhir}
              <Ikon nama="arrow_forward" className="h-[18px] w-[18px]" />
            </Link>
          </div>
        </div>
      </section>

      {/* Footer legal */}
      <footer data-landing="footer" className="border-t border-border bg-surface py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 text-xs text-text-secondary sm:flex-row sm:px-6">
          <div className="flex items-center gap-3">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary-container text-on-primary">
              <Ikon nama="storefront" className="h-4 w-4" />
            </span>
            <span className="font-bold text-on-surface">{MEREK.nama}</span>
          </div>
          <nav className="flex flex-wrap items-center justify-center gap-4">
            {FOOTER.tautan.map((tautan) => (
              <Link
                className="transition-colors hover:text-primary"
                key={tautan.to}
                to={tautan.to}
              >
                {tautan.label}
              </Link>
            ))}
          </nav>
          <p>{FOOTER.hak}</p>
        </div>
      </footer>
    </main>
  );
}
