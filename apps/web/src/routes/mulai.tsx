import { Link } from "react-router";

import {
  BLOK_CTA,
  BLOK_HERO,
  BLOK_KEJUJURAN,
  BLOK_TIGA_KARTU,
  FOOTER_LINKS,
} from "@/lib/landing-konten.js";

// Landing minimal (Task ④; konten dibekukan ACC PLAN). Statis — tanpa query.
export function MulaiPage() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-6 px-5 py-10">
      {/* Blok 1 — hero + CTA */}
      <section className="flex flex-col gap-3">
        <p className="text-sm font-semibold uppercase tracking-wide text-primary">
          Gerailo
        </p>
        <h1 className="font-headline-lg font-semibold text-headline-lg text-on-surface">
          {BLOK_HERO.judul}
        </h1>
        <p className="font-body-md text-body-md text-text-secondary">{BLOK_HERO.subteks}</p>
        <Link
          className="flex min-h-12 items-center justify-center rounded-lg bg-primary px-4 font-label-md font-semibold text-label-md text-on-primary"
          to={BLOK_CTA.target}
        >
          {BLOK_CTA.label}
        </Link>
        <p className="font-label-sm text-label-sm text-text-secondary">{BLOK_CTA.keterangan}</p>
      </section>

      {/* Blok 2 — tiga kartu fitur */}
      <section className="flex flex-col gap-2">
        {BLOK_TIGA_KARTU.map((kartu) => (
          <div
            className="rounded-card border border-border bg-surface p-4"
            key={kartu.judul}
          >
            <h2 className="font-label-lg font-semibold text-label-lg text-on-surface">{kartu.judul}</h2>
            <p className="mt-1 font-body-md text-body-md text-text-secondary">{kartu.isi}</p>
          </div>
        ))}
      </section>

      {/* Blok 3 — kejujuran */}
      <section className="rounded-card border border-dashed border-border p-4">
        {BLOK_KEJUJURAN.map((isi) => (
          <p className="font-label-sm text-label-sm text-text-secondary" key={isi}>
            {isi}
          </p>
        ))}
      </section>

      <footer className="flex gap-2 border-t border-border pt-4 font-label-sm text-label-sm text-text-secondary">
        {FOOTER_LINKS.map((tautan) => (
          <Link
            className="underline decoration-dotted"
            key={tautan.target}
            to={tautan.target}
          >
            {tautan.label}
          </Link>
        ))}
      </footer>
    </main>
  );
}
