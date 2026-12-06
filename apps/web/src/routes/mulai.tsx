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
        <h1 className="text-3xl font-semibold tracking-tight text-ink">
          {BLOK_HERO.judul}
        </h1>
        <p className="text-sm text-muted">{BLOK_HERO.subteks}</p>
        <Link
          className="flex min-h-12 items-center justify-center rounded-control bg-primary px-4 text-sm font-semibold text-white"
          to={BLOK_CTA.target}
        >
          {BLOK_CTA.label}
        </Link>
        <p className="text-xs text-muted">{BLOK_CTA.keterangan}</p>
      </section>

      {/* Blok 2 — tiga kartu fitur */}
      <section className="flex flex-col gap-2">
        {BLOK_TIGA_KARTU.map((kartu) => (
          <div
            className="rounded-card border border-border bg-surface p-4"
            key={kartu.judul}
          >
            <h2 className="text-sm font-semibold text-ink">{kartu.judul}</h2>
            <p className="mt-1 text-sm text-muted">{kartu.isi}</p>
          </div>
        ))}
      </section>

      {/* Blok 3 — kejujuran */}
      <section className="rounded-card border border-dashed border-border p-4">
        {BLOK_KEJUJURAN.map((isi) => (
          <p className="text-xs text-muted" key={isi}>
            {isi}
          </p>
        ))}
      </section>

      <footer className="flex gap-2 border-t border-border pt-4 text-xs text-muted">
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
